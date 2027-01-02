import {replay} from './replay.mjs';import {html} from './body.js'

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
 const clock={serverNow:new Date().toISOString(),launchAt:'2027-01-25T14:00:00+03:00'}
 try{
 if(Number(request.headers.get('content-length'))>140000)return reject('size',413)
 const raw=await request.text()
 if(raw.length>140000)return reject('size',413)
 const {op,t,trace,run,stage,ticks,askedAt,requestId}=JSON.parse(raw)
 if(op==='clock')return response({ok:true,...clock})
 if(Date.now()<Date.parse(clock.launchAt))return response({ok:false,code:'early',...clock})
 if(!['open','start','finish'].includes(op))return reject('bad_request',400)
  if(typeof t!=='string'||t.length<20||t.length>400)return reject('account',401)
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))
  const hash=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
  const [actor]=await rest('portal_sessions?token_hash=eq.'+hash+'&select=student_id,role,teacher_portal_access_id,session_scope,expires_at&limit=1')
  if(actor?.role!=='student'||actor.teacher_portal_access_id||actor.session_scope==='smartboard'||
     !uuid.test(actor.student_id)||!(Date.parse(actor.expires_at)>Date.now()))return reject('account',401)
 let proof=null
 if(op==='finish'){
 if(!Number.isInteger(stage)||stage<1||stage>50||!uuid.test(run)||!Number.isInteger(ticks)||ticks<1000||ticks>225000||!Number.isInteger(askedAt)||!Array.isArray(trace)||trace.length>12500||trace.some((v:number)=>!Number.isSafeInteger(v)||v<0||v>=ticks*16))return reject('verification',422)
 proof=replay(stage,trace,ticks,askedAt)
 if(!proof)return reject('verification',422)
 }
 const result=await rest('rpc/dm_kingdom_play',{p_actor:actor.student_id,p_op:op,p_run:op==='finish'?run:uuid.test(String(requestId||''))?requestId:null,p_stage:op==='finish'?stage:null,p_proof:proof})
 if(op==='open'&&result.ok){
 const compressed=Uint8Array.from(atob(html),x=>x.charCodeAt(0))
 result.game=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 }
 return response(result)
 }catch{return reject('unavailable',503)}
})
