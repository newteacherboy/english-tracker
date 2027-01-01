// Staged policy; not wired into the current production purchase or ad flow.
// Store eligibility gates new purchases only, never receipt fulfillment.
const PLATFORMS = ['ios', 'android'];
const AUDIENCES = ['individual', 'teacher'];
const FEATURES = ['gold', 'energy', 'banner'];
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export const GOLD_SKUS = Object.freeze({
  diji_gold_1000: 1000,
  diji_gold_3000: 3000,
  diji_gold_7500: 7500,
});
export function normalizeMonetization(input) {
  const root = record(input) ? input : {};
  return {
    enabled: root.enabled === true,
    platforms: Object.fromEntries(PLATFORMS.map(p => [p,
      Object.fromEntries(AUDIENCES.map(a => [a,
        Object.fromEntries(FEATURES.map(f => [f,
          root.platforms?.[p]?.[a]?.[f] === true
        ]))
      ]))
    ])),
  };
}
export function enabledFor(input, platform, audience, feature) {
  if (!PLATFORMS.includes(platform) || !AUDIENCES.includes(audience) || !FEATURES.includes(feature)) return false;
  const c = normalizeMonetization(input);
  return c.enabled && c.platforms[platform][audience][feature];
}
export function canStartPurchase(config, context) {
  const { platform, audience, feature, authenticated, storeProductAvailable,
    classroom, ageVerifiedAdult, parentAuthorized } = context || {};
  return ['gold', 'energy'].includes(feature) &&
    authenticated === true && classroom === false && storeProductAvailable === true &&
    (ageVerifiedAdult === true || parentAuthorized === true) &&
    enabledFor(config, platform, audience, feature);
}
const BANNER_SURFACES = Object.freeze({
  individual: Object.freeze(['games', 'store']),
  teacher: Object.freeze(['dashboard', 'resources']),
});
export function canShowBanner(config, context) {
  const { platform, audience, surface, authenticated, adFree, ageVerifiedAdult,
    consentAllowsAds, personalized, classroom, playing, overlay, foreground } = context || {};
  // Adult-only by design pending a separate child-audience safety review.
  return authenticated === true && adFree === false && ageVerifiedAdult === true &&
    consentAllowsAds === true && personalized === false && classroom === false &&
    playing === false && overlay === false && foreground === true &&
    (BANNER_SURFACES[audience]?.includes(surface) === true) &&
    enabledFor(config, platform, audience, 'banner');
}
