const base=Deno.env.get('SUPABASE_URL')||''
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||''
const headers={
 'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'
}
const reply=(status:number,data:unknown={ok:false})=>new Response(JSON.stringify(data),{status,headers})
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='POST')return reply(405)
 try{
  const raw=await req.text()
  if(raw.length>12000)return reply(413)
  const {t,op,games,id}=JSON.parse(raw)
  if(typeof t!=='string'||t.length<20||t.length>400||!Array.isArray(games))return reply(400)
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))
  const hash=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
  // The RPC verifies the live personal portal session before accessing any account.
  const res=await fetch(base+'/rest/v1/rpc/dm_release_view',{
   method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({p_hash:hash,p_op:op,p_games:games,p_id:id}),signal:AbortSignal.timeout(7500)
  })
  if(!res.ok)return reply(503)
  const data=await res.json()
  return reply(data.ok?200:401,data)
 }catch{return reply(503)}
})
