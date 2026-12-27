import { NextRequest, NextResponse } from "next/server";
import { getAuth } from "firebase-admin/auth";
import { z } from "zod";
import {
  baseUrl,
  firebaseApp,
  firebaseEnabled,
  readState,
  transaction,
  assertLocal,
} from "../../../lib/repo";
import {
  code,
  digest,
  id,
  now,
  passwordHash,
  checkPassword,
} from "../../../lib/crypto";
import {
  blankConfig,
  canManufacture,
  configSchema,
  modes,
  owned,
  productTypes,
  profileSchema,
  safeUrl,
  statuses,
  validateMode,
  type State,
  type User,
} from "../../../lib/model";
import {
  activate,
  audit,
  checkModeProfile,
  cleanDevice,
  event,
  newDevice,
  notify,
  prune,
  rate,
  recordTap,
  recovery,
  redeemTransfer,
  requireManufacturing,
  setLost,
  tapUrl,
  transferStart,
} from "../../../lib/service";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const cookie = "ok_session";
const str = z.string().trim().min(1).max(2000);
const key = z.string().max(200);
const email = z.email().max(254);
const password = z.string().min(10).max(128);
const mode = z.enum(modes);
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
async function user(req: NextRequest) {
  const token = req.cookies.get(cookie)?.value;
  if (!token) return undefined;
  if (firebaseEnabled()) {
    try {
      const info = await getAuth(firebaseApp()).verifySessionCookie(
        token,
        true,
      );
      return readState((s) => s.users.find((u) => u.id === info.uid));
    } catch {
      return undefined;
    }
  }
  assertLocal();
  return readState((s) => {
    const sess = s.sessions.find(
      (x) => x.hash === digest(token) && x.expires > Date.now(),
    );
    return s.users.find((u) => u.id === sess?.userId);
  });
}
const publicUser = (u: User) => {
  const { password, ...rest } = u;
  return rest;
};
function sessionResponse(u: User, token: string) {
  const r = json({ user: publicUser(u) });
  r.cookies.set(cookie, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: firebaseEnabled(),
    path: "/",
    maxAge: 7 * 86400,
  });
  return r;
}
function clientKey(req: NextRequest) {
  return digest(
    (process.env.LINK_RATE_SECRET || "local-development") +
      ":" +
      (req.headers.get("x-forwarded-for") || "local").slice(0, 200),
  );
}
async function limit(key: string, max: number, ms = 600000) {
  await transaction((s) => rate(s, key, max, ms));
}
function stateFor(s: State, u: User) {
  const devices = s.devices.filter((d) => d.ownerId === u.id).map(cleanDevice);
  return {
    user: publicUser(u),
    devices,
    profiles: s.profiles.filter((p) => p.ownerId === u.id),
    events: s.events.filter((e) => e.ownerId === u.id),
    notifications: s.notifications.filter((n) => n.ownerId === u.id),
    ...(canManufacture(u)
      ? {
          inventory: s.devices.map((d) => ({
            ...cleanDevice(d),
            ownerId: d.ownerId ? "assigned" : undefined,
            nickname: d.product,
            config: blankConfig(),
            profileId: undefined,
            lostInstructions: "",
            transferPending: false,
            lastInteraction: undefined,
          })),
          batches: s.batches,
          audits: s.audits,
          reports: s.reports,
        }
      : {}),
    baseUrl: baseUrl(),
    demo: !firebaseEnabled(),
  };
}
export async function GET(req: NextRequest) {
  try {
    if(firebaseEnabled()) firebaseApp(); else assertLocal();
    const u = await user(req);
    if (!u)
      return json({ user: null, demo: !firebaseEnabled(), baseUrl: baseUrl() });
    return json(await readState((s) => stateFor(s, u)));
  } catch (e) {
    console.error(
      "LINK state unavailable",
      e instanceof Error ? e.message : "error",
    );
    return json({ error: "Service unavailable." }, 503);
  }
}
export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (!origin || new URL(origin).host !== host)
      return json({ error: "Request origin not allowed." }, 403);
    if (Number(req.headers.get("content-length") || 0) > 100000)
      return json({ error: "Payload too large." }, 413);
    const raw = await req.text();
    if (raw.length > 100000) return json({ error: "Payload too large." }, 413);
    const b = z.object({ action: str }).passthrough().parse(JSON.parse(raw));
    const action = b.action;
    const ip = clientKey(req);
    if (action === "tap") {
      const p = key.parse(b.publicId);
      await limit("tap:" + ip, 300, 60000);
      return json(
        await transaction((s) => {
          prune(s);
          return recordTap(s, p);
        }),
      );
    }
    if (action === "recovery") {
      const p = key.parse(b.publicId);
      const m = str.parse(b.message);
      const contact = z
        .string()
        .max(300)
        .parse(b.contact || "");
      const location = z
        .string()
        .max(300)
        .parse(b.location || "");
      if (b.website) return json({ ok: true });
      await limit("recovery:" + p + ":" + ip, 5);
      await limit("recovery-device:" + p, 30);
      await transaction((s) => recovery(s, p, m, contact, location));
      return json({ ok: true });
    }
    if (action === "report") {
      const p = key.parse(b.publicId);
      const reason = str.parse(b.reason);
      await limit("report:" + ip, 5);
      await transaction((s) => {
        s.reports.unshift({
          id: id(),
          publicId: p,
          reason,
          at: now(),
          resolved: false,
        });
      });
      return json({ ok: true });
    }
    if (action === "firebaseSession") {
      if (!firebaseEnabled())
        return json({ error: "Firebase is not enabled." }, 400);
      await limit("firebase:" + ip, 15);
      const token = z.string().min(1).max(12000).parse(b.token);
      const auth = getAuth(firebaseApp());
      const info = await auth.verifyIdToken(token, true);
      if (!info.email_verified)
        throw new Error("Verify your email before signing in.");
      const u = await transaction((s) => {
        let u = s.users.find((x) => x.id === info.uid);
        if (!u) {
          u = {
            id: info.uid,
            email: info.email ?? "",
            name: info.name ?? info.email?.split("@")[0] ?? "Customer",
            role: "customer",
            created: now(),
            privacy: true,
            notifications: true,
          };
          s.users.push(u);
        }
        return u;
      });
      return sessionResponse(
        u,
        await auth.createSessionCookie(token, { expiresIn: 7 * 86400000 }),
      );
    }
    if (action === "login" || action === "signup") {
      assertLocal();
      await limit("auth:" + ip, 20);
      const e = email.parse(b.email).toLowerCase();
      const pass = password.parse(b.password);
      const u = await transaction((s) => {
        let u = s.users.find((u) => u.email === e);
        if (action === "signup") {
          if (u) throw new Error("Unable to create account.");
          u = {
            id: id(),
            email: e,
            name: str.max(100).parse(b.name),
            password: passwordHash(pass),
            role: "customer",
            created: now(),
            privacy: true,
            notifications: true,
          };
          s.users.push(u);
        } else if (!u?.password || !checkPassword(pass, u.password))
          throw new Error("Invalid email or password.");
        return u!;
      });
      const token = code();
      await transaction((s) =>
        s.sessions.push({
          hash: digest(token),
          userId: u.id,
          expires: Date.now() + 7 * 86400000,
        }),
      );
      return sessionResponse(u, token);
    }
    if (action === "resetPassword") {
      assertLocal();
      email.parse(b.email);
      await limit("reset:" + ip, 5);
      return json({
        message:
          "Demo mode: no email is sent. Reset the demo database or create a new test account.",
      });
    }
    if (action === "logout") {
      const token = req.cookies.get(cookie)?.value;
      if (token && !firebaseEnabled())
        await transaction((s) => {
          s.sessions = s.sessions.filter((x) => x.hash !== digest(token));
        });
      const r = json({ ok: true });
      r.cookies.delete(cookie);
      return r;
    }
    const u = await user(req);
    if (!u) return json({ error: "Sign in required." }, 401);
    if (action === "activate" || action === "redeemTransfer")
      await limit(action + ":" + u.id, 8);
    const out = await transaction((s) => {
      prune(s);
      const current = s.users.find((x) => x.id === u.id);
      if (!current) throw new Error("Account unavailable.");
      const device = () => owned(s, current, key.parse(b.id));
      switch (action) {
        case "activate": {
          const d = activate(
            s,
            current,
            str.parse(b.code),
            str.max(100).parse(b.nickname),
            mode.parse(b.mode),
          );
          return { device: cleanDevice(d) };
        }
        case "saveDevice": {
          const d = device();
          const m = mode.parse(b.mode);
          const p =
            z.string().max(100).optional().parse(b.profileId) || undefined;
          const c = configSchema.parse(b.config);
          validateMode(m, checkModeProfile(s, current, p) ?? c);
          d.nickname = str.max(100).parse(b.nickname);
          d.mode = m;
          d.config = c;
          d.profileId = p;
          d.enabled = z.boolean().parse(b.enabled);
          event(s, d, "Configuration updated");
          return { device: cleanDevice(d) };
        }
        case "lost": {
          const d = setLost(
            s,
            current,
            key.parse(b.id),
            z.boolean().parse(b.lost),
            z
              .string()
              .max(2000)
              .parse(b.instructions || ""),
          );
          return { device: cleanDevice(d) };
        }
        case "transfer":
          return { code: transferStart(s, current, key.parse(b.id)) };
        case "retireDevice": {
          if (b.confirm !== "RETIRE")
            throw new Error("Type RETIRE to confirm.");
          const d = device();
          delete d.ownerId;
          delete d.transfer;
          delete d.profileId;
          delete d.lastInteraction;
          delete d.activationHash;
          d.nickname = d.product;
          d.config = blankConfig();
          d.lost = false;
          d.lostInstructions = "";
          d.enabled = false;
          d.status = "Retired";
          s.events = s.events.filter((e) => e.deviceId !== d.id);
          s.notifications = s.notifications.filter((n) => n.deviceId !== d.id);
          return { ok: true };
        }
        case "cancelTransfer": {
          const d = device();
          delete d.transfer;
          event(s, d, "Transfer cancelled");
          return { ok: true };
        }
        case "redeemTransfer": {
          if (b.confirm !== true)
            throw new Error("Confirm ownership transfer.");
          return {
            device: cleanDevice(redeemTransfer(s, current, str.parse(b.code))),
          };
        }
        case "saveProfile": {
          const p = profileSchema.parse(b.profile);
          if (b.id) {
            const old = s.profiles.find(
              (p) => p.id === b.id && p.ownerId === current.id,
            );
            if (!old) throw new Error("Profile not found.");
            for (const d of s.devices.filter((d) => d.profileId === old.id))
              validateMode(d.mode, p.config);
            Object.assign(old, p);
            return { profile: old };
          }
          const profile = {
            ...p,
            id: id(),
            ownerId: current.id,
            created: now(),
          };
          s.profiles.push(profile);
          return { profile };
        }
        case "deleteProfile": {
          const p = s.profiles.find(
            (p) => p.id === b.id && p.ownerId === current.id,
          );
          if (!p) throw new Error("Profile not found.");
          if (s.devices.some((d) => d.profileId === p.id))
            throw new Error("Detach this profile from every LINK first.");
          s.profiles = s.profiles.filter((x) => x.id !== p.id);
          return { ok: true };
        }
        case "readNotification": {
          const n = s.notifications.find(
            (n) => n.id === b.id && n.ownerId === current.id,
          );
          if (!n) throw new Error("Notification not found.");
          n.read = true;
          return { ok: true };
        }
        case "settings": {
          current.name = str.max(100).parse(b.name);
          current.privacy = z.boolean().parse(b.privacy);
          current.notifications = z.boolean().parse(b.notifications);
          return { ok: true };
        }
        case "deleteAccount": {
          if (b.confirm !== "DELETE")
            throw new Error("Type DELETE to confirm.");
          for (const d of s.devices.filter((d) => d.ownerId === u.id)) {
            delete d.ownerId;
            delete d.transfer;
            delete d.profileId;
            delete d.lastInteraction;
            d.config = blankConfig();
            d.enabled = false;
            d.lost = false;
            d.lostInstructions = "";
            d.nickname = d.product;
            d.status = "Retired";
          }
          s.profiles = s.profiles.filter((p) => p.ownerId !== u.id);
          s.notifications = s.notifications.filter((n) => n.ownerId !== u.id);
          s.events = s.events.filter((e) => e.ownerId !== u.id);
          s.sessions = s.sessions.filter((x) => x.userId !== u.id);
          s.users = s.users.filter((x) => x.id !== u.id);
          return { ok: true };
        }
        case "deleteActivity":
          s.events = s.events.filter((e) => e.ownerId !== u.id);
          return { ok: true };
        case "createBatch": {
          requireManufacturing(current);
          const product = z.enum(productTypes).parse(b.product);
          const count = z.number().int().min(1).max(50).parse(b.count);
          const batch = "B-" + code().slice(0, 9).toUpperCase();
          s.batches.push({
            id: batch,
            name: str.max(100).parse(b.name),
            created: now(),
          });
          const rows = Array.from({ length: count }, () => {
            const { device: d, activation } = newDevice(s, product, batch);
            return {
              id: d.id,
              product: d.product,
              serial: d.serial,
              publicId: d.publicId,
              url: tapUrl(baseUrl(), d),
              activation,
            };
          });
          audit(s, current, "Batch created", batch);
          return { batch, rows };
        }
        case "replaceActivation": {
          if (current.role !== "administrator")
            throw new Error("Administrator required.");
          if (b.confirm !== true) throw new Error("Confirm code replacement.");
          const d = s.devices.find(
            (d) => d.id === b.id && !d.ownerId && d.status !== "Retired",
          );
          if (!d)
            throw new Error(
              "Only unassigned, nonretired devices are eligible.",
            );
          const activation = code();
          d.activationHash = digest(activation);
          audit(s, current, "Activation credential replaced", d.id);
          return {
            row: {
              id: d.id,
              product: d.product,
              serial: d.serial,
              publicId: d.publicId,
              url: tapUrl(baseUrl(), d),
              activation,
            },
          };
        }
        case "manufacturing": {
          requireManufacturing(current);
          const d = s.devices.find((d) => d.id === b.id);
          if (!d) throw new Error("Device not found.");
          if (d.ownerId)
            throw new Error(
              "Activated devices cannot change manufacturing status.",
            );
          d.status = z
            .enum(statuses)
            .refine((v) => v !== "Activated")
            .parse(b.status);
          if (typeof b.passed === "boolean")
            d.qc.push({
              passed: b.passed,
              notes: z
                .string()
                .max(1000)
                .parse(b.notes || ""),
              at: now(),
              by: current.id,
            });
          audit(s, current, "Manufacturing: " + d.status, d.id);
          return { ok: true };
        }
        case "disable": {
          if (current.role !== "administrator")
            throw new Error("Administrator required.");
          const d = s.devices.find((d) => d.id === b.id);
          if (!d) throw new Error("Device not found.");
          d.adminBlocked = !z.boolean().parse(b.enabled);
          audit(
            s,
            current,
            "Device " + (!d.adminBlocked ? "enabled" : "disabled"),
            d.id,
          );
          return { ok: true };
        }
        case "resolveReport": {
          if (current.role !== "administrator")
            throw new Error("Administrator required.");
          const r = s.reports.find((r) => r.id === b.id);
          if (!r) throw new Error("Report not found.");
          r.resolved = true;
          audit(s, current, "Report resolved", r.id);
          return { ok: true };
        }
        default:
          throw new Error("Unknown action.");
      }
    });
    if (action === "deleteAccount") {
      if (firebaseEnabled()) await getAuth(firebaseApp()).deleteUser(u.id);
      const r = json(out);
      r.cookies.delete(cookie);
      return r;
    }
    return json(out);
  } catch (e) {
    if (e instanceof z.ZodError)
      return json({ error: e.issues[0]?.message || "Invalid input." }, 400);
    const message = e instanceof Error ? e.message : "";
    const safeErrors = new Set([
      "A guest network name is required.",
      "A valid HTTPS destination is required.",
      "Access denied.",
      "Account unavailable.",
      "Activated devices cannot change manufacturing status.",
      "Activation code invalid or already used.",
      "Administrator required.",
      "Confirm code replacement.",
      "Confirm ownership transfer.",
      "Detach this profile from every LINK first.",
      "Device not found or access denied.",
      "Device not found.",
      "Invalid email or password.",
      "Notification not found.",
      "Only unassigned, nonretired devices are eligible.",
      "Profile not found.",
      "Report not found.",
      "This LINK cannot receive messages.",
      "Too many attempts. Please try again later.",
      "Transfer code invalid or expired.",
      "Type DELETE to confirm.",
      "Type RETIRE to confirm.",
      "Unable to create account.",
      "Unknown action.",
      "Verify your email before signing in.",
      "Local demo authentication is disabled outside development.",
    ]);
    if (safeErrors.has(message))
      return json(
        { error: message },
        message.includes("Too many attempts") ? 429 : 400,
      );
    if (e instanceof SyntaxError)
      return json({ error: "Invalid request." }, 400);
    console.error(
      "LINK operation failed:",
      e instanceof Error ? e.name : "unknown error",
    );
    return json({ error: "Service or configuration unavailable." }, 503);
  }
}
