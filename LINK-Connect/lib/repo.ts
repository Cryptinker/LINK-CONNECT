import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { emptyState, type State } from "./model.ts";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
export const firebaseEnabled = () => process.env.LINK_MODE === "firebase";
export function assertLocal() {
  if (process.env.NODE_ENV === "production" || firebaseEnabled())
    throw new Error(
      "Local demo authentication is disabled outside development.",
    );
}
export function baseUrl() {
  const raw = process.env.LINK_BASE_URL || "http://localhost:3000";
  const u = new URL(raw);
  if (
    firebaseEnabled() &&
    (u.protocol !== "https:" ||
      !process.env.LINK_RATE_SECRET ||
      process.env.LINK_RATE_SECRET.length < 32)
  )
    throw new Error("Production requires HTTPS and LINK_RATE_SECRET.");
  return u.origin;
}
export function firebaseApp() {
  if (!firebaseEnabled()) throw new Error("Firebase mode not enabled.");
  baseUrl();
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } =
    process.env;
  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY)
    throw new Error("Firebase server configuration missing.");
  return (
    getApps()[0] ??
    initializeApp({
      credential: cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
    })
  );
}
let sqlite: DatabaseSync | undefined;
function db() {
  assertLocal();
  if (!sqlite) {
    const path = resolve(
      /*turbopackIgnore: true*/ process.env.LINK_DB_PATH || "data/link.sqlite",
    );
    mkdirSync(dirname(path), { recursive: true });
    sqlite = new DatabaseSync(path);
    sqlite.exec(
      "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)",
    );
    sqlite
      .prepare("INSERT OR IGNORE INTO state VALUES (1,?)")
      .run(JSON.stringify(emptyState()));
  }
  return sqlite;
}
export async function transaction<T>(fn: (s: State) => T): Promise<T> {
  if (firebaseEnabled()) {
    const fs = getFirestore(firebaseApp());
    const doc = fs.collection("internal").doc("state");
    return fs.runTransaction(async (tx) => {
      const snap = await tx.get(doc);
      const state: State = snap.exists
        ? JSON.parse(snap.get("payload"))
        : emptyState();
      const r = fn(state);
      tx.set(doc, { payload: JSON.stringify(state) });
      return r;
    });
  }
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const row = d.prepare("SELECT payload FROM state WHERE id=1").get() as {
      payload: string;
    };
    const s = JSON.parse(row.payload) as State;
    const result = fn(s);
    d.prepare("UPDATE state SET payload=? WHERE id=1").run(JSON.stringify(s));
    d.exec("COMMIT");
    return result;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
export async function readState<T>(fn: (s: State) => T): Promise<T> {
  if (firebaseEnabled()) {
    const snap = await getFirestore(firebaseApp())
      .collection("internal")
      .doc("state")
      .get();
    return fn(snap.exists ? JSON.parse(snap.get("payload")) : emptyState());
  }
  const row = db().prepare("SELECT payload FROM state WHERE id=1").get() as {
    payload: string;
  };
  return fn(JSON.parse(row.payload));
}
