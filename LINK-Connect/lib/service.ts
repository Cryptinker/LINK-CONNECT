import { code, digest, id, now, publicId } from "./crypto.ts";
import {
  blankConfig,
  canManufacture,
  effectiveMode,
  owned,
  publicExperience,
  type Device,
  type Product,
  type State,
  type User,
  type Mode,
  type Config,
} from "./model.ts";
export const tapUrl = (base: string, d: Pick<Device, "publicId">) =>
  base + "/t/" + d.publicId;
export function audit(s: State, u: User, action: string, target: string) {
  s.audits.unshift({ id: id(), actor: u.id, action, target, at: now() });
}
export function notify(
  s: State,
  ownerId: string,
  title: string,
  message: string,
  kind: string,
  deviceId?: string,
) {
  s.notifications.unshift({
    id: id(),
    ownerId,
    title,
    message,
    kind,
    deviceId,
    at: now(),
    read: false,
  });
}
export function event(s: State, d: Device, kind: string) {
  if (!d.ownerId) return;
  s.events.unshift({
    id: id(),
    deviceId: d.id,
    ownerId: d.ownerId,
    kind,
    at: now(),
  });
}
export function rate(s: State, key: string, max: number, windowMs: number) {
  const t = Date.now();
  for (const [k, v] of Object.entries(s.limits))
    if (v.until < t) delete s.limits[k];
  const r = s.limits[key] ?? { count: 0, until: t + windowMs };
  if (r.count >= max)
    throw new Error("Too many attempts. Please try again later.");
  r.count++;
  s.limits[key] = r;
}
export function newDevice(s: State, product: Product, batch: string) {
  const activation = code();
  let serial: string;
  do {
    serial =
      "OK-" +
      product.split(" ")[1].toUpperCase().slice(0, 2) +
      "-" +
      code().slice(0, 8).toUpperCase();
  } while (s.devices.some((d) => d.serial === serial));
  const d: Device = {
    id: id(),
    publicId: publicId(),
    serial,
    product,
    batch,
    created: now(),
    status: "Created",
    nickname: product,
    mode: "Identity",
    config: blankConfig(),
    enabled: true,
    lost: false,
    lostInstructions: "",
    activationHash: digest(activation),
    qc: [],
  };
  s.devices.push(d);
  return { device: d, activation };
}
export function activate(
  s: State,
  u: User,
  activation: string,
  nickname: string,
  mode: Mode,
) {
  const d = s.devices.find(
    (d) =>
      !d.ownerId &&
      d.status !== "Retired" &&
      d.activationHash === digest(activation),
  );
  if (!d) throw new Error("Activation code invalid or already used.");
  d.ownerId = u.id;
  delete d.activationHash;
  d.nickname = nickname;
  d.mode = mode;
  d.config = blankConfig(nickname);
  d.status = "Activated";
  d.enabled = true;
  event(s, d, "Activation");
  notify(
    s,
    u.id,
    "LINK activated",
    nickname + " is now linked to your Otherkind ID.",
    "activation",
    d.id,
  );
  return d;
}
export function transferStart(s: State, u: User, deviceId: string) {
  const d = owned(s, u, deviceId);
  const secret = code();
  d.transfer = { hash: digest(secret), expires: Date.now() + 24 * 3600 * 1000 };
  event(s, d, "Transfer initiated");
  return secret;
}
export function redeemTransfer(s: State, u: User, secret: string) {
  const d = s.devices.find(
    (d) =>
      d.transfer?.hash === digest(secret) &&
      d.transfer.expires > Date.now() &&
      d.ownerId &&
      d.ownerId !== u.id,
  );
  if (!d) throw new Error("Transfer code invalid or expired.");
  const old = d.ownerId!;
  notify(
    s,
    old,
    "Transfer completed",
    d.nickname + " changed ownership.",
    "transfer",
  );
  s.events = s.events.filter((e) => e.deviceId !== d.id);
  s.notifications = s.notifications.filter((n) => n.deviceId !== d.id);
  d.ownerId = u.id;
  delete d.transfer;
  delete d.profileId;
  delete d.lastInteraction;
  d.config = blankConfig();
  d.nickname = d.product;
  d.mode = "Identity";
  d.lost = false;
  d.lostInstructions = "";
  d.enabled = false;
  event(s, d, "Transfer received");
  notify(
    s,
    u.id,
    "LINK received",
    "Configure and enable your new LINK.",
    "transfer",
    d.id,
  );
  return d;
}
export function setLost(
  s: State,
  u: User,
  id: string,
  lost: boolean,
  instructions: string,
) {
  const d = owned(s, u, id);
  d.lost = lost;
  d.lostInstructions = instructions;
  event(s, d, lost ? "Lost mode enabled" : "Item recovered");
  notify(
    s,
    u.id,
    lost ? "Lost mode enabled" : "Item recovered",
    d.nickname,
    "lost",
    d.id,
  );
  return d;
}
export function recordTap(s: State, publicId: string) {
  const d = s.devices.find((d) => d.publicId === publicId);
  if (!d) return { status: "unknown" } as const;
  const p = s.profiles.find(
    (p) => p.id === d.profileId && p.ownerId === d.ownerId,
  );
  const experience = publicExperience(d, p);
  if (experience.status === "active") {
    d.lastInteraction = now();
    event(s, d, "Interaction");
  }
  return experience;
}
export function recovery(
  s: State,
  publicId: string,
  message: string,
  contact: string,
  location: string,
) {
  const d = s.devices.find(
    (d) => d.publicId === publicId && d.ownerId && d.enabled && !d.adminBlocked,
  );
  if (!d || !["Recovery", "Pet"].includes(effectiveMode(d)))
    throw new Error("This LINK cannot receive messages.");
  notify(
    s,
    d.ownerId!,
    "Found " + (effectiveMode(d) === "Pet" ? "pet" : "item"),
    message,
    "recovery",
    d.id,
  );
  Object.assign(s.notifications[0], { contact, location });
  event(s, d, "Recovery message");
}
export function cleanDevice(d: Device) {
  const { activationHash, transfer, ...rest } = d;
  return {
    ...rest,
    transferPending: !!transfer && transfer.expires > Date.now(),
  };
}
export function prune(s: State) {
  const cutoff =
    Date.now() - Number(process.env.LINK_RETENTION_DAYS || 90) * 86400000;
  s.events = s.events.filter((e) => Date.parse(e.at) > cutoff);
  s.sessions = s.sessions.filter((x) => x.expires > Date.now());
}
export function requireManufacturing(u: User) {
  if (!canManufacture(u)) throw new Error("Access denied.");
}
export function checkModeProfile(
  s: State,
  u: User,
  profileId: string | undefined,
): Config | undefined {
  if (!profileId) return;
  const p = s.profiles.find((p) => p.ownerId === u.id && p.id === profileId);
  if (!p) throw new Error("Profile not found.");
  return p.config;
}
