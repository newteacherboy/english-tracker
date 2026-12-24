import { battle, spawn, advance, deck, shuffle } from './engine.js'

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
  if(Number(request.headers.get('content-length'))>2048)return reject('size',413)
  const raw=await request.text()
  if(raw.length>2048)return reject('size',413)
  let data
  try{data=JSON.parse(raw)}catch{return reject('body',400)}
  const {op,t,run,rev,pick}=data||{}
  if(typeof t!=='string'||t.length<20||t.length>400)return reject('account',401)
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))
  const hash=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
  const [actor]=await rest('portal_sessions?token_hash=eq.'+hash+'&select=student_id,role,teacher_portal_access_id,session_scope,expires_at&limit=1')
  if(actor?.role!=='student'||actor.teacher_portal_access_id||actor.session_scope==='smartboard'||
     !uuid.test(actor.student_id)||!(Date.parse(actor.expires_at)>Date.now()))return reject('account',401)
  if(!['status','start','answer','finish'].includes(op)||
     (op!=='status'&&(typeof run!=='string'||!uuid.test(run)))||
     (op==='answer'&&(!Number.isInteger(rev)||![0,1,2,3].includes(pick))))return reject('request',400)
  const rpc=(p_op:string,fields:Record<string,unknown>={})=>rest('rpc/dm_kusatma_play',
    {p_actor:actor.student_id,p_op,p_run:op==='status'?null:run,...fields})
  let info=await rpc('status')
  if(!info.ok)return response(info)
  if(!info.run&&op==='start'){
    if(info.quota!==null&&info.used>=info.quota)return response({ok:false,message:'Günlük hakkın doldu.'})
    const rows=await rest('word_bank?active=eq.true&class_no=eq.'+info.stage+'&select=english,turkish')
    const cards=deck(rows.map((x:{english:string,turkish:string})=>[x.english,x.turkish]),info.stage>=7)
    info=await rpc('start',{p_rev:info.stage,p_state:{b:battle(info.stage,1),cards:cards.slice(0,140),n:0,score:0,lock:0}})
    if(!info.ok)return response(info)
  }
  if(!info.run)return op==='status'?response(info):reject('expired',409)
  if(op!=='start'&&op!=='status'&&run!==info.run)return reject('changed',409)
  const s=info.state
  let changed=false
  if(!info.result){
    advance(s.b,info.tick)
    if(!s.b.done&&op==='answer'&&rev===info.rev&&s.b.tick>=s.lock){
      const key=s.cards[s.n%s.cards.length].key
      s.last={rev,key,pick}
      if(key===pick)spawn(s.b,0,s.score++%3)
      s.lock=s.b.tick+(key===pick?14:40)
      if(++s.n%s.cards.length===0)s.cards=shuffle(s.cards)
      changed=true
    }
    if(changed||s.b.done){
      const [left,right]=s.b.hp
      const result=s.b.done?(left===right?'draw':left>right?'win':'loss'):null
      info=await rpc('save',{p_run:info.run,p_rev:info.rev,p_state:s,p_result:result})
    }
  }
  const {state,...safe}=info
  const {word,options}=state.cards[state.n%state.cards.length]
  return response({...safe,b:state.b,score:state.score,total:state.n,lock:state.lock,
    last:state.last,question:info.result?null:{word,options}})
 }catch{return reject('unavailable',503)}
})
