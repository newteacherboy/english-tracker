import banks from './arcade-words.json' with {type:'json'};

const relicGoals = [1,2,2,2,2,3];

export function arcadeReceipt(entry) {
  const level = entry?.level;
  if (!Number.isInteger(level) || level < 0) return null;
  if (entry.game === 'vinc') {
    const {step, answer} = entry;
    if (!Number.isInteger(step) || step < 0 || step >= 63) return null;
    const words = banks.vinc[level];
    const question = (step + Math.floor(step / 21) * 7) % 21;
    if (!words || words[question][1] !== answer) return null;
    return {key:'arcade:vinc:'+level+':'+step, game:'vinc', xp:5 + ((step + 1) % 21 === 0 ? 30 : 0)};
  }
  if (entry.game === 'balikci') {
    const words = banks.balikci[level], answers = entry.answers;
    if (!words || !Array.isArray(answers) || answers.length !== 8) return null;
    const used = new Set();
    for (const pair of answers) {
      if (!Array.isArray(pair) || pair.length !== 2 || used.has(pair[0]) ||
          !words.some(([en,tr]) => en === pair[0] && tr === pair[1])) return null;
      used.add(pair[0]);
    }
    return {key:'arcade:balikci:'+level, game:'balikci', xp:40 + 3 * relicGoals[level]};
  }
  return null;
}

export async function arcadeRewards(db,json,body,actor,rounds) {
  if (actor.teacher_portal_access_id) return json({ok:false,mesaj:'Öğrenci oturumu gerekli.'},403);
  const entries = body.entries;
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 20) {
    return json({ok:false,mesaj:'Geçerli oyun ödülü gerekli.'},400);
  }
  const now = Date.now();
  const preview = actor.student_id === '5c45d8e8-c8af-4c10-9edf-237d1f9df20a';
  let receipts = entries.map(arcadeReceipt).filter(Boolean);
  if (receipts.some(r => r.game === 'vinc' || now < Date.parse('2026-12-15T16:30:00+03:00'))) {
    const {data:plan,error} = await db.rpc('dm_plan',{actor:actor.student_id,account_role:'student'});
    if (error) return json({ok:false,mesaj:'Üyelik doğrulanamadı.'},503);
    receipts = receipts.filter(r => r.game === 'vinc'
      ? preview || plan === 'premium_pro' && now >= Date.parse('2026-12-08T16:00:00+03:00')
      : preview || plan === 'premium_pro' || now >= Date.parse('2026-12-15T16:30:00+03:00'));
  }
  const roundEntries = entries.flatMap((entry,index)=>entry?.game === 'kafa' ? [{entry,index}] : []);
  const verified = await Promise.all(roundEntries.map(({entry})=>rounds?.validate(entry,actor)));
  const rejectedIndices=roundEntries.flatMap(({index},i)=>verified[i] ? [] : [index]);
  receipts.push(...verified.filter(Boolean));
  const {data,error} = await db.rpc('dm_arcade_xp_claim',{p_actor:actor.student_id,p_receipts:receipts});
  if (error) return json({ok:false,mesaj:'Oyun XP’si kaydedilemedi.'},503);
  return json({ok:true,...data, rejectedIndices});
}
