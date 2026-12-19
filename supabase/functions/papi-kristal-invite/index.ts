// Diji-Medu signs students in using opaque portal sessions. Never trust a client plan or student id.
const base=Deno.env.get('SUPABASE_URL')||''
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||''
const headers={
 'Access-Control-Allow-Origin':'*',
 'Access-Control-Allow-Headers':'content-type, authorization, apikey, x-client-info',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'
}
function reply(data:unknown,status=200){return new Response(JSON.stringify(data),{headers,status})}
const invalid={ok:false,code:'request'}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
Deno.serve(async (request:Request)=>{
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(request.method!=='POST')return reply(invalid,405)
 if(Number(request.headers.get('content-length'))>2048)return reply(invalid,413)
 try{
  const raw=await request.text()
  if(raw.length>2048)return reply(invalid,413)
  let body
  try{body=JSON.parse(raw)}catch{return reply(invalid,400)}
  const {op,t,lease}=body||{}
  if(!['reserve','shown'].includes(op)||typeof t!=='string'||t.length<20||t.length>400||
     typeof lease!=='string'||!uuid.test(lease))return reply(invalid,400)
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))
  const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
  const r=await fetch(base+'/rest/v1/rpc/dm_kristal_invite',{
   method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({p_op:op,p_token_hash:hash,p_lease:lease}),signal:AbortSignal.timeout(6000)
  })
  if(!r.ok)throw Error('unavailable')
  const decision=await r.json()
  return reply(decision,decision.code==='account'?401:decision.ok?200:409)
 }catch{return reply({ok:false,code:'unavailable'},503)}
})
