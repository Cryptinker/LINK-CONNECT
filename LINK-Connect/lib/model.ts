import { z } from "zod";
export const modes = [
  "Identity",
  "Business",
  "Recovery",
  "Pet",
  "Social",
  "Custom URL",
  "Portfolio",
  "Message",
  "Information",
  "Wi-Fi",
] as const;
export const productTypes = [
  "LINK Key",
  "LINK Tag",
  "LINK Card",
  "LINK Universal",
] as const;
export const statuses = [
  "Created",
  "Printed",
  "NFC programmed",
  "Quality checked",
  "Packaged",
  "Ready for sale",
  "Sold",
  "Activated",
  "Retired",
] as const;
export type Mode = (typeof modes)[number];
export type Role = "customer" | "administrator" | "manufacturing";
export type Product = (typeof productTypes)[number];
export type Status = (typeof statuses)[number];
export type User = {
  id: string;
  email: string;
  name: string;
  password?: string;
  role: Role;
  created: string;
  privacy: boolean;
  notifications: boolean;
};
export const safeUrl = (value: string) => {
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      !!u.hostname &&
      !u.username &&
      !u.password &&
      u.hostname !== "localhost"
    );
  } catch {
    return false;
  }
};
const short = z.string().trim().max(160);
const long = z.string().trim().max(2000);
const url = z
  .string()
  .max(1000)
  .refine((v) => !v || safeUrl(v), "Enter a valid HTTPS URL");
export const linkSchema = z.object({
  label: short.min(1),
  url: url.refine(Boolean, "URL required"),
});
export const configSchema = z
  .object({
    name: short,
    subtitle: short,
    bio: long,
    image: url,
    email: z
      .string()
      .max(254)
      .refine((v) => !v || z.email().safeParse(v).success, "Invalid email"),
    phone: short,
    website: url,
    links: z.array(linkSchema).max(12),
    instructions: long,
    destination: url,
    ssid: short,
    wifiPassword: short,
    showEmail: z.boolean(),
    showPhone: z.boolean(),
    showMedical: z.boolean(),
    medical: long,
  })
  .strict();
export type Config = z.infer<typeof configSchema>;
export function blankConfig(name = ""): Config {
  return {
    name,
    subtitle: "",
    bio: "",
    image: "",
    email: "",
    phone: "",
    website: "",
    links: [],
    instructions: "",
    destination: "",
    ssid: "",
    wifiPassword: "",
    showEmail: false,
    showPhone: false,
    showMedical: false,
    medical: "",
  };
}
export const profileSchema = z.object({
  name: short.min(1),
  kind: z.enum(["Personal", "Professional", "Social", "Portfolio"]),
  config: configSchema,
});
export type Profile = {
  id: string;
  ownerId: string;
  name: string;
  kind: "Personal" | "Professional" | "Social" | "Portfolio";
  config: Config;
  created: string;
};
export type Device = {
  id: string;
  publicId: string;
  serial: string;
  product: Product;
  batch: string;
  created: string;
  status: Status;
  ownerId?: string;
  activationHash?: string;
  transfer?: { hash: string; expires: number };
  nickname: string;
  mode: Mode;
  config: Config;
  profileId?: string;
  enabled: boolean;
  adminBlocked?: boolean;
  lost: boolean;
  lostInstructions: string;
  lastInteraction?: string;
  qc: { passed: boolean; notes: string; at: string; by: string }[];
};
export type Event = {
  id: string;
  deviceId: string;
  ownerId: string;
  kind: string;
  at: string;
};
export type Notification = {
  id: string;
  ownerId: string;
  deviceId?: string;
  kind: string;
  title: string;
  message: string;
  at: string;
  read: boolean;
  contact?: string;
  location?: string;
};
export type Audit = {
  id: string;
  actor: string;
  action: string;
  target: string;
  at: string;
};
export type Report = {
  id: string;
  publicId: string;
  reason: string;
  at: string;
  resolved: boolean;
};
export type Session = { hash: string; userId: string; expires: number };
export type State = {
  users: User[];
  devices: Device[];
  profiles: Profile[];
  events: Event[];
  notifications: Notification[];
  audits: Audit[];
  reports: Report[];
  sessions: Session[];
  limits: Record<string, { count: number; until: number }>;
  batches: { id: string; name: string; created: string }[];
};
export const emptyState = (): State => ({
  users: [],
  devices: [],
  profiles: [],
  events: [],
  notifications: [],
  audits: [],
  reports: [],
  sessions: [],
  limits: {},
  batches: [],
});
export function validateMode(mode: Mode, config: Config) {
  const c = configSchema.parse(config);
  if (mode === "Custom URL" && !safeUrl(c.destination))
    throw new Error("A valid HTTPS destination is required.");
  if (mode === "Wi-Fi" && !c.ssid)
    throw new Error("A guest network name is required.");
  return c;
}
export function publicConfig(c: Config, mode: Mode): Config {
  return {
    ...blankConfig(),
    name: c.name,
    subtitle: c.subtitle,
    bio: c.bio,
    image: c.image,
    website: c.website,
    links: c.links,
    instructions: c.instructions,
    destination: mode === "Custom URL" ? c.destination : "",
    ssid: mode === "Wi-Fi" ? c.ssid : "",
    wifiPassword: mode === "Wi-Fi" ? c.wifiPassword : "",
    email:
      (mode === "Identity" || mode === "Business") && c.showEmail
        ? c.email
        : "",
    phone:
      (mode === "Identity" || mode === "Business") && c.showPhone
        ? c.phone
        : "",
    medical: mode === "Pet" && c.showMedical ? c.medical : "",
    showEmail: c.showEmail,
    showPhone: c.showPhone,
    showMedical: c.showMedical,
  };
}
export function publicExperience(d: Device, profile?: Profile) {
  if (!d.ownerId || !d.enabled || d.adminBlocked)
    return { status: !d.ownerId ? "unactivated" : "disabled" } as const;
  const mode = d.lost ? "Recovery" : d.mode;
  const c = d.lost
    ? { ...blankConfig(d.nickname), instructions: d.lostInstructions }
    : (profile?.config ?? d.config);
  try {
    validateMode(mode, c);
  } catch {
    return { status: "invalid" } as const;
  }
  return {
    status: "active",
    publicId: d.publicId,
    product: d.product,
    mode,
    lost: d.lost,
    config: publicConfig(c, mode),
  } as const;
}
export function owned(s: State, user: User, id: string) {
  const d = s.devices.find((d) => d.id === id && d.ownerId === user.id);
  if (!d) throw new Error("Device not found or access denied.");
  return d;
}
export function canManufacture(u: User) {
  return u.role === "administrator" || u.role === "manufacturing";
}
export function effectiveMode(d: Device) {
  return d.lost ? "Recovery" : d.mode;
}
