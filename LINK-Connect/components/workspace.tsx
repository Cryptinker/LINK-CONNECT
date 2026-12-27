"use client";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Box,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  ExternalLink,
  Factory,
  Home,
  LayoutDashboard,
  LogOut,
  Nfc,
  Package,
  Plus,
  Settings,
  Shield,
  UserRound,
  Users,
  Wifi,
  AlertTriangle,
  Check,
  Download,
  Menu,
  Search,
  Link2,
} from "lucide-react";
import {
  api,
  Art,
  Brand,
  ConfigEditor,
  CopyButton,
  ModeSelect,
  PublicView,
  QR,
  Theme,
} from "./shared";
import {
  blankConfig,
  canManufacture,
  publicConfig,
  modes,
  productTypes,
  statuses,
  type Device,
  type User,
  type Mode,
  type Product,
  type Profile,
  type Event,
  type Notification,
  type Audit,
  type Report,
  type Config,
  type Status,
} from "../lib/model";
type SafeDevice = Omit<Device, "activationHash" | "transfer"> & {
  transferPending: boolean;
};
type Data = {
  user: User;
  devices: SafeDevice[];
  profiles: Profile[];
  events: Event[];
  notifications: Notification[];
  inventory?: SafeDevice[];
  batches?: { id: string; name: string; created: string }[];
  audits?: Audit[];
  reports?: Report[];
  baseUrl: string;
  demo: boolean;
};
type BatchRow = {
  id: string;
  product: Product;
  serial: string;
  publicId: string;
  url: string;
  activation: string;
};
const fmt = (s?: string) =>
  s
    ? new Date(s).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "No interactions yet";
const customerNav = [
  ["overview", "Overview", LayoutDashboard],
  ["devices", "My devices", Box],
  ["profiles", "Profiles", Users],
  ["activity", "Activity", Activity],
  ["notifications", "Notifications", Bell],
  ["settings", "Settings", Settings],
  ["help", "Help", CircleHelp],
] as const;
const adminNav = [
  ["overview", "Overview", LayoutDashboard],
  ["inventory", "Inventory", Box],
  ["batches", "Manufacture", Factory],
  ["workstation", "NFC workstation", Nfc],
  ["audit", "Audit log", ClipboardCheck],
  ["reports", "Abuse reports", Shield],
] as const;
function saveFile(name: string, text: string, type = "application/json") {
  const a = document.createElement("a");
  const url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="heading-row">
      <div className="stack" style={{ gap: 6 }}>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
function EventList({
  items,
  devices,
}: {
  items: Event[];
  devices: SafeDevice[];
}) {
  return (
    <div>
      {items.length ? (
        items.map((e) => (
          <div className="event" key={e.id}>
            <div className="event-icon">
              <Activity size={17} />
            </div>
            <div style={{ flex: 1 }}>
              <h3>{e.kind}</h3>
              <small>
                {devices.find((d) => d.id === e.deviceId)?.nickname || "LINK"}
              </small>
            </div>
            <small>{fmt(e.at)}</small>
          </div>
        ))
      ) : (
        <p>No recorded activity.</p>
      )}
    </div>
  );
}
function DeviceCard({ d }: { d: SafeDevice }) {
  return (
    <a className="device-card" href={"/app/devices/" + d.id}>
      <div className="product-box">
        <Art product={d.product} />
        <span
          className="badge green"
          style={{ position: "absolute", left: 12, top: 12 }}
        >
          {d.adminBlocked
            ? "Blocked"
            : d.lost
              ? "Lost mode"
              : d.enabled
                ? "Active"
                : "Disabled"}
        </span>
      </div>
      <div className="details stack" style={{ gap: 7 }}>
        <div className="row between">
          <h3>{d.nickname}</h3>
          <ChevronRight size={18} />
        </div>
        <div className="row between">
          <small>{d.product}</small>
          <span className="badge">{d.mode}</span>
        </div>
        <small>{d.serial}</small>
        <small>{fmt(d.lastInteraction)}</small>
      </div>
    </a>
  );
}
export function Workspace({
  admin = false,
  section,
  detail,
}: {
  admin?: boolean;
  section: string;
  detail?: string;
}) {
  const [clock] = useState(() => Date.now());
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [flash, setFlash] = useState("");
  const refresh = useCallback(async () => {
    const d = await api();
    if (!d.user) {
      location.href = "/sign-in";
      return;
    }
    setData(d);
  }, []);
  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, [refresh]);
  const action = async (
    a: string,
    b: Record<string, unknown> = {},
    message = "Changes saved.",
  ) => {
    setError("");
    setFlash("");
    try {
      const r = await api(a, b);
      await refresh();
      setFlash(message);
      return r;
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  };
  if (!data)
    return (
      <main className="public-card">
        <Brand />
        <p>{error || "Loading LINK Connect…"}</p>
        {error && (
          <a href="/sign-in" className="button">
            Sign in
          </a>
        )}
      </main>
    );
  const u = data.user;
  if (admin && !canManufacture(u))
    return (
      <main className="public-card">
        <Brand />
        <h1>Access denied</h1>
        <p>Manufacturing privileges required.</p>
        <a href="/app" className="button">
          Return to LINK Connect
        </a>
      </main>
    );
  const nav = admin ? adminNav : customerNav;
  const prefix = admin ? "/admin" : "/app";
  const devices = data.devices;
  const interactions = data.events.filter((e) => e.kind === "Interaction");
  const unread = data.notifications.filter((n) => !n.read).length;
  const today = interactions.filter(
    (e) => new Date(e.at).toDateString() === new Date().toDateString(),
  ).length;
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <div className="eyebrow">{admin ? "OPERATIONS" : "LINK CONNECT"}</div>
        <nav aria-label="Primary navigation">
          {nav.map(([slug, name, Icon]) => (
            <a
              className={"navlink " + (section === slug ? "active" : "")}
              href={prefix + "/" + (slug === "overview" ? "" : slug)}
              key={slug}
            >
              <Icon size={19} />
              {name}
              {slug === "notifications" && unread > 0 && (
                <span className="badge">{unread}</span>
              )}
            </a>
          ))}
        </nav>
        <div className="bottom">
          {canManufacture(u) && (
            <a className="navlink" href={admin ? "/app" : "/admin"}>
              <Factory size={18} />
              {admin ? "Customer app" : "Manufacturing portal"}
            </a>
          )}
          <div className="row">
            <div
              className="avatar"
              style={{ width: 36, height: 36, fontSize: 14 }}
            >
              {u.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h3>{u.name}</h3>
              <small>{u.role === "customer" ? "Otherkind ID" : u.role}</small>
            </div>
          </div>
          <button
            className="secondary"
            onClick={async () => {
              await api("logout");
              location.href = "/sign-in";
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="row between mainheader">
          <div className="row">
            <span className="eyebrow">
              {admin ? "MANUFACTURING / LINK" : "OTHERKIND ID / LINK CONNECT"}
            </span>
            {data.demo && <span className="badge">DEMO</span>}
          </div>
          <div className="row">
            <Theme />
            <a
              className="button secondary"
              href={admin ? "/app" : "/app/notifications"}
              aria-label={admin ? "Customer app" : "Notifications"}
            >
              {admin ? <Home size={18} /> : <Bell size={18} />}
            </a>
          </div>
        </header>
        {error && (
          <div className="alert" role="alert" style={{ marginBottom: 16 }}>
            {error}
            <button className="ghost" onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}
        {flash && (
          <div
            className="alert success"
            role="status"
            style={{ marginBottom: 16 }}
          >
            {flash}
            <button className="ghost" onClick={() => setFlash("")}>
              Dismiss
            </button>
          </div>
        )}
        {admin ? (
          <Admin data={data} section={section} action={action} />
        ) : section === "overview" ? (
          <>
            <Heading
              title={"Welcome back, " + u.name.split(" ")[0] + "."}
              subtitle="Manage your connected everyday essentials."
            >
              <a href="/app/activate" className="button primary">
                <Plus size={17} />
                Register LINK
              </a>
            </Heading>
            <div className="grid" style={{ marginBottom: 28 }}>
              {[
                ["Your LINK devices", devices.length, Box],
                ["Recorded interactions", interactions.length, Activity],
                ["Unread notifications", unread, Bell],
              ].map(([label, n, Icon]) => {
                const C = Icon as typeof Box;
                return (
                  <div className="panel stat stack" key={String(label)}>
                    <div className="row between">
                      <small>{String(label)}</small>
                      <C size={18} />
                    </div>
                    <strong>{Number(n)}</strong>
                  </div>
                );
              })}
            </div>
            <div className="row between" style={{ marginBottom: 15 }}>
              <h2>My devices</h2>
              <a className="row muted" href="/app/devices">
                View all <ArrowRight size={16} />
              </a>
            </div>
            <div className="grid" style={{ marginBottom: 28 }}>
              {devices.map((d) => (
                <DeviceCard d={d} key={d.id} />
              ))}
              <a
                className="panel stack"
                style={{
                  alignContent: "center",
                  justifyItems: "center",
                  minHeight: 220,
                  borderStyle: "dashed",
                }}
                href="/app/activate"
              >
                <Plus size={30} />
                <h3>Add a LINK</h3>
                <p>Activate a new device</p>
              </a>
            </div>
            <div className="panel stack">
              <div className="row between">
                <h2>Recent activity</h2>
                <a href="/app/activity" className="muted">
                  View all
                </a>
              </div>
              <EventList items={data.events.slice(0, 6)} devices={devices} />
            </div>
          </>
        ) : section === "devices" ? (
          detail ? (
            <DeviceEditor
              key={detail}
              data={data}
              device={devices.find((d) => d.id === detail)}
              action={action}
            />
          ) : (
            <>
              <Heading
                title="My devices"
                subtitle="All of your registered LINK products."
              >
                <a href="/app/activate" className="button primary">
                  <Plus size={18} />
                  Register LINK
                </a>
              </Heading>
              <div className="grid">
                {devices.map((d) => (
                  <DeviceCard key={d.id} d={d} />
                ))}
              </div>
              {!devices.length && (
                <div className="panel stack">
                  <p>No devices yet. Register your first LINK to begin.</p>
                  <a className="button primary" href="/app/activate">
                    Register a LINK
                  </a>
                </div>
              )}
            </>
          )
        ) : section === "activate" ? (
          <Activate action={action} />
        ) : section === "profiles" ? (
          <Profiles data={data} action={action} />
        ) : section === "activity" ? (
          <>
            <Heading
              title="Activity"
              subtitle="Recorded web interactions, not verified physical taps."
            />
            <div className="grid" style={{ marginBottom: 20 }}>
              {[
                ["Today", today],
                [
                  "This week",
                  interactions.filter(
                    (e) => clock - Date.parse(e.at) < 7 * 86400000,
                  ).length,
                ],
                [
                  "This month",
                  interactions.filter(
                    (e) => clock - Date.parse(e.at) < 30 * 86400000,
                  ).length,
                ],
                ["Total", interactions.length],
              ].map(([title, n]) => (
                <div className="panel stat" key={String(title)}>
                  <p>{title}</p>
                  <strong>{n}</strong>
                </div>
              ))}
            </div>
            <div className="panel stack" style={{ marginBottom: 20 }}>
              <h2>Interactions by device</h2>
              {devices.map((d) => {
                const n = interactions.filter(
                  (e) => e.deviceId === d.id,
                ).length;
                return (
                  <div key={d.id} className="stack" style={{ gap: 7 }}>
                    <div className="row between">
                      <span>{d.nickname}</span>
                      <span>{n}</span>
                    </div>
                    <div
                      style={{ background: "var(--panel)", borderRadius: 8 }}
                    >
                      <div
                        className="bar"
                        style={{
                          width:
                            (n / Math.max(1, interactions.length)) * 100 + "%",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="panel stack">
              <h2>Activity timeline</h2>
              <EventList items={data.events} devices={devices} />
            </div>
          </>
        ) : section === "notifications" ? (
          <>
            <Heading
              title="Notifications"
              subtitle="Recovery messages and important device events."
            />
            <div className="stack">
              {data.notifications.map((n) => (
                <div className="panel stack" key={n.id}>
                  <div className="row between">
                    <h3>
                      {n.title}{" "}
                      {!n.read && <span className="badge green">New</span>}
                    </h3>
                    <small>{fmt(n.at)}</small>
                  </div>
                  <p>{n.message}</p>
                  {n.contact && <p>Finder contact: {n.contact}</p>}
                  {n.location && <p>Location description: {n.location}</p>}
                  {!n.read && (
                    <button
                      className="secondary"
                      onClick={() =>
                        action(
                          "readNotification",
                          { id: n.id },
                          "Marked as read.",
                        )
                      }
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))}
              {!data.notifications.length && (
                <div className="panel">Nothing in your inbox yet.</div>
              )}
            </div>
          </>
        ) : section === "settings" ? (
          <Account data={data} action={action} />
        ) : (
          <>
            <Heading
              title="Help & setup"
              subtitle="Everything you need to get started."
            />
            <div className="panel stack">
              <h2>Using your LINK</h2>
              <p>
                Sign in, enter the private activation code, then choose the mode
                for your LINK. Your NFC chip always stores the same public URL.
                Changes are managed here.
              </p>
              <h2>Install LINK Connect</h2>
              <p>
                On iPhone use Safari → Share → Add to Home Screen. On supported
                Android or desktop browsers use the install option in the
                browser menu.
              </p>
              <h2>Lost items</h2>
              <p>
                Enable Lost mode from a device’s settings. LINK can help someone
                contact you, but cannot track an item or collect precise GPS
                location.
              </p>
              <h2>Privacy</h2>
              <p>
                Do not publish sensitive personal information. Anyone can read
                or copy a public identifier.
              </p>
              <button
                onClick={async () => {
                  await api("logout");
                  location.href = "/sign-in";
                }}
                className="secondary"
              >
                <LogOut size={16} />
                Sign out
              </button>
            </div>
          </>
        )}
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {(admin
          ? adminNav.slice(0, 4)
          : ([
              ["overview", "Home", Home],
              ["devices", "Devices", Box],
              ["activity", "Activity", Activity],
              ["settings", "Account", UserRound],
            ] as const)
        ).map(([slug, label, Icon]) => (
          <a
            key={slug}
            href={prefix + "/" + (slug === "overview" ? "" : slug)}
            className={section === slug ? "active" : ""}
          >
            <Icon size={21} />
            {label}
          </a>
        ))}
      </nav>
    </div>
  );
}
type Action = (
  a: string,
  b?: Record<string, unknown>,
  message?: string,
) => Promise<any>;
function Activate({ action }: { action: Action }) {
  const [mode, setMode] = useState<Mode>("Identity");
  const [transfer, setTransfer] = useState(false);
  return (
    <>
      <Heading
        title={transfer ? "Receive a LINK" : "Register a LINK"}
        subtitle="Use the private code supplied with your physical LINK."
      />
      <div className="panel form" style={{ maxWidth: 570 }}>
        <div className="row">
          <button
            className={!transfer ? "primary" : "secondary"}
            onClick={() => setTransfer(false)}
          >
            Activate device
          </button>
          <button
            className={transfer ? "primary" : "secondary"}
            onClick={() => setTransfer(true)}
          >
            Receive transfer
          </button>
        </div>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            const r = await action(
              transfer ? "redeemTransfer" : "activate",
              { ...f, mode, confirm: transfer },
              "LINK registered.",
            );
            if (r?.device) location.href = "/app/devices/" + r.device.id;
          }}
        >
          <label>
            {transfer ? "Transfer code" : "Private activation code"}
            <input
              name="code"
              required
              autoComplete="off"
              placeholder="Enter your private code"
            />
          </label>
          {!transfer && (
            <>
              <label>
                Device nickname
                <input
                  name="nickname"
                  required
                  maxLength={100}
                  placeholder="e.g. Everyday keys"
                />
              </label>
              <ModeSelect value={mode} onChange={setMode} />
            </>
          )}
          {transfer && (
            <p className="callout">
              Redeeming transfers ownership to your account. Personal
              information will not carry over. The public URL stays the same.
            </p>
          )}
          <button className="primary">
            {transfer ? "Confirm transfer" : "Activate LINK"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
        <p>Public NFC URLs cannot be used as proof of ownership.</p>
      </div>
    </>
  );
}
function DeviceEditor({
  device: d,
  data,
  action,
}: {
  device?: SafeDevice;
  data: Data;
  action: Action;
}) {
  const [nickname, setNickname] = useState(d?.nickname || ""),
    [mode, setMode] = useState<Mode>(d?.mode || "Identity"),
    [config, setConfig] = useState(d?.config || blankConfig()),
    [enabled, setEnabled] = useState(d?.enabled ?? true),
    [profileId, setProfileId] = useState(d?.profileId || ""),
    [instructions, setInstructions] = useState(d?.lostInstructions || ""),
    [transfer, setTransfer] = useState(""),
    [qr, setQr] = useState(false);
  const dirty =
    !!d &&
    JSON.stringify([nickname, mode, config, enabled, profileId]) !==
      JSON.stringify([
        d.nickname,
        d.mode,
        d.config,
        d.enabled,
        d.profileId || "",
      ]);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  if (!d)
    return <div className="panel">Device not found or access denied.</div>;
  const url = data.baseUrl + "/t/" + d.publicId;
  const selected = data.profiles.find((p) => p.id === profileId);
  const preview = d.lost
    ? { ...blankConfig(nickname), instructions }
    : publicConfig(selected?.config || config, mode);
  return (
    <>
      <a className="row muted" href="/app/devices">
        <ArrowLeft size={17} />
        My devices
      </a>
      <Heading title={d.nickname} subtitle={d.product + " · " + d.serial}>
        <div className="row">
          <a
            className="button secondary"
            href={"/t/" + d.publicId}
            target="_blank"
          >
            <Nfc size={17} />
            Simulate tap
          </a>
          <button className="secondary" onClick={() => setQr(!qr)}>
            <Link2 size={17} />
            Permanent URL
          </button>
        </div>
      </Heading>
      {qr && (
        <div className="panel stack" style={{ marginBottom: 20 }}>
          <p className="copy">{url}</p>
          <CopyButton value={url} />
          <QR url={url} />
        </div>
      )}
      <div className="two">
        <div className="stack">
          <form
            className="panel form"
            onSubmit={async (e) => {
              e.preventDefault();
              await action("saveDevice", {
                id: d.id,
                nickname,
                mode,
                config,
                enabled,
                profileId,
              });
            }}
          >
            <h2>Configuration</h2>
            <label>
              Nickname
              <input
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </label>
            <ModeSelect value={mode} onChange={setMode} />
            <label>
              Shared profile
              <select
                value={profileId}
                onChange={(e) => setProfileId(e.target.value)}
              >
                <option value="">Device-specific configuration</option>
                {data.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            {selected ? (
              <p className="callout">
                This LINK uses a shared profile. Edit the profile from Profiles
                to update all associated devices.
              </p>
            ) : (
              <ConfigEditor mode={mode} config={config} onChange={setConfig} />
            )}
            <label>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />
              Enabled for public visitors
            </label>
            <div className="row">
              <button className="primary" type="submit" disabled={!dirty}>
                Save changes
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setNickname(d.nickname);
                  setMode(d.mode);
                  setConfig(d.config);
                  setEnabled(d.enabled);
                  setProfileId(d.profileId || "");
                }}
              >
                Cancel edits
              </button>
            </div>
            {dirty && <small>Unsaved changes</small>}
          </form>
          <div className="panel stack">
            <h2>Lost mode</h2>
            <p>
              Temporarily switch to a recovery page without changing your saved
              mode. LINK is not a GPS tracker.
            </p>
            <label>
              Recovery instructions
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </label>
            <button
              className={d.lost ? "primary" : "secondary"}
              onClick={() =>
                action(
                  "lost",
                  { id: d.id, lost: !d.lost, instructions },
                  d.lost ? "Item marked recovered." : "Lost mode enabled.",
                )
              }
            >
              {d.lost ? <Check size={16} /> : <AlertTriangle size={16} />}{" "}
              {d.lost ? "Mark recovered" : "Enable lost mode"}
            </button>
          </div>
          <div className="panel stack">
            <h2>Ownership transfer</h2>
            <p>
              The recipient needs an Otherkind ID. The transfer expires after 24
              hours and preserves the public URL while resetting private
              configuration.
            </p>
            {transfer && (
              <>
                <p className="copy">{transfer}</p>
                <CopyButton value={transfer} label="Copy transfer code" />
                <small>Share privately with the intended recipient.</small>
              </>
            )}
            {d.transferPending ? (
              <button
                onClick={async () => {
                  await action(
                    "cancelTransfer",
                    { id: d.id },
                    "Transfer cancelled.",
                  );
                  setTransfer("");
                }}
              >
                Cancel transfer
              </button>
            ) : (
              <button
                className="secondary"
                onClick={async () => {
                  if (
                    confirm(
                      "Create a private, single-use transfer code? Current ownership remains until redeemed.",
                    )
                  ) {
                    const r = await action(
                      "transfer",
                      { id: d.id },
                      "Transfer code created.",
                    );
                    if (r) setTransfer(r.code);
                  }
                }}
              >
                Start ownership transfer
              </button>
            )}
          </div>
          <div className="panel stack">
            <h2>Remove device</h2>
            <p>
              Retire this LINK permanently. Its configuration and owner-specific
              device history are removed, and the public URL stops working. Use
              ownership transfer instead if giving it to someone.
            </p>
            <button
              className="danger"
              onClick={async () => {
                if (
                  prompt(
                    "Type RETIRE to permanently remove this LINK from your account.",
                  ) === "RETIRE"
                ) {
                  const r = await action(
                    "retireDevice",
                    { id: d.id, confirm: "RETIRE" },
                    "LINK retired.",
                  );
                  if (r) location.href = "/app/devices";
                }
              }}
            >
              Retire and remove LINK
            </button>
          </div>
          <div className="panel stack">
            <h2>Device activity</h2>
            <EventList
              devices={[d]}
              items={data.events
                .filter((e) => e.deviceId === d.id)
                .slice(0, 10)}
            />
          </div>
        </div>
        <div className="preview">
          <p className="eyebrow" style={{ padding: 12 }}>
            LIVE PUBLIC PREVIEW
          </p>
          {!enabled || d.adminBlocked ? (
            <div className="public-card">
              <h2>This LINK is disabled</h2>
            </div>
          ) : (
            <PublicView
              mode={d.lost ? "Recovery" : mode}
              config={preview}
              lost={d.lost}
              preview
            />
          )}
        </div>
      </div>
    </>
  );
}
function Profiles({ data, action }: { data: Data; action: Action }) {
  const [editing, setEditing] = useState<Profile | null>(null),
    [name, setName] = useState(""),
    [kind, setKind] = useState<Profile["kind"]>("Personal"),
    [config, setConfig] = useState(blankConfig());
  const [open, setOpen] = useState(false);
  const select = (p?: Profile) => {
    setEditing(p || null);
    setName(p?.name || "");
    setKind(p?.kind || "Personal");
    setConfig(p?.config || blankConfig());
    setOpen(true);
  };
  const mode: Mode =
    kind === "Professional"
      ? "Business"
      : kind === "Portfolio"
        ? "Portfolio"
        : kind === "Social"
          ? "Social"
          : "Identity";
  return (
    <>
      <Heading
        title="Profiles"
        subtitle="Reusable digital identities, ready for Passport."
      >
        <button className="primary" onClick={() => select()}>
          <Plus size={17} />
          New profile
        </button>
      </Heading>
      {open ? (
        <div className="two">
          <form
            className="panel form"
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await action("saveProfile", {
                id: editing?.id,
                profile: { name, kind, config },
              });
              if (r) setOpen(false);
            }}
          >
            <label>
              Profile label
              <input
                value={name}
                required
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Profile type
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as Profile["kind"])}
              >
                {["Personal", "Professional", "Social", "Portfolio"].map(
                  (k) => (
                    <option key={k}>{k}</option>
                  ),
                )}
              </select>
            </label>
            <ConfigEditor config={config} mode={mode} onChange={setConfig} />
            <div className="row">
              <button className="primary">Save profile</button>
              <button
                type="button"
                className="secondary"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              {editing && (
                <button
                  type="button"
                  className="danger"
                  onClick={async () => {
                    if (confirm("Delete this profile?")) {
                      const r = await action("deleteProfile", {
                        id: editing.id,
                      });
                      if (r) setOpen(false);
                    }
                  }}
                >
                  Delete
                </button>
              )}
            </div>
          </form>
          <div className="preview">
            <PublicView
              mode={mode}
              config={publicConfig(config, mode)}
              preview
            />
          </div>
        </div>
      ) : (
        <div className="grid">
          {data.profiles.map((p) => (
            <button
              key={p.id}
              className="panel stack"
              style={{
                display: "grid",
                justifyContent: "stretch",
                textAlign: "left",
              }}
              onClick={() => select(p)}
            >
              <div className="avatar">{p.name.slice(0, 2).toUpperCase()}</div>
              <h3>{p.name}</h3>
              <p>
                {p.kind} ·{" "}
                {data.devices.filter((d) => d.profileId === p.id).length} linked
                devices
              </p>
              <span className="row muted">
                Edit profile <ChevronRight size={16} />
              </span>
            </button>
          ))}
          {!data.profiles.length && (
            <p>Create a reusable profile for your LINK collection.</p>
          )}
        </div>
      )}
    </>
  );
}
function Account({ data, action }: { data: Data; action: Action }) {
  const [name, setName] = useState(data.user.name),
    [privacy, setPrivacy] = useState(data.user.privacy),
    [notifications, setNotifications] = useState(data.user.notifications);
  return (
    <>
      <Heading
        title="Otherkind ID"
        subtitle="Manage your account and privacy preferences."
      />
      <div className="stack" style={{ maxWidth: 720 }}>
        <div className="panel row">
          <div className="avatar">{name.slice(0, 2).toUpperCase()}</div>
          <div>
            <h2>{name}</h2>
            <p>{data.user.email}</p>
          </div>
        </div>
        <form
          className="panel form"
          onSubmit={(e) => {
            e.preventDefault();
            action("settings", { name, privacy, notifications });
          }}
        >
          <h2>Account settings</h2>
          <label>
            Display name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={privacy}
              onChange={(e) => setPrivacy(e.target.checked)}
            />
            Privacy-conscious preferences
          </label>
          <label>
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
            />
            Notification preferences
          </label>
          <button className="primary">Save settings</button>
          <p>
            Public fields are controlled per profile and device. Notifications
            are stored in-app.
          </p>
        </form>
        <div className="panel stack">
          <h2>Personal data</h2>
          <button
            className="secondary"
            onClick={() =>
              saveFile(
                "otherkind-account-data.json",
                JSON.stringify(
                  {
                    user: data.user,
                    devices: data.devices,
                    profiles: data.profiles,
                    events: data.events,
                    notifications: data.notifications,
                  },
                  null,
                  2,
                ),
              )
            }
          >
            <Download size={17} />
            Export account data
          </button>
          <button
            onClick={() => {
              if (
                confirm(
                  "Delete your recorded interaction and activity history?",
                )
              )
                action("deleteActivity");
            }}
            className="secondary"
          >
            Delete activity history
          </button>
          <button
            className="danger"
            onClick={async () => {
              if (
                prompt(
                  "This retires all your LINK devices and deletes your account. Type DELETE to confirm.",
                ) === "DELETE"
              ) {
                const r = await action("deleteAccount", { confirm: "DELETE" });
                if (r) location.href = "/";
              }
            }}
          >
            Delete account
          </button>
          <button
            className="secondary"
            onClick={async () => {
              await api("logout");
              location.href = "/sign-in";
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
          {canManufacture(data.user) && (
            <a className="button" href="/admin">
              Manufacturing portal
            </a>
          )}
          <a href="/app/profiles" className="button">
            Profiles
          </a>
          <a href="/app/help" className="button">
            Help & setup
          </a>
          <a href="/app/notifications" className="button">
            Notifications
          </a>
        </div>
      </div>
    </>
  );
}
function Admin({
  data,
  section,
  action,
}: {
  data: Data;
  section: string;
  action: Action;
}) {
  const inventory = data.inventory || [],
    batches = data.batches || [];
  const [product, setProduct] = useState<Product>("LINK Key"),
    [count, setCount] = useState(1),
    [batchName, setBatchName] = useState("Prototype batch"),
    [rows, setRows] = useState<BatchRow[]>([]),
    [batch, setBatch] = useState(""),
    [deviceId, setDeviceId] = useState(""),
    [query, setQuery] = useState(""),
    [notes, setNotes] = useState("");
  const selectedBatch = batch || batches[0]?.id;
  const list = inventory.filter((d) => d.batch === selectedBatch);
  const d = list.find((x) => x.id === deviceId) || list[0];
  const url = d ? data.baseUrl + "/t/" + d.publicId : "";
  const update = async (status: Status, passed?: boolean) => {
    if (d) await action("manufacturing", { id: d.id, status, passed, notes });
  };
  const csv = () => {
    const quote = (x: string) => '"' + x.replace(/"/g, '""') + '"';
    saveFile(
      "LINK-batch-credentials.csv",
      [
        "Product,Serial,Public URL,Activation code",
        ...rows.map((r) =>
          [r.product, r.serial, r.url, r.activation].map(quote).join(","),
        ),
      ].join("\n"),
      "text/csv",
    );
  };
  return (
    <>
      {section === "overview" ? (
        <>
          <Heading
            title="Manufacturing overview"
            subtitle="Manage Otherkind's LINK inventory and production."
          >
            <a className="button primary" href="/admin/batches">
              <Plus size={17} />
              Create batch
            </a>
          </Heading>
          <div className="grid">
            {[
              ["Devices", inventory.length],
              ["Batches", batches.length],
              ["Activated", inventory.filter((x) => x.ownerId).length],
              [
                "Ready for sale",
                inventory.filter((x) => x.status === "Ready for sale").length,
              ],
            ].map(([label, value]) => (
              <div className="panel stat" key={String(label)}>
                <p>{label}</p>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <div className="panel stack" style={{ marginTop: 20 }}>
            <h2>Manufacturing workflow</h2>
            <div className="grid">
              {[
                [
                  "Create device",
                  "Generate permanent URL and private credentials.",
                  "batches",
                ],
                [
                  "Program NFC",
                  "Copy URL and verify physical tags.",
                  "workstation",
                ],
                [
                  "Review inventory",
                  "Monitor production and activation status.",
                  "inventory",
                ],
              ].map(([title, text, slug]) => (
                <a className="panel stack" href={"/admin/" + slug} key={slug}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <ArrowUpRight size={20} />
                </a>
              ))}
            </div>
          </div>
        </>
      ) : section === "batches" ? (
        <>
          <Heading
            title="Manufacture LINK"
            subtitle="Generate secure device identifiers and one-time activation credentials."
          />
          <div className="panel stack" style={{ maxWidth: 700 }}>
            <form
              className="form"
              onSubmit={async (e) => {
                e.preventDefault();
                const r = await action(
                  "createBatch",
                  { product, count, name: batchName },
                  "Batch generated. Export credentials now.",
                );
                if (r) setRows(r.rows);
              }}
            >
              <label>
                Product family
                <select
                  value={product}
                  onChange={(e) => setProduct(e.target.value as Product)}
                >
                  {productTypes.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label>
                Batch name
                <input
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  required
                />
              </label>
              <label>
                Quantity
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                />
              </label>
              <button className="primary">
                <Plus size={17} />
                Generate {count} LINK {count === 1 ? "device" : "devices"}
              </button>
            </form>
          </div>
          {rows.length > 0 && (
            <div className="modal">
              <div className="panel stack">
                <div className="row between">
                  <h2>New activation credentials</h2>
                  <button
                    className="secondary no-print"
                    onClick={() => {
                      if (
                        confirm(
                          "Have you securely exported the one-time activation codes? They cannot be viewed again.",
                        )
                      )
                        setRows([]);
                    }}
                  >
                    Close
                  </button>
                </div>
                <p className="alert">
                  Sensitive ownership credentials. Export or print now;
                  plaintext activation codes are not stored and cannot be viewed
                  again.
                </p>
                <div className="row no-print">
                  <button className="primary" onClick={csv}>
                    <Download size={17} />
                    Export CSV
                  </button>
                  <button onClick={() => window.print()}>
                    Print activation cards
                  </button>
                </div>
                {rows.map((r) => (
                  <div key={r.id} className="panel stack">
                    <Brand />
                    <h2>{r.product}</h2>
                    <p>Serial: {r.serial}</p>
                    <label>Private activation code</label>
                    <strong className="copy">{r.activation}</strong>
                    <CopyButton
                      value={r.activation}
                      label="Copy activation code"
                    />
                    <p>
                      Sign in and enter the private code at {data.baseUrl}
                      /activate. The public QR below opens your LINK.
                    </p>
                    <QR url={r.url} download={false} />
                    <p className="copy">{r.url}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : section === "inventory" ? (
        <>
          <Heading
            title="Device inventory"
            subtitle="Track every manufactured LINK."
          >
            <a className="button primary" href="/admin/batches">
              <Plus size={16} />
              New batch
            </a>
          </Heading>
          <div className="panel stack">
            <label>
              Search serial or product
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search inventory"
              />
            </label>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Serial</th>
                    <th>Product</th>
                    <th>Batch</th>
                    <th>Status</th>
                    <th>Ownership</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory
                    .filter((x) =>
                      (x.serial + " " + x.product + " " + x.batch)
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    )
                    .map((x) => (
                      <tr key={x.id}>
                        <td>{x.serial}</td>
                        <td>{x.product}</td>
                        <td>{x.batch}</td>
                        <td>{x.status}</td>
                        <td>{x.ownerId ? "Activated" : "Unassigned"}</td>
                        <td>
                          <a
                            href={"/t/" + x.publicId}
                            target="_blank"
                            className="button secondary"
                          >
                            <ExternalLink size={14} />
                            View
                          </a>
                          {data.user.role === "administrator" && (
                            <button
                              className="secondary"
                              onClick={() => {
                                if (
                                  confirm(
                                    "Change public availability of this device?",
                                  )
                                )
                                  action("disable", {
                                    id: x.id,
                                    enabled: !!x.adminBlocked,
                                  });
                              }}
                            >
                              {x.adminBlocked ? "Enable" : "Disable"}
                            </button>
                          )}
                          {data.user.role === "administrator" &&
                            !x.ownerId &&
                            x.status !== "Retired" && (
                              <button
                                className="secondary"
                                onClick={async () => {
                                  if (
                                    !confirm(
                                      "Replace this device’s activation code? The previous code will stop working.",
                                    )
                                  )
                                    return;
                                  const r = await action(
                                    "replaceActivation",
                                    { id: x.id, confirm: true },
                                    "Activation credential replaced.",
                                  );
                                  if (r) {
                                    const row = r.row as BatchRow;
                                    saveFile(
                                      "LINK-replacement-" + row.serial + ".txt",
                                      "SENSITIVE - PRIVATE ACTIVATION CODE\n" +
                                        row.serial +
                                        "\n" +
                                        row.activation +
                                        "\n" +
                                        row.url,
                                      "text/plain",
                                    );
                                    prompt(
                                      "Save this new private code now. It will not be shown again.",
                                      row.activation,
                                    );
                                  }
                                }}
                              >
                                Replace code
                              </button>
                            )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : section === "workstation" ? (
        <>
          <Heading
            title="NFC workstation"
            subtitle="Program, verify and quality-check the physical product."
          />
          <div className="two">
            <div className="panel form">
              <label>
                Manufacturing batch
                <select
                  value={selectedBatch || ""}
                  onChange={(e) => {
                    setBatch(e.target.value);
                    setDeviceId("");
                  }}
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} · {b.id}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Device
                <select
                  value={d?.id || ""}
                  onChange={(e) => setDeviceId(e.target.value)}
                >
                  {list.map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.serial} · {x.product}
                    </option>
                  ))}
                </select>
              </label>
              {d && (
                <>
                  <Art product={d.product} />
                  <h3>{d.serial}</h3>
                  <p>Manufacturing status: {d.status}</p>
                  <label>Permanent NFC URL</label>
                  <p className="copy">{url}</p>
                  <CopyButton value={url} />
                  <QR url={url} />
                  <a
                    className="button secondary"
                    href={"/t/" + d.publicId}
                    target="_blank"
                  >
                    <Nfc size={17} />
                    Simulate NFC tap
                  </a>
                  <label>
                    Update manufacturing status
                    <select
                      value={d.status}
                      disabled={!!d.ownerId}
                      onChange={(e) => update(e.target.value as Status)}
                    >
                      {statuses
                        .filter((s) => s !== "Activated" || d.ownerId)
                        .map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                    </select>
                  </label>
                  <button
                    disabled={!!d.ownerId}
                    onClick={() => {
                      if (
                        confirm(
                          "Confirm the physical NFC chip was successfully programmed, or intentionally log a simulator-only manufacturing record.",
                        )
                      )
                        update("NFC programmed");
                    }}
                  >
                    Record NFC programmed
                  </button>
                  <label>
                    Quality control notes
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </label>
                  <div className="row">
                    <button
                      disabled={!!d.ownerId}
                      onClick={() => update("Quality checked", true)}
                    >
                      Pass QC
                    </button>
                    <button
                      disabled={!!d.ownerId}
                      onClick={() => update("NFC programmed", false)}
                    >
                      Fail QC
                    </button>
                  </div>
                  <button
                    disabled={!!d.ownerId}
                    onClick={() => update("Packaged")}
                  >
                    Mark packaged
                  </button>
                  <button
                    className="primary"
                    onClick={() =>
                      setDeviceId(
                        list[
                          (list.findIndex((x) => x.id === d.id) + 1) %
                            list.length
                        ]?.id,
                      )
                    }
                  >
                    Next device <ArrowRight size={16} />
                  </button>
                </>
              )}
            </div>
            <div className="panel stack" style={{ alignSelf: "start" }}>
              <h2>Programming instructions</h2>
              <p>1. Copy the permanent public URL (not the activation code).</p>
              <p>
                2. Open a compatible NFC writer app on your NFC-enabled phone
                and select a URL/URI NDEF record.
              </p>
              <p>
                3. Write the URL and hold the chip to the phone until the app
                confirms success.
              </p>
              <p>
                4. Tap with an NFC-enabled phone, verify the correct page, then
                explicitly record programming and quality checks here.
              </p>
              <div className="callout">
                Web NFC writing is not available in this release. Use an
                external NFC-writing app. Simulate a tap before physical chips
                arrive; a simulator does not write a chip.
              </div>
              <p>
                Localhost cannot be opened from a different phone. For physical
                testing, configure an accessible HTTPS base URL and use the
                matching deployment.
              </p>
            </div>
          </div>
        </>
      ) : section === "audit" ? (
        <>
          <Heading
            title="Audit log"
            subtitle="Privileged manufacturing operations."
          />
          <div className="panel table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Actor ID</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {data.audits?.map((a) => (
                  <tr key={a.id}>
                    <td>{a.action}</td>
                    <td>{a.target}</td>
                    <td>{a.actor}</td>
                    <td>{fmt(a.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <Heading
            title="Abuse reports"
            subtitle="Review reports about public LINK experiences."
          />
          <div className="stack">
            {data.reports?.map((r) => (
              <div className="panel stack" key={r.id}>
                <div className="row between">
                  <h3>{r.resolved ? "Resolved" : "Open report"}</h3>
                  <small>{fmt(r.at)}</small>
                </div>
                <p>{r.reason}</p>
                <p className="copy">{r.publicId}</p>
                <a className="button" href={"/t/" + r.publicId} target="_blank">
                  Review public page
                </a>
                {data.user.role === "administrator" && !r.resolved && (
                  <button onClick={() => action("resolveReport", { id: r.id })}>
                    Mark resolved
                  </button>
                )}
              </div>
            ))}
            {!data.reports?.length && <div className="panel">No reports.</div>}
          </div>
        </>
      )}
    </>
  );
}
