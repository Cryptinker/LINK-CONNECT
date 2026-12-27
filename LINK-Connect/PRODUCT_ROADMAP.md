# Product roadmap

## Local functional pilot (this release)
Virtual manufacture, generated credentials, persistent SQLite demo, secure activation, customer configuration, original product visuals, public tap simulator, recovery inbox, lost mode, ownership transfer, profiles and local activity monitoring.

## Before producing physical beta tags
- Fix a stable HTTPS domain and configure an authorized Firebase staging project.
- Migrate the Firestore snapshot to normalized, scalable collections and indexes; integration test real Firebase authentication and security.
- Add production role bootstrap, admin MFA and rate limiter, moderation workflow and incident monitoring.
- Test real NDEF URI writes and readback with actual devices. Improve activation-card printing and complete QC transition enforcement.
- Conduct accessibility and security assessments, refine profile field granularity, add email delivery and secure account deletion reconciliation.

## Later, if justified by validated customer demand
- Passport standalone; Otherkind ID/profile federation.
- New product family registry (CACHE/PIVOT), optional business/team accounts.
- Native Flutter companion, optional checkout integration, analytics opt-in improvements.
- No speculative subscriptions or checkout in v0.1.
