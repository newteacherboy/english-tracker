import {matchSteps,replayKafa} from './kafa-pitch.mjs';

export async function submitKafaDuel(db,json,body,actor){
 if(actor?.role!=='student'||!actor.student_id||actor.teacher_portal_access_id){
  return json({ok:false,message:'Kişisel öğrenci oturumu gerekli.'},401);
 }
 const {duel,controls,jokers}=body;
 if(typeof duel!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(duel)||
    typeof controls!=='string'||controls.length!==matchSteps||!/^[A-`]+$/.test(controls)||
    !Array.isArray(jokers)||jokers.length!==2){
  return json({ok:false,message:'Geçersiz maç kaydı.'},400);
 }
 const {data:match,error}=await db.from('dm_live_duels')
  .select('id,host_id,guest_id,status,matched_at,kafa_host_started_at,kafa_guest_started_at')
  .eq('id',duel).eq('mode','kafa').maybeSingle();
 if(error)return json({ok:false,message:'Maç kaydı doğrulanamadı.'},503);
 if(!match||![match.host_id,match.guest_id].includes(actor.student_id)){
  return json({ok:false,message:'Düello bulunamadı.'},404);
 }
 if(match.status==='matched'){
  const started=actor.student_id===match.host_id?match.kafa_host_started_at:match.kafa_guest_started_at;
  if(!started||Date.now()-Date.parse(started)<40000){
   return json({ok:false,message:'Bu tur henüz tamamlanamaz.'},409);
  }
 }
 const scores=match.status==='matched'?replayKafa(1,match.id,{controls,jokers}):[0,0];
 if(!scores)return json({ok:false,message:'Maç kaydı doğrulanamadı.'},400);
 const {data,error:saveError}=await db.rpc('dm_kafa_duel_score',{
  p_actor:actor.student_id,p_duel:match.id,p_goals:scores[0],p_conceded:scores[1]
 });
 return saveError?json({ok:false,message:'Sonuç kaydedilemedi. Tekrar dene.'},503):json(data);
}
