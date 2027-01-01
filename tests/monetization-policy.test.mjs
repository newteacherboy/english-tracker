import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMonetization, enabledFor, canStartPurchase, canShowBanner, GOLD_SKUS } from '../supabase/functions/billing/monetization-policy.mjs';
const all = { enabled: true, platforms: Object.fromEntries(['ios','android'].map(p => [p,
  Object.fromEntries(['individual','teacher'].map(a => [a,{gold:true,energy:true,banner:true}]))])) };
const sale = { platform:'ios', audience:'individual', feature:'gold', authenticated:true, classroom:false, storeProductAvailable:true, ageVerifiedAdult:true };
const banner = { platform:'ios', audience:'teacher', surface:'dashboard', authenticated:true, adFree:false, ageVerifiedAdult:true, consentAllowsAds:true, personalized:false, classroom:false, playing:false, overlay:false, foreground:true };
test('all 12 switches default off, malformed values stay off', () => {
  const c = normalizeMonetization({});
  assert.equal(c.enabled,false);
  for (const p of Object.values(c.platforms)) for (const a of Object.values(p)) for (const f of Object.values(a)) assert.equal(f,false);
  assert.equal(enabledFor({enabled:'true',platforms:all.platforms},'ios','teacher','gold'),false);
  assert.equal(enabledFor({enabled:true,platforms:{ios:{teacher:{gold:'true'}}}},'ios','teacher','gold'),false);
});
test('platform, audience and feature are independent; master switch wins', () => {
  const c = {enabled:true,platforms:{ios:{teacher:{energy:true}}}};
  assert.equal(enabledFor(c,'ios','teacher','energy'),true);
  for (const [p,a,f] of [['android','teacher','energy'],['ios','individual','energy'],['ios','teacher','gold'],['ios','teacher','banner'],['web','teacher','energy']]) assert.equal(enabledFor(c,p,a,f),false);
  assert.equal(enabledFor({...all,enabled:false},'ios','teacher','energy'),false);
});
test('purchase gate requires available native product, login and authorized adult', () => {
  assert.equal(canStartPurchase(all,sale),true);
  assert.equal(canStartPurchase(all,{...sale,ageVerifiedAdult:false,parentAuthorized:true}),true);
  for (const v of [{authenticated:false},{classroom:true},{classroom:undefined},{storeProductAvailable:false},{ageVerifiedAdult:false},{feature:'banner'},{platform:'web'}]) assert.equal(canStartPurchase(all,{...sale,...v}),false);
});
test('banner default off, protected contexts blocked and teacher allowed only on safe surfaces', () => {
  assert.equal(canShowBanner({},banner),false);
  assert.equal(canShowBanner(all,banner),true);
  for (const v of [{adFree:true},{adFree:undefined},{ageVerifiedAdult:false},{ageVerifiedAdult:undefined},{consentAllowsAds:false},{personalized:true},{classroom:true},{playing:true},{overlay:true},{foreground:false},{surface:'lesson'},{surface:'smartboard'},{surface:'exam'},{authenticated:false}]) assert.equal(canShowBanner(all,{...banner,...v}),false);
  assert.equal(canShowBanner(all,{...banner,audience:'individual',surface:'games'}),true);
  assert.equal(canShowBanner(all,{...banner,audience:'individual',surface:'dashboard'}),false);
});
test('established gold SKUs and grants remain unchanged', () => {
  assert.deepEqual(GOLD_SKUS,{diji_gold_1000:1000,diji_gold_3000:3000,diji_gold_7500:7500});
});
