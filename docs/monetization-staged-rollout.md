# Diji-Medu: dormant monetization rollout (draft)
Status: policy foundation only. No production switch, store submission, SDK change, wallet migration or ad activation is made by this branch.

## Existing components
- StoreKit bridge and Play Billing integration already recognize the gold SKUs diji_gold_1000, diji_gold_3000, diji_gold_7500. Keep IDs and quantities.
- Billing coin purchase verifies platform receipts and uses an idempotent dm_coin_credit RPC for student accounts. Teacher wallet support and energy products are not implemented.
- Existing AdMob iOS/Android units and admin ad settings can be reused; current placements exclude teachers. Do not change existing rewarded/interstitial availability as an unintended side effect of this project.

## Control contract
New master switch and 12 independent booleans: iOS/Android × individual/teacher × gold/energy/banner. Default off, invalid/missing values off. Require authenticated server role and surface context; don't trust client-supplied role, age or parental authorization. The policy gates new purchase initiation only, not validation/grant of legitimate pending receipts. Separate rollout configuration from current legacy advertising settings. Admin read/write must use verified server admin role, audit before/after, and test fail-closed on network error. Existing active features must be audited before migration.
Banner: adult-only until a separate child-audience/privacy review; nonpersonalized, valid consent, free tier, no active lesson/classroom/smartboard/test/game/dialog, no paid ad-free users. No reserved blank space when disabled; verify native safe areas, bottom navigation, rotations and tablets. No teacher web banner by default.
Teacher wallet design for approval: one account-bound wallet, personal-route and teacher-panel entry points refer to same owner; never charge student wallet from teacher or class action. Confirm underlying identity mapping before implementing.

## Commerce integration sequence
1. Verify existing Apple consumable product IDs/status and Google products; keep existing IDs. Draft direct energy product IDs, quantities and prices only when owner approves. No storefront price guesses; render StoreKit/Play localized prices.
2. Add protected remote settings endpoint + admin panel toggles, explicit opt-in and audit, with native client reading fresh settings on login/resume. Never rely exclusively on client for initiation checks.
3. Add additive purchased-energy ledger with no expiry, independent from free daily reset; spend free balance first; atomic concurrent spend and grants. Account-bound paid gold ledger/refund reconciliation, store receipt verification, platform transaction uniqueness, server idempotency. Never finish/ack a purchase before durable grant; reconcile pending purchases even if disabled. Support refund/revoke, duplicate, malicious replay, interrupted purchase, account change and cross-device access.
4. Add native StoreKit and Play SKUs and teacher storefront entry points. Parent authorization for non-adult purchase flow must be verified server-side; if unavailable, do not allow. No direct card purchase of app digital goods in mobile app.
5. Add teacher banner placement guards, preserve ad-free claims, data safety disclosures, age/consent checks; run test ads only during QA. Avoid personalized targeting and inappropriate placements.
6. Test sandbox/TestFlight, Play license tester, and end-to-end on real iPhone/iPad/Android. Check feature flags independently, unknown age, child, consent decline, premium, background, error, offline/config change, login/out, teacher personal route and class. Verify purchase cancellation/restore/reconciliation and banner disappearance.
7. Submit eligible consumables via App Store Connect and Play Console with the required build/review; first Apple IAP of a new type may be reviewed with a new version. Keep items unavailable for sale until owner authorizes rollout. Verify App Store privacy declarations and Google data safety. No change to live system until explicit approval.

## References
- https://developer.apple.com/app-store/review/guidelines/
- https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/submit-an-in-app-purchase/
- https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/create-consumable-or-non-consumable-in-app-purchases/
- https://support.google.com/googleplay/android-developer/answer/9858738
