import { describe, it, expect } from "vitest";
import {
  publicId,
  code,
  digest,
  passwordHash,
  checkPassword,
} from "../lib/crypto";
import {
  emptyState,
  blankConfig,
  owned,
  publicExperience,
  safeUrl,
  validateMode,
  type User,
} from "../lib/model";
import {
  newDevice,
  activate,
  transferStart,
  redeemTransfer,
  setLost,
  recordTap,
  recovery,
  rate,
} from "../lib/service";
const owner: User = {
  id: "owner",
  name: "Owner",
  email: "owner@example.com",
  role: "customer",
  created: "",
  privacy: true,
  notifications: true,
};
const recipient = { ...owner, id: "recipient" };
function fixture() {
  const s = emptyState();
  const { device, activation } = newDevice(s, "LINK Key", "B1");
  return { s, device, activation };
}
describe("Credential security", () => {
  it("generates unique cryptographic identifiers and URL-safe codes", () => {
    const ids = Array.from({ length: 100 }, publicId);
    expect(new Set(ids).size).toBe(100);
    expect(ids[0]).toMatch(/^[\w-]{22}$/);
    expect(code()).toMatch(/^[\w-]{24}$/);
  });
  it("stores hashed activation credentials, not plaintext", () => {
    const { device, activation } = fixture();
    expect(device.activationHash).toBe(digest(activation));
    expect(JSON.stringify(device)).not.toContain(activation);
  });
  it("uses salted scrypt for demo passwords", () => {
    const h = passwordHash("hello-world");
    expect(checkPassword("hello-world", h)).toBe(true);
    expect(checkPassword("other", h)).toBe(false);
    expect(passwordHash("hello-world")).not.toBe(h);
  });
  it("rejects public IDs, invalid or reused activation codes", () => {
    const { s, device, activation } = fixture();
    expect(() =>
      activate(s, owner, device.publicId, "Key", "Identity"),
    ).toThrow();
    activate(s, owner, activation, "Key", "Identity");
    expect(device.ownerId).toBe(owner.id);
    expect(device.activationHash).toBeUndefined();
    expect(() =>
      activate(s, recipient, activation, "Key", "Identity"),
    ).toThrow();
  });
  it("enforces ownership", () => {
    const { s, device, activation } = fixture();
    activate(s, owner, activation, "Key", "Identity");
    expect(owned(s, owner, device.id)).toBe(device);
    expect(() => owned(s, recipient, device.id)).toThrow();
  });
  it("rate limits attempts", () => {
    const s = emptyState();
    rate(s, "test", 1, 60000);
    expect(() => rate(s, "test", 1, 60000)).toThrow();
  });
});
describe("Public experience and lifecycle", () => {
  it("validates HTTPS only URLs", () => {
    for (const u of [
      "javascript:alert(1)",
      "http://test.com",
      "https://u:p@example.com",
      "not a URL",
    ])
      expect(safeUrl(u)).toBe(false);
    expect(safeUrl("https://example.com/a")).toBe(true);
  });
  it("requires safe mode configuration", () => {
    expect(() => validateMode("Custom URL", blankConfig())).toThrow();
    expect(() => validateMode("Wi-Fi", blankConfig())).toThrow();
    expect(
      validateMode("Custom URL", {
        ...blankConfig(),
        destination: "https://example.com",
      }).destination,
    ).toBe("https://example.com");
  });
  it("does not expose private email or phone except opted-in", () => {
    const { s, device, activation } = fixture();
    activate(s, owner, activation, "Key", "Identity");
    device.config = {
      ...blankConfig("Owner"),
      email: "private@example.com",
      phone: "123",
    };
    const p = publicExperience(device);
    expect(p.status).toBe("active");
    expect(p.status === "active" && p.config.email).toBe("");
    device.config.showEmail = true;
    const p2 = publicExperience(device);
    expect(p2.status === "active" && p2.config.email).toBe(
      "private@example.com",
    );
  });
  it("records only active public interactions", () => {
    const { s, device, activation } = fixture();
    expect(recordTap(s, device.publicId).status).toBe("unactivated");
    activate(s, owner, activation, "Key", "Identity");
    recordTap(s, device.publicId);
    expect(s.events.filter((e) => e.kind === "Interaction")).toHaveLength(1);
    device.adminBlocked = true;
    expect(recordTap(s, device.publicId).status).toBe("disabled");
    expect(s.events.filter((e) => e.kind === "Interaction")).toHaveLength(1);
  });
  it("lost mode overrides then restores the original configuration", () => {
    const { s, device, activation } = fixture();
    activate(s, owner, activation, "Wallet", "Business");
    device.config.bio = "Work";
    setLost(s, owner, device.id, true, "Please return");
    const p = recordTap(s, device.publicId);
    expect(p.status === "active" && p.mode).toBe("Recovery");
    recovery(s, device.publicId, "Found it", "", "");
    expect(s.notifications[0].message).toBe("Found it");
    setLost(s, owner, device.id, false, "");
    const q = recordTap(s, device.publicId);
    expect(q.status === "active" && q.mode).toBe("Business");
    expect(device.config.bio).toBe("Work");
  });
  it("transfers securely while preserving public ID and wiping old information", () => {
    const { s, device, activation } = fixture();
    activate(s, owner, activation, "Key", "Identity");
    device.config.bio = "Personal";
    const original = device.publicId;
    const secret = transferStart(s, owner, device.id);
    expect(device.transfer?.hash).toBe(digest(secret));
    redeemTransfer(s, recipient, secret);
    expect(device.publicId).toBe(original);
    expect(device.ownerId).toBe(recipient.id);
    expect(device.config.bio).toBe("");
    expect(device.enabled).toBe(false);
    expect(() => redeemTransfer(s, owner, secret)).toThrow();
  });
  it("rejects expired transfer codes", () => {
    const { s, device, activation } = fixture();
    activate(s, owner, activation, "Key", "Identity");
    const secret = transferStart(s, owner, device.id);
    device.transfer!.expires = Date.now() - 1;
    expect(() => redeemTransfer(s, recipient, secret)).toThrow();
  });
});
