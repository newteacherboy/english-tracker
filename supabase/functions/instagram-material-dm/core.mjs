const encoder=new TextEncoder();
export const validId = v => typeof v==='string' && /^[0-9]{1,30}$/.test(v);
export const normalizeKeyword = v=>typeof v==='string'?v.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i').trim().replace(/^[!.,?\s]+|[!.,?\s]+$/g,'').replace(/\s+/g,' '):'';
export const validKeyword = v=>/^[a-z0-9 ]{1,60}$/.test(v);
export const validUrl = v=>typeof v==='string'&&v.length<=300&&/^https:\/\/dijimedu\.com\/[a-zA-Z0-9/_-]+\/?$/.test(v);
async function key(secret){return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
export async function digest(secret,text){return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',await key(secret),encoder.encode(text))),n=>n.toString(16).padStart(2,'0')).join('');}
export async function verifySignature(secret,raw,signature){
 if(!secret||typeof signature!=='string'||!/^sha256=[a-f0-9]{64}$/i.test(signature))return false;
 const bytes=Uint8Array.from(signature.slice(7).match(/../g),v=>parseInt(v,16));
 return crypto.subtle.verify('HMAC',await key(secret),bytes,raw);
}
export function comments(body,account,now=Date.now()){
 const out=[];if(body?.object!=='instagram'||!Array.isArray(body.entry))return out;
 for(const entry of body.entry){
  if(entry.id!==account||!Number.isFinite(entry.time)||entry.time*1000>now+300000||entry.time*1000<now-7*86400000||!Array.isArray(entry.changes))continue;
  for(const change of entry.changes){
   const v=change.value;
   if(change.field!=='comments'||!validId(v?.id)||!validId(v?.media?.id)||!validId(v?.from?.id)||v.from.id===account||v.parent_id||v.media?.media_product_type==='LIVE')continue;
   const keyword=normalizeKeyword(v.text);if(!validKeyword(keyword))continue;
   out.push({comment:v.id,media:v.media.id,sender:v.from.id,keyword});
  }
 }
 return out.slice(0,100);
}
export function messageFor(route){if(!route||!validUrl(route.url)||typeof route.message!=='string'||route.message.length>600)return null;return route.message.trim()+'\n\n'+route.url;}
