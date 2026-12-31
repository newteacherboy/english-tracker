import {validId,normalizeKeyword,validKeyword,validUrl,digest,verifySignature,comments,messageFor} from './core.mjs';
const env=(k:string)=>Deno.env.get(k)||'';
const base=env('SUPABASE_URL'), service=env('SUPABASE_SERVICE_ROLE_KEY');
const account=env('IG_DM_ACCOUNT_ID'),secret=env('IG_DM_APP_SECRET'),verify=env('IG_DM_VERIFY_TOKEN'),access=env('IG_DM_ACCESS_TOKEN'),version=env('IG_DM_API_VERSION');
const ready=()=>!!(validId(account)&&secret&&verify&&access&&/^v[0-9]{2}\.0$/.test(version));
const on=()=>ready()&&env('IG_DM_ENABLED')==='true';
const origin='https://app.dijimedu.com';
const json=(data:unknown,status=200,cors=false)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(cors?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Vary':'Origin'}:{})}});
const rpc=async(name:string,data:unknown)=>{
 const r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('database');return await r.json();
};
const graph=async(path:string,init:RequestInit={})=>fetch('https://graph.instagram.com/'+version+'/'+account+path,{...init,headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},signal:AbortSignal.timeout(8000)});
async function bodyBytes(req:Request,max:number){
 if(Number(req.headers.get('content-length')||0)>max)throw Error('oversize');
 const reader=req.body?.getReader();if(!reader)return new Uint8Array();
 const parts:Uint8Array[]=[];let size=0;
 while(true){const v=await reader.read();if(v.done)break;size+=v.value.length;if(size>max){await reader.cancel();throw Error('oversize');}parts.push(v.value);}
 const b=new Uint8Array(size);let i=0;for(const part of parts){b.set(part,i);i+=part.length;}return b;
}
async function admin(req:Request){
 try{
  const b=JSON.parse(new TextDecoder().decode(await bodyBytes(req,8192)));
  if(typeof b.t!=='string'||!b.t||b.t.length>1024)return json({ok:false},403,true);
  const gate=await rpc('dm_admin_online',{p_token:b.t,p_op:'list',p_roll:null});
  if(!gate?.ok)return json({ok:false},403,true);
  if(b.op==='media'){
   if(!ready())return json({ok:false,message:'Meta bağlantısı bekleniyor.'},409,true);
   const r=await graph('/media?fields=id,caption,permalink,timestamp&limit=50');
   if(!r.ok)return json({ok:false,message:'Instagram gönderileri alınamadı. Meta hesabı ve izinleri kontrol edin.'},502,true);
   const d=await r.json();return json({ok:true,media:(d.data||[]).filter((m:any)=>validId(m.id)).map((m:any)=>({id:m.id,caption:String(m.caption||'').slice(0,140),permalink:m.permalink}))},200,true);
  }
  if(!['list','save','disable'].includes(b.op))return json({ok:false},400,true);
  const args:Record<string,unknown>={p_account:validId(account)?account:'',p_op:b.op};
  if(b.op!=='list'){
   if(!ready()||!validId(b.media))return json({ok:false,message:'Önce Meta hesabını bağlayın.'},409,true);
   args.p_media=b.media;
  }
  if(b.op==='save'){
   const keyword=normalizeKeyword(b.keyword);
   if(!validKeyword(keyword)||!validUrl(b.url)||typeof b.label!=='string'||!b.label.trim()||b.label.length>150||typeof b.message!=='string'||!b.message.trim()||b.message.length>600)return json({ok:false,message:'Gönderi, anahtar kelime, mesaj ve DijiMedu bağlantısı gereklidir.'},400,true);
   // Only media belonging to the configured professional account can be saved.
   const r=await graph('/media?fields=id&limit=100');
   if(!r.ok||!((await r.json()).data||[]).some((m:any)=>m.id===b.media))return json({ok:false,message:'Gönderi bu hesaba ait olmalı ve son 100 gönderi içinde bulunmalı.'},400,true);
   Object.assign(args,{p_label:b.label.trim(),p_keyword:keyword,p_url:b.url,p_message:b.message.trim(),p_enabled:b.enabled===true});
  }
  const result=await rpc('dm_ig_dm_admin',args);
  return json({...result,configured:ready(),enabled:on()},200,true);
 }catch{return json({ok:false,message:'İşlem tamamlanamadı.'},500,true);}
}
async function deliver(item:any){
 const ch=await digest(secret,'comment:'+item.comment),sh=await digest(secret,'sender:'+item.sender);
 const route=await rpc('dm_ig_dm_claim',{p_account:account,p_media:item.media,p_keyword:item.keyword,p_comment_hash:ch,p_sender_hash:sh});
 if(!route)return;
 const msg=messageFor(route);let status='unknown';
 if(!msg)status='failed';
 else try{
  const r=await graph('/messages',{method:'POST',body:JSON.stringify({recipient:{comment_id:item.comment},message:{text:msg}})});
  if(r.ok){const data=await r.json();status=typeof data.message_id==='string'?'sent':'unknown';}
  else status=r.status>=400&&r.status<500?'failed':'unknown';
 }catch{status='unknown';}
 // Never retry an uncertain send; the unique claim prevents duplicate DMs.
 await rpc('dm_ig_dm_finish',{p_comment_hash:ch,p_status:status});
}
Deno.serve(async req=>{
 const u=new URL(req.url);
 if(req.headers.get('origin')===origin){
  if(req.method==='OPTIONS')return json({ok:true},200,true);
  if(req.method==='POST')return admin(req);
  return json({ok:false},405,true);
 }
 if(req.method==='GET'){
  if(!verify||u.searchParams.get('hub.mode')!=='subscribe'||u.searchParams.get('hub.verify_token')!==verify)return json({ok:false},403);
  return new Response(u.searchParams.get('hub.challenge')||'',{headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}});
 }
 if(req.method!=='POST')return json({ok:false},405);
 if(!secret)return json({ok:false},503);
 try{
  const raw=await bodyBytes(req,262144);
  if(!await verifySignature(secret,raw,req.headers.get('x-hub-signature-256')))return json({ok:false},401);
  const payload=JSON.parse(new TextDecoder().decode(raw));
  if(!on())return json({ok:true,disabled:true});
  const items=comments(payload,account);
  for(let i=0;i<items.length;i+=5)await Promise.all(items.slice(i,i+5).map(deliver));
  return json({ok:true});
 }catch(e){return json({ok:false},e instanceof Error&&e.message==='oversize'?413:500);}
});
