# Deployment preparation (not performed)

**Do not expose the local demo to the internet.** For the first local workflow, use `npm run dev`. Production NODE_ENV disables local auth/database at runtime by design.

## Controlled Firebase pilot preparation
1. Create and configure an authorized Firebase project. Enable email/password auth, email verification, password reset, and configure the custom HTTPS domain as an allowed auth domain. Use project settings for browser values.
2. Provision a restricted service account for Firebase Admin SDK and keep its credentials on the server. Do not commit private keys.
3. Configure Firestore in locked-down mode using the supplied firestore.rules. firestore.indexes.json is empty because snapshot access does not use compound queries.
4. Copy .env.example to .env.local and fill actual values: LINK_MODE=firebase, LINK_BASE_URL=https://your-authorized-domain, LINK_RATE_SECRET (32+ random characters), FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY (escaped newlines), NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID. Set browser variables at build time.
5. Build and start on a reviewed private test environment with correct Host/Origin forwarding and TLS. Use a trusted edge reverse proxy overwriting forwarded IP rather than accepting client claims; all public mutation requests require same origin. Provision a restricted role via the trusted operator script after the initial verified account has signed in.
6. Verify role, credential issuance, atomic claim, data visibility, anti-abuse measures, backup, transfer and deletion with real Firebase staging credentials. Test across supported devices.
7. Only after migrating from the single-document Firestore pilot, testing production auth, security assessment, operational and privacy readiness, plan a real commercial launch on a publicly accessible HTTPS server.

The Firebase adapter is not validated against a real project; no deployment, billing or provider setup has occurred. Public NFC pages require internet access. Preserve the domain and all public IDs when migrating. A phone outside the development network cannot access localhost.

Trusted operator CLI (after the user has verified email and signed into the app; provide Firebase credentials as environment variables):
```sh
node --experimental-strip-types scripts/grant-role.ts FIREBASE_USER_UID administrator CONFIRM
```
This operation is not exposed to customers. Never use demo credentials in staging or production.
