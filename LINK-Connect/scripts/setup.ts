import { transaction, assertLocal } from "../lib/repo.ts";
import { emptyState, blankConfig } from "../lib/model.ts";
import { id, now, passwordHash, digest } from "../lib/crypto.ts";
import { newDevice, event, notify } from "../lib/service.ts";
assertLocal();
await transaction((s) => {
  if (s.users.length && !process.argv.includes("--reset")) {
    console.log("Database already initialized.");
    return;
  }
  Object.assign(s, emptyState());
  const customer = {
    id: id(),
    name: "Jordan",
    email: "jordan@demo.otherkind.local",
    password: passwordHash("LinkDemo2026!"),
    role: "customer" as const,
    created: now(),
    privacy: true,
    notifications: true,
  };
  const admin = {
    ...customer,
    id: id(),
    name: "Operations",
    email: "admin@demo.otherkind.local",
    role: "administrator" as const,
  };
  s.users.push(customer, admin);
  s.batches.push({
    id: "DEMO-001",
    name: "Prototype batch 001",
    created: now(),
  });
  for (const [product, nickname, mode] of [
    ["LINK Key", "Everyday keys", "Recovery"],
    ["LINK Tag", "Travel bag", "Recovery"],
    ["LINK Card", "Personal card", "Identity"],
  ] as const) {
    const { device: d } = newDevice(s, product, "DEMO-001");
    d.ownerId = customer.id;
    delete d.activationHash;
    d.nickname = nickname;
    d.mode = mode;
    d.status = "Activated";
    d.config = {
      ...blankConfig(nickname),
      instructions: "If found, please send me a message.",
      bio: mode === "Identity" ? "Computer science student and maker." : "",
    };
    event(s, d, "Activation");
    event(s, d, "Interaction");
    d.lastInteraction = now();
  }
  const { device: d } = newDevice(s, "LINK Universal", "DEMO-001");
  d.activationHash = digest("LINK-DEMO-UNIVERSAL-2026");
  const { device: d2 } = newDevice(s, "LINK Key", "DEMO-001");
  d2.activationHash = digest("LINK-DEMO-KEY-2026");
  s.profiles.push({
    id: id(),
    ownerId: customer.id,
    name: "Personal identity",
    kind: "Personal",
    config: {
      ...blankConfig("Jordan"),
      bio: "Building thoughtful technology.",
    },
    created: now(),
  });
  notify(
    s,
    customer.id,
    "Demo recovery message",
    "Sample: I found your bag near reception.",
    "recovery",
    s.devices[1].id,
  );
  console.log(
    "Seeded demo database. Demo credentials and test codes are in README.md.",
  );
});
