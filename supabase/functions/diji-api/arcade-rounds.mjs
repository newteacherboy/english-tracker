import {marketPowers,replayKafa} from './kafa-pitch.mjs';
import {replayKafa as replayLegacyKafa} from './kafa-pitch-v1.mjs';

const launch = Date.parse('2026-12-08T15:30:00+03:00');
const previewAccount = '5c45d8e8-c8af-4c10-9edf-237d1f9df20a';
const ticketLifetime = 7 * 86400000;
const purchaseWindow = 10 * 60000;
const requestIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const validPower = power=>typeof power==='string'&&Object.hasOwn(marketPowers,power);
const gold = value=>Math.max(0,Math.floor(Number(value?.altin)||0));

export function buyKafaPower(wallet,receipt) {
  const cutoff=receipt.issued-purchaseWindow;
  const purchases=(Array.isArray(wallet.kafaPurchases)?wallet.kafaPurchases:[]).filter(p=>p.issued>=cutoff);
  const previous=purchases.find(p=>p.id===receipt.id);
  if(previous){
    if(previous.power!==receipt.power||previous.level!==receipt.level)return {hata:'Bu satın alma farklı bir maç için kullanıldı.'};
    return {receipt:previous};
  }
  const price=marketPowers[receipt.power][1];
  if(gold(wallet)<price)return {hata:'Bu güç için yeterli altının yok.'};
  wallet.altin=gold(wallet)-price;
  wallet.kafaPurchases=[...purchases.slice(-127),receipt];
  return {receipt};
}

const encoder = new TextEncoder();

function validLevel(level) {
  return Number.isInteger(level) && level >= 1 && level <= 5;
}

export function arcadeRounds(secret,{updateEconomy,readWallet}={}) {
  let signingKey;
  function key() {
    signingKey ??= crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
    return signingKey;
  }
  async function market(json,actor) {
    if (actor.teacher_portal_access_id) return json({ok:false,mesaj:'Kişisel hesabına giriş yap.'},403);
    if (!readWallet) return json({ok:false,mesaj:'Market şu anda açılamıyor.'},503);
    const wallet=await readWallet(actor.student_id);
    return json({ok:true,gold:gold(wallet)});
  }
  async function start(db,json,body,actor) {
    if (actor.teacher_portal_access_id) return json({ok:false,mesaj:'Öğrenci oturumu gerekli.'},403);
    const {game,level} = body;
    const version=body.physicsVersion===2?2:1;
    const power=body.power??null;
    const now=Date.now();
    if(power!==null&&(version!==2||!validPower(power)||!requestIdPattern.test(body.purchaseId||'')||
      !Number.isSafeInteger(body.purchaseAt)||Math.abs(now-body.purchaseAt)>purchaseWindow)){
      return json({ok:false,mesaj:'Geçerli bir market seçimi gerekli.'},400);
    }
    if (game !== 'kafa' || !validLevel(level)) return json({ok:false,mesaj:'Geçerli oyun bölümü gerekli.'},400);
    if (actor.student_id !== previewAccount) {
      const {data,error} = await db.rpc('dm_plan',{actor:actor.student_id,account_role:'student'});
      if (error) return json({ok:false,mesaj:'Üyelik doğrulanamadı.'},503);
      if (data !== 'premium_pro' || now < launch) return json({ok:false,mesaj:'Bu oyun şu anda Premium Pro üyelerine özel.'},403);
    }
    let run=crypto.randomUUID(),issued=now,wallet=null;
    if(power!==null){
      if(!updateEconomy)return json({ok:false,mesaj:'Market şu anda açılamıyor.'},503);
      const purchase=await updateEconomy(actor.student_id,value=>buyKafaPower(value,{
        id:body.purchaseId,power,level,run,issued
      }));
      if(!purchase.ok)return json({ok:false,mesaj:purchase.hata||'Market işlemi tamamlanamadı.'},400);
      ({run,issued}=purchase.receipt);
      wallet=purchase.y;
    }
    const payload = btoa(JSON.stringify([version,actor.student_id,game,level,run,issued,power]));
    const signature = await crypto.subtle.sign('HMAC',await key(),encoder.encode(payload));
    return json({ok:true,run,physicsVersion:version,power,...(wallet?{gold:gold(wallet),yo:wallet}:{}),ticket:payload+'.'+btoa(String.fromCharCode(...new Uint8Array(signature)))});
  }
  async function validate(entry,actor) {
    if (entry?.game !== 'kafa' || typeof entry.ticket !== 'string' || entry.ticket.length > 512) return null;
    try {
      const [payload,sig,extra] = entry.ticket.split('.');
      if (!payload || !sig || extra !== undefined || !await crypto.subtle.verify(
        'HMAC',await key(),Uint8Array.from(atob(sig),c=>c.charCodeAt(0)),encoder.encode(payload)
      )) return null;
      const [version,owner,game,level,run,issued,power=null] = JSON.parse(atob(payload));
      const elapsed = Date.now()-issued;
      if (![1,2].includes(version) || (power!==null&&!validPower(power)) || owner !== actor.student_id || game !== 'kafa' || !validLevel(level) || elapsed < 42000 || elapsed > ticketLifetime) return null;
      const scores = version===1?replayLegacyKafa(level,run,entry):replayKafa(level,run,entry,power);
      if (!scores || scores[0] <= scores[1]) return null;
      return {key:'arcade:kafa:'+run,game,xp:150};
    } catch { return null; }
  }
  return {start,validate,market};
}
