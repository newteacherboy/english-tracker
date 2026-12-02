// Papi Surf: custom portal-session auth; all grading and XP credit are performed transactionally by Postgres.
const URL=Deno.env.get('SUPABASE_URL')||'',KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type, authorization, apikey, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Max-Age':'86400','Content-Type':'application/json','Cache-Control':'no-store'};
const out=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
const hash=async(s:string)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function db(path:string,body?:unknown){const r=await fetch(URL+'/rest/v1/'+path,{method:body===undefined?'GET':'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});const data=await r.json();if(!r.ok){
 if(data?.code==='P0001'&&String(data.message||'').startsWith('Takım oyunu doğrulanamadı.'))return {ok:false,message:data.message};
 throw Error('Database request failed');
}return data}
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return out({ok:false,message:'POST gerekli.'},405);
 try {
  const raw=await req.text();if(raw.length>2048)return out({ok:false,message:'Geçersiz istek.'},400);
  let b;try{b=JSON.parse(raw)}catch{return out({ok:false,message:'Geçersiz istek.'},400)}
  if(!URL||!KEY)return out({ok:false,message:'Servis hazırlanıyor.'},503);
  if(!b||typeof b.t!=='string'||b.t.length<20||b.t.length>400)return out({ok:false,message:'Öğrenci hesabına giriş yap.'},401);
  const statusRequest=b.op==='status'||b.op==='sapan-status';
  if(!['status','start','answer','finish','sapan-status','sapan-start','sapan-play','sapan-answer'].includes(b.op)||!statusRequest&&!uuid.test(String(b.runId||''))||['answer','sapan-answer'].includes(b.op)&&(!uuid.test(String(b.questionId||''))||!Number.isInteger(b.pick)||b.pick<0||b.pick>2))return out({ok:false,message:'Geçersiz işlem.'},400);
  const s=(await db('portal_sessions?token_hash=eq.'+await hash(b.t)+'&select=student_id,role,expires_at,teacher_portal_access_id&limit=1'))?.[0];
  if(!s||s.role!=='student'||s.teacher_portal_access_id||!uuid.test(s.student_id)||Date.parse(s.expires_at)<=Date.now())return out({ok:false,message:'Kişisel öğrenci hesabına giriş yap.'},401);
  const arcadeStart=b.op==='start'||b.op==='sapan-play';
  const arcadeAnswer=b.op==='answer'||b.op==='sapan-answer';
  if(arcadeStart&&b.teamTicket!=null&&!uuid.test(String(b.teamTicket)))return out({ok:false,message:'Takımım ekranından yeniden başlat.'},400);
  if(arcadeAnswer||(arcadeStart&&b.teamTicket)){
    return out(await db('rpc/dm_team_arcade_play',{
      p_actor:s.student_id,p_game:b.op.startsWith('sapan-')?'sapan-firtinasi':'dalga-sorfu',p_run:b.runId,
      p_question:arcadeAnswer?b.questionId:null,p_pick:arcadeAnswer?b.pick:null,p_ticket:arcadeStart?b.teamTicket:null
    }));
  }
  if(b.op==='sapan-status'||b.op==='sapan-start')return out(await db('rpc/dm_sapan_access',{p_actor:s.student_id,p_run:statusRequest?null:b.runId}));
  if(b.op==='sapan-play'||b.op==='sapan-answer')return out(await db('rpc/dm_sapan_solo_play',{
    p_actor:s.student_id,p_run:b.runId,p_question:b.op==='sapan-answer'?b.questionId:null,p_pick:b.op==='sapan-answer'?b.pick:null
  }));
  return out(await db('rpc/dm_surf_play',{p_actor:s.student_id,p_op:b.op,p_run:b.op==='status'?null:b.runId,p_question:b.op==='answer'?b.questionId:null,p_pick:b.op==='answer'?b.pick:null}));
 }catch(e){console.error('Papi Surf request failed',e instanceof Error?e.message:'unknown');return out({ok:false,message:'Bağlantı sorunu. Tekrar dene.'},503)}
});