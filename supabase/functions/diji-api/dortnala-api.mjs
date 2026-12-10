import bank from './dortnala-words.json' with {type:'json'};

const actions = new Set(['status','start','answer','sync','pause','resume','quit']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function dortnala(db,json,body,actor) {
  if (actor.teacher_portal_access_id) return json({ok:false,mesaj:'Kişisel öğrenci hesabı gerekli.'},403);
  const {action,run,step,choice} = body;
  if (!actions.has(action) || action!=='status' && (typeof run!=='string' || !uuid.test(run))) {
    return json({ok:false,mesaj:'Geçerli bir yarış işlemi gerekli.'},400);
  }
  if (action==='answer' && (!Number.isInteger(step) || step<0 || step>12 || !Number.isInteger(choice) || choice<0 || choice>3)) {
    return json({ok:false,mesaj:'Geçerli bir cevap seç.'},400);
  }
  const {data,error} = await db.rpc('dm_dortnala',{
    p_actor:actor.student_id, p_action:action, p_run:action==='status' ? null : run,
    p_step:action==='answer' ? step : null, p_choice:action==='answer' ? choice : null,
    p_bank:action==='start' ? bank : null
  });
  if (error) {
    console.error('dm_dortnala',action,error.code);
    return json({ok:false,mesaj:'Yarışa bağlanılamadı. Tekrar dene.'},503);
  }
  const {status=200,...result} = data;
  return json(result,status);
}
