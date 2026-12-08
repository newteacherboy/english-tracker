import {replayKafa} from './kafa-pitch.mjs';

const launch = Date.parse('2026-12-08T15:30:00+03:00');
const previewAccount = '5c45d8e8-c8af-4c10-9edf-237d1f9df20a';
const ticketLifetime = 7 * 86400000;
const encoder = new TextEncoder();

function validLevel(level) {
  return Number.isInteger(level) && level >= 1 && level <= 5;
}

export function arcadeRounds(secret) {
  let signingKey;
  function key() {
    signingKey ??= crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
    return signingKey;
  }
  async function start(db,json,body,actor) {
    if (actor.teacher_portal_access_id) return json({ok:false,mesaj:'Öğrenci oturumu gerekli.'},403);
    const {game,level} = body;
    if (game !== 'kafa' || !validLevel(level)) return json({ok:false,mesaj:'Geçerli oyun bölümü gerekli.'},400);
    const now = Date.now();
    if (actor.student_id !== previewAccount) {
      const {data,error} = await db.rpc('dm_plan',{actor:actor.student_id,account_role:'student'});
      if (error) return json({ok:false,mesaj:'Üyelik doğrulanamadı.'},503);
      if (data !== 'premium_pro' || now < launch) return json({ok:false,mesaj:'Bu oyun şu anda Premium Pro üyelerine özel.'},403);
    }
    const run = crypto.randomUUID();
    const payload = btoa(JSON.stringify([1,actor.student_id,game,level,run,now]));
    const signature = await crypto.subtle.sign('HMAC',await key(),encoder.encode(payload));
    return json({ok:true,run,ticket:payload+'.'+btoa(String.fromCharCode(...new Uint8Array(signature)))});
  }
  async function validate(entry,actor) {
    if (entry?.game !== 'kafa' || typeof entry.ticket !== 'string' || entry.ticket.length > 512) return null;
    try {
      const [payload,sig,extra] = entry.ticket.split('.');
      if (!payload || !sig || extra !== undefined || !await crypto.subtle.verify(
        'HMAC',await key(),Uint8Array.from(atob(sig),c=>c.charCodeAt(0)),encoder.encode(payload)
      )) return null;
      const [version,owner,game,level,run,issued] = JSON.parse(atob(payload));
      const elapsed = Date.now()-issued;
      if (version !== 1 || owner !== actor.student_id || game !== 'kafa' || !validLevel(level) || elapsed < 42000 || elapsed > ticketLifetime) return null;
      const scores = replayKafa(level,run,entry);
      if (!scores || scores[0] <= scores[1]) return null;
      return {key:'arcade:kafa:'+run,game,xp:150};
    } catch { return null; }
  }
  return {start,validate};
}
