# Passport integration
Otherkind ID is the account boundary. Profile stores ownerId, label, kind (Personal, Professional, Social, Portfolio), reusable typed configuration and public visibility choices. Devices reference Profile by ID and the API resolves only a profile owned by the current device owner. Changing a profile updates all its associated LINK experiences. Transfers remove the previous profile reference.

A future independent Passport app should use the same identity provider and normalized profile repository, with explicit resource scopes and consent. Introduce stable profile public IDs independently of LINK public IDs, versioned read APIs, visibility policy per field, and migration of existing profiles. Never infer ownership from a public tag or profile ID. Do not expose private profile entities directly to Passport clients.

No standalone Passport app, payment system or speculative hardware network is included.
