// First-party public website counters. No IP, user agent, referrer, account or URL query is stored.
// The report is authorized using the existing server-side DijiMedu administrator session check.
const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const origins=new Set(["https://dijimedu.com","https://www.dijimedu.com","https://app.dijimedu.com"]);
function response(origin:string,body:unknown,status=200){
 return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type","Cache-Control":"no-store","Vary":"Origin"}});
}
async function rpc(name:string,body:unknown){
 const r=await fetch(base+"/rest/v1/rpc/"+name,{method:"POST",headers:{"Content-Type":"application/json",apikey:service,Authorization:"Bearer "+service},body:JSON.stringify(body)});
 if(!r.ok)throw Error("metric rpc failed");
 const t=await r.text();return t?JSON.parse(t):null;
}
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 if(!origins.has(origin))return response("",{ok:false},403);
 if(req.method==="OPTIONS")return response(origin,{ok:true});
 if(req.method!=="POST")return response(origin,{ok:false},405);
 try{
  if(Number(req.headers.get("content-length")||0)>2048)return response(origin,{ok:false},413);
  const raw=await req.text();if(raw.length>2048)return response(origin,{ok:false},413);
  const b=JSON.parse(raw);
  if(b.op==="report"){
   if(origin!=="https://app.dijimedu.com"||typeof b.t!=="string"||!b.t||b.t.length>1024)return response(origin,{ok:false},403);
   const gate=await rpc("dm_admin_online",{p_token:b.t,p_op:"list",p_roll:null});
   if(!gate?.ok)return response(origin,{ok:false,message:"Yalnız yönetici hesabına açık."},403);
   return response(origin,await rpc("dm_site_metric_report",{}));
  }
  if(b.op!=="record"||!["view","heartbeat","download"].includes(b.kind)||typeof b.visit!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(b.visit)||typeof b.path!=="string"||b.path.length>210||!/^\/[a-z0-9/_-]*$/.test(b.path))return response(origin,{ok:false},400);
  // Public landing only; never instrument the signed-in application or private routes.
  if(origin==="https://app.dijimedu.com"&&b.path!=="/")return response(origin,{ok:false},400);
  const path=b.path.endsWith("/")?b.path:b.path+"/";
  const scope=origin==="https://app.dijimedu.com"?"landing":path.startsWith("/blog/")?"blog":"site";
  if(scope==="site"&&!/^\/(?:etkinlikler|rehber|yillik-planlar|konu-calismalari|meb-ingilizce|yardim|hakkimizda|iletisim|gizlilik|cerez-politikasi|yayin-ilkeleri|en)(?:\/|$)/.test(path))return response(origin,{ok:false},400);
  await rpc("dm_site_metric_record",{p_visit:b.visit,p_page:scope+":"+path,p_kind:b.kind});
  return response(origin,{ok:true});
 }catch{return response(origin,{ok:false,message:"İşlem tamamlanamadı."},500);}
});