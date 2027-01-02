# DijiMedu 2027 energy release candidate (not production-ready)
 
- Existing Papi icon from PR #859 is included by branch ancestry. Native packages have not been built.
- Existing AdMob reward policy (7 energy, server-side validation) and inactive banner flag remain unchanged.
- Verified gold products remain 1,000/3,000/7,500. A consumed Google receipt can be retried only when already recorded for the exact owner and SKU.
- Energy product candidate IDs: diji_energy_20, diji_energy_60, diji_energy_150. Confirm exact IDs in each store before sandbox tests. Prices are read from the native store, not hardcoded.
- Paid credits have their own non-expiring server wallet; ordinary energy is consumed before purchased energy. Premium Pro's existing unlimited-energy entitlement is preserved. The native bridge only exposes the energy catalogue to an eligible sandbox account when the server explicitly enables DM_PAID_ENERGY_SANDBOX. Do not enable this setting until the migration is applied and test IDs are confirmed. Production energy sales stay closed.
- Cost policy: live duel 8; Papi duel 5; ordinary free game 5; formerly quota-limited game 15; learning path question 1. Premium-only games retain entitlement checks. The existing gold-to-energy prices 350/600/850 for 5/10/15 stay unchanged.
 
## Required before production
1. Confirm plan capacities (suggestion Free 50, Pro 75, Premium Pro 100 with existing unlimited benefit); audit SQL constraints, native and web displays and daily replenish policy. No plan cap was changed by the foundation.
2. Wire the verified live duel, Papi duel, game and competition/session start handlers and parkur per-question ledger to dm_energy_v2_spend (or equivalent atomic transaction). Do not debit twice or use client-asserted game entitlement. Remove the old personal quotas only for activities confirmed to be energy-funded. Team access follows original eligibility. Teacher tools are unaffected.
3. Set and verify live duel winner rewards 300 XP + 50 gold, Papi duel win 200 XP (server verified). Verify existing daily gift, lesson/combo rewards, ad rewards and gold exchange. Regular and purchased balances must be visible, and refunds/reversals reconciled.
4. Run staging database migration + transactional SQL tests for credit idempotency, cross-account replay, rollbacks, daily refresh, concurrent starts, insufficient energy and wallet persistence. Restore/refund handling and purchased balance UI still required. Keep production sales disabled.
5. Build exact native candidates iOS 1.1.4 and Android 1.3.1 (version code higher than the latest Play upload; do not run release workflow defaults). On actual phones/tablets, validate app icon, AdMob test ads, consent, no teachers/children targeted improperly, Gold and Energy sandbox purchases, pending/cancel/restore, duplicate callbacks, and paid wallet balance across app restart and plan change. Verify all store regulatory declarations; only then upload for review.
6. Resolve pre-existing media provenance and verified-games CI failures; review tablet screenshots against actual rendered device UI. Do not submit an incomplete or falsely advertised build.
