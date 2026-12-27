import { firebaseEnabled, transaction } from "../lib/repo.ts";
import { getAuth } from "firebase-admin/auth";
import { firebaseApp } from "../lib/repo.ts";
import { id, now } from "../lib/crypto.ts";
import type { Role } from "../lib/model.ts";
const [uid, role, confirm] = process.argv.slice(2);
if (
  !firebaseEnabled() ||
  !uid ||
  !["administrator", "manufacturing", "customer"].includes(role) ||
  confirm !== "CONFIRM"
) {
  throw new Error(
    "Trusted operator only: configure Firebase credentials, then provide UID ROLE CONFIRM. No local demo grants.",
  );
}
const account = await getAuth(firebaseApp()).getUser(uid);
if (!account.emailVerified) throw new Error("Verified account required.");
await transaction((s) => {
  const u = s.users.find((u) => u.id === uid);
  if (!u) throw new Error("Account must first sign in to Otherkind ID.");
  u.role = role as Role;
  s.audits.unshift({
    id: id(),
    actor: "trusted-server-operator",
    action: "Role granted: " + role,
    target: uid,
    at: now(),
  });
});
console.log("Role updated for " + uid);
