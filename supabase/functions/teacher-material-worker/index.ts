import {createClient} from 'npm:@supabase/supabase-js@2.118.0';
import {verifyWorkload} from './workload.mjs';
const key=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const db=createClient(Deno.env.get('SUPABASE_URL')!,key!,{auth:{persistSession:false,autoRefreshToken:false}});
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let cached:any[]|null=null,loaded=0;
async function keys(){
 if(cached&&Date.now()-loaded<60000)return cached;
 const r=await fetch('https://token.actions.githubusercontent.com/.well-known/jwks',{signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('keys');
 const body=await r.json();if(!Array.isArray(body.keys))throw Error('keys');
 cached=body.keys;loaded=Date.now();return cached!;
}
Deno.serve(async req=>{
 if(req.method!=='POST')return reply({ok:false},405);
 const bearer=req.headers.get('authorization')||'';
 if(!bearer.startsWith('Bearer ')||!await verifyWorkload(bearer.slice(7),keys))return reply({ok:false},401);
 try{
  const body=await req.text();if(body.length>17000000)return reply({ok:false},413);
  const p=JSON.parse(body);
  if(p.operation==='claim'){
   const {data,error}=await db.rpc('dm_material_claim');if(error)throw Error('claim');
   return reply(data);
  }
  if(p.operation==='finish'){
   if(!uuid.test(String(p.job_id))||!uuid.test(String(p.lease_id)))return reply({ok:false},400);
   const failure=p.failure===undefined?null:'PDF üretilemedi. Kaynakları ve şablonu kontrol edin.';
   const output=failure?null:p.output;
   if(!failure&&(!Array.isArray(output)||output.length<1||output.length>2))return reply({ok:false},400);
   const {data,error}=await db.rpc('dm_material_finish',{job_id:p.job_id,lease_id:p.lease_id,output,failure});if(error)throw Error('finish');
   return reply(data);
  }
  return reply({ok:false},400);
 }catch{return reply({ok:false},503)}
});
