// Store catalogue: amounts are authoritative here, never supplied by a client.
// Energy sales remain disabled until all gameplay spend paths share the paid wallet.
export const GOLD_PACKS = Object.freeze({diji_gold_1000:1000,diji_gold_3000:3000,diji_gold_7500:7500});
export const ENERGY_PACKS = Object.freeze({diji_energy_20:20,diji_energy_60:60,diji_energy_150:150});
export function consumable(sku) {
  if (Object.hasOwn(GOLD_PACKS,sku)) return {kind:'gold',amount:GOLD_PACKS[sku]};
  if (Object.hasOwn(ENERGY_PACKS,sku)) return {kind:'energy',amount:ENERGY_PACKS[sku]};
  return null;
}
export function canVerifyConsumable(sku, {sandboxOnly=false,energySandboxEnabled=false}={}) {
  const p=consumable(sku);
  return !!p&&(p.kind==='gold'||(sandboxOnly===true&&energySandboxEnabled===true));
}
// A consumed Play receipt may be retried only when the matching server receipt exists.
export function replayMatches(row,{actor,sku}) {
  return !!row&&row.owner_id===actor&&row.sku===sku;
}
