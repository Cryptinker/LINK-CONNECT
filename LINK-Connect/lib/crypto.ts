import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
export const id = () => randomUUID();
export const publicId = () => randomBytes(16).toString("base64url");
export const code = () => randomBytes(18).toString("base64url");
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export const passwordHash = (password: string) => {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
};
export const checkPassword = (password: string, hash: string) => {
  const [salt, stored] = hash.split(":");
  if (!salt || !stored) return false;
  const a = scryptSync(password, salt, 64),
    b = Buffer.from(stored, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
};
export const now = () => new Date().toISOString();
