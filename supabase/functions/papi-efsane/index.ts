import { verifyRun } from './engine.js'
import { verifyV3 } from './balance.js'

const base=Deno.env.get('SUPABASE_URL')||''
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||''
const headers={
 'Access-Control-Allow-Origin':'*',
 'Access-Control-Allow-Headers':'content-type, authorization, apikey, x-client-info',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'
}
const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{headers,status})
const reject=(code:string,status:number)=>response({ok:false,code},status)
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
async function rest(path:string,body?:unknown){
 const r=await fetch(base+'/rest/v1/'+path,{
  method:body===undefined?'GET':'POST',
  headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
  body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000)
 })
 if(!r.ok)throw Error('Data service returned '+r.status)
 return r.json()
}
Deno.serve(async(request:Request)=>{
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(request.method!=='POST')return reject('method',405)
 try{
  if(Number(request.headers.get('content-length'))>84000)return reject('size',413)
  const raw=await request.text()
  if(raw.length>84000)return reject('size',413)
  let data
  try{data=JSON.parse(raw)}catch{return reject('body',400)}
  const {op,t,run,stage,seed,controls,version,deck}=data||{}
  if(op==='clock')return response(await rest('rpc/dm_efsane_play',{p_actor:null,p_op:'clock',p_run:null,p_stage:null,p_proof:null}))
  if(!['status','start','finish','buy'].includes(op)||(['start','finish'].includes(op)&&
     (typeof run!=='string'||!uuid.test(run)||!Number.isInteger(stage)||stage<1||stage>5)))return reject('bad_request',400)
  if((op==='buy'||version===3)&&(!Number.isInteger(deck)||deck<0||deck>19))return reject('bad_deck',400)
  if(typeof t!=='string'||t.length<20||t.length>400)return reject('account',401)
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))
  const hash=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
  const [actor]=await rest('portal_sessions?token_hash=eq.'+hash+'&select=student_id,role,teacher_portal_access_id,session_scope,expires_at&limit=1')
  if(actor?.role!=='student'||actor.teacher_portal_access_id||actor.session_scope==='smartboard'||
     !uuid.test(actor.student_id)||!(Date.parse(actor.expires_at)>Date.now()))return reject('account',401)
  const proof=op==='finish'?(version===3?verifyV3(stage,seed,controls,deck):verifyRun(stage,seed,controls)):['start','buy'].includes(op)?{version:version===3?3:1,deck:deck??0}:null
  if(op==='finish'&&!proof)return reject('verification',422)
  const result=await rest('rpc/dm_efsane_play',{
   p_actor:actor.student_id,p_op:op,p_run:['status','buy'].includes(op)?null:run,p_stage:['status','buy'].includes(op)?(Number.isInteger(stage)&&stage>=1&&stage<=5?stage:null):stage,p_proof:proof
  })
  return response(result)
 }catch{
  return reject('unavailable',503)
 }
})
