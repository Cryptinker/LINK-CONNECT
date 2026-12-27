# Architecture
Next.js App Router + strict TypeScript, React, Tailwind CSS, Lucide icons and original SVG product art. The landing, customer, public tap, and administration experiences are separate routes with responsive interfaces. Public responses are explicitly projected on the server. App navigation is client-rendered, API responses no-store.

```
Physical NDEF URL => /t/[publicId] => POST /api/link tap => repository => public view
Customer / admin UI => authenticated POST /api/link => validated service => repository
                                              | SQLite local (single transactional state row)
                                              | Firestore pilot (Admin SDK single transactional snapshot)
```

- lib/model.ts: typed entities, Zod mode and profile schema, visibility projection and ownership helpers.
- lib/crypto.ts: random public and secret IDs, SHA-256 for high-entropy credentials, salted scrypt local passwords.
- lib/service.ts: manufacturing, activation, transfer, lost mode, interaction and notification workflows.
- lib/repo.ts: repository transaction/read abstraction. Node SQLite BEGIN IMMEDIATE; Firestore transaction for pilot. No browser direct database access.
- app/api/link/route.ts: request validation, authentication, server RBAC/ownership, rate limiting and response shaping.
- components/: shared UI, original products, mode renderer, customer/admin workspace.

The permanent URL is derived from the configured base domain and immutable public identifier. **Freeze the production domain before manufacturing actual tags.** Changing the server domain is a migration, not a mode change. An HTTPS custom destination is presented as an explicit exit link so visitors can inspect it and report abuse rather than being silently forwarded.

Local database is intentionally simple and persistent; production needs a normalized repository, scalable rate limiter, record-level queries and indexed retention jobs. Firebase integration uses a single Firestore document for transactional compatibility and must not be scaled as-is.
