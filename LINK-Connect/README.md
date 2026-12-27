# OTHERKIND — LINK Connect

**Version 0.1 — local functional pilot.** LINK Connect manages physical NFC products through a permanent public URL. Owners can change the experience without rewriting the NFC chip. This release supports a local end-to-end virtual manufacturing and customer workflow, not a public deployment.

## Quick start

Requirements: Node.js **22.13+** (Node 24 LTS recommended), npm, a recent browser. Apple Silicon macOS, Windows and Linux can use the same commands; the built-in Node SQLite module avoids a native npm database dependency. Node may print an experimental SQLite warning.

1. Extract the complete archive.
2. Open Terminal (or PowerShell) in the `LINK-Connect` folder.

```sh
npm ci
npm run setup
npm run dev
```

Open **http://localhost:3000**. On macOS you can alternatively double-click `Launch LINK Connect.command` (after first allowing execution with `chmod +x "Launch LINK Connect.command"` if necessary). The launcher installs dependencies if missing, seeds the local database, starts Next development and opens the browser. Stop it with Ctrl+C. The first dependency install requires internet access; after install, local operation needs no Firebase project or paid service.

### Demo accounts
| Role | Email | Password |
|---|---|---|
| Customer | jordan@demo.otherkind.local | LinkDemo2026! |
| Administrator / manufacturing | admin@demo.otherkind.local | LinkDemo2026! |

Use the demo sign-in buttons, or create another local customer account. This GitHub-ready package excludes the database. `npm run setup` recreates `data/link.sqlite` with seeded demo data. Keep any existing real development database backed up privately. Demo auth is **development only**. Never use real personal data or deploy the local development server.

Unused demo activation codes: `LINK-DEMO-UNIVERSAL-2026` and `LINK-DEMO-KEY-2026`. These are deliberately documented demo credentials. Generated manufacturing codes have 144 bits of random entropy. Never reuse these demonstration codes for actual hardware.

## First complete workflow

1. Sign in as demo manufacturing admin, visit Manufacture, choose a product and quantity, then generate devices.
2. Export the private activation codes as CSV (one-time) or print activation cards. Use the permanent public URLs for NFC programming. Keep private codes offline and secure.
3. In NFC workstation, pick the batch and device. Copy its public URL; simulate a tap to see its unactivated experience.
4. Sign out, then sign in as demo customer. Register a LINK using the private activation code, nickname and mode.
5. In My Devices, open the device, choose Recovery, enter public instructions, then Save changes.
6. Use Simulate tap or open the public URL in a private browser window. Submit a finder message and read it in the customer inbox.
7. Enable and disable lost mode; the original configuration remains. Change to Identity or Custom URL while retaining the same permanent link.
8. To transfer, create a private transfer code, sign into another customer account and redeem it using Register LINK → Receive transfer. The recipient sets up the reset device and enables it.

## Routes

- `/` landing and mode simulator
- `/sign-in`, `/activate` Otherkind ID and entry
- `/app` customer portal
- `/t/[publicId]` public NFC experience
- `/admin` protected manufacturing portal

## Commands

- `npm run setup`: seed an empty local database; does not overwrite existing state.
- `npm run reset:demo`: explicitly **destroys all data** in the local demo database and seeds it again. Stop the server first.
- `npm run dev`: start development server.
- `npm run typecheck`, `npm run lint`, `npm test`: static checks and unit tests.
- `npx playwright install chromium` then `npm run test:e2e`: integration/browser tests with a separate test database and port; on Linux use `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium` if using system Chromium.
- `npm run build`: compile the production bundle. **Local auth intentionally refuses requests under production NODE_ENV**; use dev for demo.
- `npm run start`: intended only with a configured and reviewed Firebase pilot.

## Firebase
See DEPLOYMENT.md, SECURITY.md and .env.example. A Firebase Auth and Firestore adapter are included, but have not been tested against real Firebase credentials. Its whole-state Firestore transaction design is appropriate only for a small controlled pilot, not commercial scale. No services bought or deployed.

## Troubleshooting
- If port 3000 is occupied, stop the old server or run `npm run dev -- --port 3001` and set `LINK_BASE_URL=http://localhost:3001` before generating devices.
- If demo sign-in fails, confirm `npm run setup` completed and use dev (not production start).
- If a physical phone cannot reach localhost, see NFC_SETUP.md. Never program real tags with a localhost URL.
- If a QR image or external profile image fails, verify that the app is online and the image is a valid HTTPS URL.
- If Playwright is missing a browser, install Chromium or configure the system binary.
- If the app shows a service configuration error, verify environment variables. Do not paste secrets in public issues.

See DEVELOPMENT_REPORT.md for verified checks and outstanding release work.
