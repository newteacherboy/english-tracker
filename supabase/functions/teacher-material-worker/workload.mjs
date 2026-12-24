/* Strict workload identity for the single trusted material workflow. */
export const issuer='https://token.actions.githubusercontent.com';
export const audience='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/teacher-material-worker';
const expected={
 repository:'newteacherboy/english-tracker',repository_id:'1269359806',repository_owner_id:'252589033',
 ref:'refs/heads/main',workflow_ref:'newteacherboy/english-tracker/.github/workflows/teacher-material-worker.yml@refs/heads/main',
 sub:'repo:newteacherboy/english-tracker:ref:refs/heads/main'
};
export function allowedClaims(p,now=Math.floor(Date.now()/1000)){
 return p?.iss===issuer&&p.aud===audience&&Object.entries(expected).every(([k,v])=>String(p[k])===v)
  &&['schedule','workflow_dispatch','push'].includes(p.event_name)
  &&Number.isFinite(p.exp)&&Number.isFinite(p.iat)&&p.exp>now&&p.exp-now<=660&&p.iat<=now+30&&p.iat>=now-660
  &&(p.nbf===undefined||(Number.isFinite(p.nbf)&&p.nbf<=now+30));
}
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const parse=s=>JSON.parse(new TextDecoder().decode(bytes(s)));
export async function verifyWorkload(token,getKeys,now=Math.floor(Date.now()/1000)){
 if(typeof token!=='string'||token.length>16000)return false;
 try{
  const parts=token.split('.');if(parts.length!==3)return false;
  const head=parse(parts[0]),claims=parse(parts[1]);
  if(head.alg!=='RS256'||typeof head.kid!=='string'||!allowedClaims(claims,now))return false;
  const keys=await getKeys();
  const jwk=keys.find(k=>k.kid===head.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));
  if(!jwk)return false;
  const pub=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,bytes(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
 }catch{return false}
}
