import { createClient } from "npm:@supabase/supabase-js@2";
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply({ok:false},405);
 const url=Deno.env.get("SUPABASE_URL"),secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!secret)return reply({ok:false},503);
 const db=createClient(url,secret,{auth:{persistSession:false}});
 const key=req.headers.get("x-papi-worker")||"";
 if(key.length!==64)return reply({ok:false},403);
 const auth=await db.rpc("dm_papi_worker_authorized",{provided:key});
 if(auth.error||auth.data!==true)return reply({ok:false},403);
 const brevo=Deno.env.get("BREVO_API_KEY")?.trim(),resend=Deno.env.get("RESEND_API_KEY")?.trim(),sender=Deno.env.get("EPOSTA_GONDEREN")?.trim(),name=Deno.env.get("EPOSTA_GONDEREN_AD")||"Diji-Medu İngilizce";
 if(!sender||(!brevo&&!resend))return reply({ok:false,reason:"provider configuration"},503);
 const {data:rows,error}=await db.from("mail_queue").select("id,student_id,to_email,subject,html,text_body,created_at,send_after,error,attempts").eq("kind","ogretmen_kayit").eq("subject","Diji-Medu · Öğretmen paneli giriş kodun").is("sent_at",null).lt("attempts",5).lte("send_after",new Date().toISOString()).order("priority",{ascending:false}).order("id").limit(10);
 if(error)return reply({ok:false,reason:"queue"},503);
 const results=[];
 for(const m of rows||[]){
  const {data:s,error:studentError}=await db.from("students").select("id,email,status,frozen_at").eq("id",m.student_id).maybeSingle();
  const {data:g,error:grantError}=await db.from("teacher_portal_access").select("state,branch_status,branch_review_required,code_sent_at").eq("student_id",m.student_id).maybeSingle();
  if(studentError||grantError)return reply({ok:false,reason:"account check"},503);
  if(!s||s.frozen_at||s.status!=="approved"||s.email?.trim().toLowerCase()!==m.to_email?.toLowerCase()||!g||!["pending","approved"].includes(g.state)||g.branch_status!=="english"||g.branch_review_required||!g.code_sent_at||Math.abs(Date.parse(g.code_sent_at)-Date.parse(m.created_at))>2000){
   await db.from("mail_queue").update({attempts:5,error:"Öğretmen giriş kodu artık geçerli değil."}).eq("id",m.id).is("sent_at",null).eq("send_after",m.send_after);continue;
  }
  const {data:claimed}=await db.from("mail_queue").update({send_after:new Date(Date.now()+300000).toISOString(),error:"Öğretmen kodu gönderiliyor."}).eq("id",m.id).eq("send_after",m.send_after).is("sent_at",null).select("id").maybeSingle();
  if(!claimed)continue;
  const slot=await db.rpc("dm_mail_slot_for_message",{mail_id:m.id});
  if(slot.error||!slot.data){
   await db.from("mail_queue").update({error:"Günlük e-posta kotası: gönderim ertelendi.",send_after:new Date(Date.now()+300000).toISOString()}).eq("id",m.id).is("sent_at",null);results.push({id:m.id,state:"no slot"});break;
  }
  try{
   const api=brevo?await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":brevo,"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({sender:{email:sender,name},to:[{email:m.to_email}],subject:m.subject,htmlContent:m.html,textContent:m.text_body||undefined}),signal:AbortSignal.timeout(10000)}):await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+resend,"Content-Type":"application/json"},body:JSON.stringify({from:name+" <"+sender+">",to:[{email:m.to_email}].map(x=>x.email),subject:m.subject,html:m.html,text:m.text_body||undefined}),signal:AbortSignal.timeout(10000)});
   if(api.ok){
    const mark=await db.from("mail_queue").update({sent_at:new Date().toISOString(),error:null}).eq("id",m.id).is("sent_at",null);
    results.push({id:m.id,state:mark.error?"accepted but database update failed":"accepted",status:api.status});
    if(mark.error)break;
   }else{
    const problem=(await api.text()).slice(0,250);
    const quota=api.status===429||/quota|credit|limit/i.test(problem);
    await db.from("mail_queue").update({error:"Öğretmen kodu sağlayıcı HTTP "+api.status,attempts:quota?m.attempts:m.attempts+1,send_after:new Date(Date.now()+(quota?3600000:300000)).toISOString()}).eq("id",m.id).is("sent_at",null);
    results.push({id:m.id,state:"provider rejected",status:api.status,quota});
    if(quota)break;
   }
  }catch{
   await db.from("mail_queue").update({error:"Öğretmen kodu: ağ hatası, yeniden denenecek.",attempts:m.attempts+1,send_after:new Date(Date.now()+300000).toISOString()}).eq("id",m.id).is("sent_at",null);
   results.push({id:m.id,state:"network error"});break;
  }
 }
 return reply({ok:true,results});
});