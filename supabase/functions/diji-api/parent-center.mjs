import {assignmentKind,studentAssignments} from './homework-content.mjs';
import {parentHomework} from './parent-homework.mjs';
import {normalizeStop,voiceURL,schoolWords,studyWordScope,practiceCount} from './parent-content.mjs';
import chapters from './parent-learning-chapters.json' with {type:'json'};

const ROOT='https://app.dijimedu.com/ingilizce/';
const reviewedImages=new Set('0010 0011 0012 0028 0036 0058 0060 0066 0070 0076 0077 0079 0091 0110 0162 0172 0174 0183 0243 0252 0255 0280 0286 0287 0288 0298 0299 0301 0302 0303 0304 0305 0315 0326 0341 0351 0370 0372 0376 0412 0429 0469 0470 0471 0472 0473 0474 0476 0479 0480 0485 0486 0487 0488 0489 0490 0493 0552 0612 0613 0614 0615 0616 0617 0618 0619 0620 0621 0622 0623 0624 0628 0631 0636 0691 0825 0857 0871 0984 1040 1042 1056 1207 1261 1310 1311 1312 1313 1314 1315 1316 1317 1318 1319 1320 1321 1322 1323 1324 1325 1326 1327 1328 1329 1330 1331 1332 1333 1334 1335 1336 1337 1338 1339 1340 1341 1342 1343 1344 1345 1346 1373 1423 1528 1571 1590 1591 1592 1593 1594 1595 1596 1638 1643 1644 1645 1646 1647 1648 1649 1650 1659 1687 1688 1689 1690 1691 1692 1693 1694 1695 1701 1724 1886 1887 1889 1973 1995 2027 2028 2048 2070 2087 2110 2115 2183 2184 2185 2186 2187 2188 2189 2190 2210 2214 2217 2228 2430 2452 2479 2480 2481 2482 2483 2484 2485 2486 2529 2545 2546 2547 2548 2549 2550 2551 2598 2689 2705 2715 2716 2717 2718 2719 2720 2721 2722 2723 2776 2790 2791 2792 2793 2794 2795 2796 2797 2798 2799 2841'.split(' '));
const IMAGE_ROOT='https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/word-images/512/';
const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[.!?…]+$/u,'').replace(/\s+/g,' ').trim();
const parse=value=>{try{return typeof value==='string'?JSON.parse(value):value||{};}catch{return {};}};
const uuid=value=>/^[a-f0-9-]{36}$/i.test(String(value||''));
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date());
const shuffle=items=>{const out=[...items];for(let i=out.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;};
const digits=()=>String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
const accessAlphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const scopedParentOps=new Set(['parentMe','parentLogout','parentDashboard','parentHomeworks','parentHomeworkOpen','parentHomeworkSubmit','parentGoal','parentSettings','parentPool','parentStart','parentResume','parentAnswer','parentSwitchStudent']);
const asList=result=>{if(result.error)throw result.error;return result.data||[];};

export function parentCenterAPI(d){
 const {db,json,hash,hashPassword,verifyPassword,queue,escape,mailShell,auth,issueSession,secret,eligibleForParentCode,getAssignmentAdminIds}=d;
 const fail=(message,status=400,extra={})=>json({ok:false,mesaj:message,...extra},status);
 const digest=value=>hash(secret+'|parent-center|'+value);
 async function mail(email,title,body,studentId=null){
  return await queue({student_id:studentId,to_email:email,kind:'dogrulama',subject:title,html:mailShell(title,body),text_body:title+' '+body.replace(/<[^>]+>/g,' ')});
 }
 async function session(parent){
  const token=crypto.randomUUID()+crypto.randomUUID();
  asList(await db.from('dm_parent_sessions').insert({token_hash:await hash(token),parent_id:parent.id,expires_at:new Date(Date.now()+7*864e5).toISOString()}));
  return token;
 }
 async function identify(token){
  if(typeof token!=='string'||token.length<32||token.length>150)return null;
  const row=asList(await db.from('dm_parent_sessions').select('parent_id,expires_at').eq('token_hash',await hash(token)).limit(1))[0];
  if(!row||(row.expires_at!=='infinity'&&!(Date.parse(row.expires_at)>Date.now())))return null;
  return asList(await db.from('dm_parents').select('*').eq('id',row.parent_id).limit(1))[0]||null;
 }
 const switchDigest=(parentId,pin)=>digest('family-switch:'+parentId+':'+pin);
 async function switchCode(parentId,studentId){
  const links=()=>db.from('dm_parent_links').select('switch_seed,switch_hash,switch_custom').eq('parent_id',parentId).eq('student_id',studentId).limit(1);
  for(let attempt=0;attempt<8;attempt++){
   const row=asList(await links())[0];
   if(!row)throw Error('Önce veli ve öğrenci hesaplarını bağla.');
   if(row.switch_custom)return {hash:row.switch_hash,code:null};
   const seed=attempt&&!row.switch_hash?crypto.randomUUID():row.switch_seed;
   const hex=await digest('family-default:'+seed);
   const code=String(parseInt(hex.slice(0,12),16)%1000000).padStart(6,'0');
   if(row.switch_hash)return {code,hash:row.switch_hash};
   const fingerprint=await switchDigest(parentId,code);
   const update=await db.from('dm_parent_links').update({switch_hash:fingerprint,switch_seed:seed}).eq('parent_id',parentId).eq('student_id',studentId).is('switch_hash',null).select('student_id');
   if(update.error?.code==='23505')continue;
   if(asList(update).length)return {code,hash:fingerprint};
  }
  throw Error('Geçiş kodu hazırlanamadı. Tekrar dene.');
 }
 async function tokenMail(parent,purpose,pin=''){
  const token=crypto.randomUUID()+crypto.randomUUID();
  asList(await db.from('dm_parent_tokens').insert({token_hash:await hash(token),parent_id:parent.id,purpose,expires_at:new Date(Date.now()+864e5).toISOString()}));
  const link=ROOT+'veli-paneli.html#'+purpose+'='+token;
  const title=purpose==='verify'?'Diji-Medu · Veli hesabını doğrula':'Diji-Medu · Veli şifreni yenile';
  return mail(parent.email,title,'<p>Merhaba '+escape(parent.name)+',</p><p><a href="'+link+'">'+(purpose==='verify'?'E-posta adresimi doğrula':'Şifremi yenile')+'</a></p>'+'<p>Bağlantı 24 saat geçerlidir.</p>');
 }
 async function autoLink(parent){
  if(!parent.verified_at||parent.code_student_id)return;
  const students=asList(await db.from('students').select('id').eq('email',parent.email).eq('status','approved').not('email_verified_at','is',null).is('frozen_at',null).limit(20)).filter(s=>!(parent.settings?.unlinkedIds||[]).includes(s.id));
  for(const student of students)await db.rpc('dm_parent_link',{p_parent:parent.id,p_student:student.id});
 }
 async function child(parent,id){
  if(!uuid(id))throw Error('Çocuğunu seç.');
  if(parent.code_student_id&&parent.code_student_id!==id)throw Error('Bu öğrenciye erişim yetkin yok.');
  const link=asList(await db.from('dm_parent_links').select('student_id').eq('parent_id',parent.id).eq('student_id',id).limit(1))[0];
  if(!link)throw Error('Bu çocuğa erişim yetkin yok.');
  const row=asList(await db.from('students').select('id,username,full_name,class_no,branch,streak,teacher_id,email,status,frozen_at,email_verified_at').eq('id',id).limit(1))[0];
  if(!row||row.status!=='approved'||row.frozen_at)throw Error('Çocuk hesabı şu anda aktif değil.');
  return row;
 }
 async function homeworks(student){
  const records=await studentAssignments(db,student,getAssignmentAdminIds);
  return records.map(({assignment,completion})=>({
   id:assignment.id,kind:assignmentKind(assignment),title:assignment.title,dueDate:assignment.due_date,
   note:assignment.note,assignedAt:assignment.created_at,done:Boolean(completion),
   stars:completion?.stars||0,score:completion?.score||0,doneAt:completion?.done_at||null
  }));
 }
 async function tier(id){const r=await db.rpc('dm_plan',{actor:id,account_role:'student'});if(r.error)throw r.error;return r.data||'free';}
 async function extras(id){
  const rows=asList(await db.from('extra_data').select('key_name,value').eq('student_id',id).or('key_name.eq.yo,key_name.like.review_word:%').limit(1100));
  return {yo:parse(rows.find(r=>r.key_name==='yo')?.value),review:rows.filter(r=>r.key_name.startsWith('review_word:')).map(r=>parse(r.value))};
 }
 async function vocabulary(student){
  const [completion,story,extra]=await Promise.all([
   db.from('level_completions').select('class_no,unit_no,level_no,completed_at').eq('student_id',student.id).eq('mode','buyu').order('completed_at',{ascending:false}).limit(4000),
   db.from('papi_story_progress').select('chapter').eq('actor_key','s:'+student.id).eq('completed',true).gte('chapter',1000).limit(500),
   extras(student.id)
  ]);
  const done=asList(completion).map(normalizeStop),finished=new Set(asList(story).map(r=>r.chapter));
  const grade=Number(student.class_no)||0,units=[...new Set(done.filter(r=>r.class_no===grade).map(r=>r.unit_no))];
  const bank=grade&&units.length?asList(await db.from('word_bank').select('english,turkish,unit_no').eq('active',true).eq('class_no',grade).limit(5000)):[];
  const words=schoolWords(bank,done,grade);
  for(const chapter of chapters.filter(c=>finished.has(c.id)))for(const w of chapter.cards||[])words.push({en:w.en,tr:w.tr,unit:'learning:'+chapter.id,grade:0});
  const map=new Map(words.map(w=>[norm(w.en)+'|'+norm(w.tr),w]));
  const wrong=asList(await db.from('dm_home_word_errors').select('en,tr,mistakes').eq('student_id',student.id).order('updated_at',{ascending:false}).limit(500));
  const weak=new Set([...extra.review,...Object.values(extra.yo.zk||{}),...wrong].filter(w=>w.en&&w.tr).map(w=>norm(w.en)));
  const lastSchool=done.find(r=>r.class_no===grade),lastLearning=[...finished].sort((a,b)=>b-a)[0];
  return {words:[...map.values()].map(w=>({...w,weak:weak.has(norm(w.en))})),lastUnit:lastSchool?'school:'+grade+':'+lastSchool.unit_no:lastLearning?'learning:'+lastLearning:'',yo:extra.yo};
 }
 const imageChecks=new Map();
 const dashboards=new Map();
 let manifestCache;
 async function images(){
  if(manifestCache&&Date.now()-manifestCache.at<3600e3)return manifestCache.rows;
  const r=await fetch(ROOT+'parkur-word-pool-v1.json');if(!r.ok)throw Error('Görsel listesi alınamadı.');
  const raw=await r.json(),rows=new Map();
  for(const [code,w] of Object.entries(raw))if(/^\d{4}$/.test(code)&&w.path==='512/'+code+'.webp'){
   const key=norm(w.en)+'|'+norm(w.tr);if(!rows.has(key))rows.set(key,(reviewedImages.has(code)?ROOT+'assets/word-images/review-dec23/':IMAGE_ROOT)+code+'.webp');
  }
  manifestCache={at:Date.now(),rows};return rows;
 }
 async function pool(student,settings,plan){
  const data=await vocabulary(student);
  let words=studyWordScope(data.words,settings.wordKeys);
  if(settings.source==='last')words=words.filter(w=>w.unit===data.lastUnit);
  if(settings.source==='weak'){
   if(plan==='free')throw Error('Zorlanılan kelimelerden test için Pro veya Premium Pro gerekir.');
   words=words.filter(w=>w.weak);
  }
  if(settings.content==='patterns')words=words.filter(w=>w.en.trim().split(/\s+/).length>=3);
  if(settings.content==='words')words=words.filter(w=>w.en.trim().split(/\s+/).length<3);
  const map=await images();
  words=words.map(w=>({...w,image:map.get(norm(w.en)+'|'+norm(w.tr))||null,audio:voiceURL(w.en,w.tr)}));
  if(settings.types?.some(t=>['listen','speak'].includes(t)))words=words.filter(w=>w.audio);
  if(settings.types?.includes('image')){
   words=words.filter(w=>w.grade===Number(student.class_no)&&w.image);
   const checked=[];
   // Confirm the CDN object exists before including it in a visual-only pool.
   for(let i=0;i<words.length;i+=12){
    await Promise.all(words.slice(i,i+12).map(async w=>{try{const saved=imageChecks.get(w.image);if(saved&&Date.now()-saved.at<3600e3){if(saved.ok)checked.push(w);return;}const r=await fetch(w.image,{method:'HEAD',signal:AbortSignal.timeout(5000)});const ok=r.ok&&r.headers.get('content-type')?.startsWith('image/');imageChecks.set(w.image,{at:Date.now(),ok});if(ok)checked.push(w);}catch{}}));
    if(checked.length>=60)break;
   }
   words=checked;
  }
  return words;
 }
 function publicPractice(row){
  const question=row.deck?.[row.cursor];
  return {id:row.id,kind:row.kind,feature:row.feature,cursor:row.cursor,total:row.deck?.length||0,correct:row.correct,answers:row.answers,completedAt:row.completed_at,createdAt:row.created_at,settings:row.settings,
   question:question?Object.fromEntries(Object.entries(question).filter(([k])=>k!=='answer')):null};
 }
 async function codes(student,force=false){
  const existing=asList(await db.from('dm_parent_codes').select('expires_at,pin_hash').eq('student_id',student.id).limit(1))[0];
  if(existing&&!force&&Date.parse(existing.expires_at)>Date.now())return {ok:true,mailed:false};
  if(!student.email_verified_at||student.status!=='approved')throw Error('Önce öğrenci e-posta adresini doğrula.');
  for(let n=0;n<4;n++){
   const code=digits(),pin=digits();
   const r=await db.from('dm_parent_codes').upsert({student_id:student.id,code_hash:await digest('link:'+code),pin_hash:existing?.pin_hash||await digest('student:'+student.id+':'+pin),expires_at:new Date(Date.now()+864e5).toISOString()});
   if(r.error?.code==='23505')continue;if(r.error)throw r.error;
   const invite='<p>Veli bağlantı kodu: <b>'+code+'</b> (24 saat geçerli).</p><p>Velin kendi veli hesabına giriş yaptıktan sonra Ailem → Mevcut Öğrenciyi Kodla Bağla bölümüne bu kodu yazmalı.</p>';
   const sent=await mail(student.email,'Diji-Medu · Veli bağlantı kodun',invite,student.id);
   return {ok:true,code,mailed:sent,expiresHours:24};
  }
  throw Error('Kod oluşturulamadı. Tekrar dene.');
 }
 async function accessCode(studentId,renew){
  const table=()=>db.from('dm_parent_access_codes');
  const current=async()=>asList(await table().select('seed').eq('student_id',studentId).limit(1))[0];
  const makeCode=async seed=>{
   const hex=await digest('access-seed:'+seed);
   return Array.from(hex.slice(0,24).match(/../g),byte=>accessAlphabet[parseInt(byte,16)&31]).join('');
  };
  const previous=await current();
  if(previous&&!renew)return makeCode(previous.seed);
  const seed=crypto.randomUUID(),code=await makeCode(seed);
  const code_hash=await digest('access:'+code);
  const write=previous
   ?table().update({seed,code_hash}).eq('student_id',studentId).eq('seed',previous.seed)
   :table().upsert({student_id:studentId,seed,code_hash},{onConflict:'student_id',ignoreDuplicates:true});
  if(asList(await write.select('seed')).length)return code;
  const saved=await current();
  if(!saved)throw Error('Veli kodu hazırlanamadı. Tekrar dene.');
  return makeCode(saved.seed);
 }
 async function handle(req,op,b,rate,ip){
  if(!op.startsWith('parent'))return null;
  if(req.method!=='POST')return fail('POST gerekli.',405);
  const limited=await rate('parent-ip:'+op,ip,['parentStudentCode','parentStudentPinMail'].includes(op)?2:['parentCodeLogin','parentLogin','parentResetRequest','parentSwitch'].includes(op)?8:120,900);if(limited)return limited;
  try{
   if(op==='parentStudentAccessCode'){
    const a=await auth(req,b,new URLSearchParams());
    if(a?.role!=='student'||a.teacher_portal_access_id||!eligibleForParentCode(a))return fail('Kişisel öğrenci hesabına giriş yap.',401);
    const renew=b.renew===true;
    if(renew){const budget=await rate('parent-student-access-code',a.student_id,6,900);if(budget)return budget;}
    return json({ok:true,code:await accessCode(a.student_id,renew)});
   }
   if(op==='parentCodeLogin'){
    const code=typeof b.code==='string'&&b.code.length<=32?b.code.replace(/[\s-]/g,'').toUpperCase():'';
    if(!/^[2-9A-HJ-NP-Z]{12}$/.test(code))return fail('Öğrenci profilindeki 12 karakterli veli kodunu gir.');
    const token=crypto.randomUUID()+crypto.randomUUID();
    const result=await db.rpc('dm_parent_redeem_access_code',{p_code_hash:await digest('access:'+code),p_token_hash:await hash(token)});
    if(result.error)throw result.error;
    if(!result.data)return fail('Veli kodu geçersiz. Öğrenci profilindeki güncel kodu kontrol et.',403);
    return json({ok:true,token});
   }
   if(op==='parentSignup')return fail('Veli girişi için öğrenci profilindeki veli kodunu kullan.',410);
   if(op==='parentLogin'){
    const email=String(b.email||'').trim().toLowerCase();
    const parent=asList(await db.from('dm_parents').select('*').eq('email',email).limit(1))[0];
    if(!parent||!await verifyPassword(String(b.password||''),parent.password_hash))return fail('E-posta veya şifre hatalı.',401);
    await autoLink(parent);return json({ok:true,token:await session(parent),verified:!!parent.verified_at});
   }
   if(op==='parentResetRequest'){
    const parent=asList(await db.from('dm_parents').select('*').eq('email',String(b.email||'').trim().toLowerCase()).limit(1))[0];
    if(parent)await tokenMail(parent,'reset');
    return json({ok:true,mesaj:'Hesap varsa yenileme bağlantısı e-posta kuyruğuna alındı.'});
   }
   if(op==='parentVerify'||op==='parentReset'){
    const purpose=op==='parentVerify'?'verify':'reset',tokenHash=await hash(String(b.token||''));
    const rows=asList(await db.from('dm_parent_tokens').select('*').eq('token_hash',tokenHash).eq('purpose',purpose).is('used_at',null).gt('expires_at',new Date().toISOString()).limit(1));
    if(!rows[0])return fail('Bağlantı geçersiz veya süresi dolmuş.');
    let passwordHash;
    if(purpose==='reset')passwordHash=await hashPassword(String(b.password||''));
    const consumed=asList(await db.from('dm_parent_tokens').update({used_at:new Date().toISOString()}).eq('token_hash',tokenHash).is('used_at',null).select('parent_id'));
    if(!consumed.length)return fail('Bağlantı kullanılmış.');
    const change=purpose==='verify'?{verified_at:new Date().toISOString()}:{password_hash:passwordHash};
    asList(await db.from('dm_parents').update(change).eq('id',rows[0].parent_id));
    if(purpose==='reset')asList(await db.from('dm_parent_sessions').delete().eq('parent_id',rows[0].parent_id));
    const parent=asList(await db.from('dm_parents').select('*').eq('id',rows[0].parent_id).limit(1))[0];
    await autoLink(parent);return json({ok:true,token:await session(parent),verified:!!parent.verified_at});
   }
   if(['parentSwitchStatus','parentStudentPinMail','parentStudentCode','parentStudentPractice','parentSwitch'].includes(op)){
    const a=await auth(req,b,new URLSearchParams());
    if(a?.role!=='student'||a.teacher_portal_access_id)return fail('Kişisel öğrenci hesabına giriş yap.',401);
    const s=asList(await db.from('students').select('id,username,email,status,email_verified_at').eq('id',a.student_id).limit(1))[0];
    if(op==='parentStudentPinMail')return fail('Bağlı veli öğrenci hesabına kodsuz geçebilir.');
    if(op==='parentStudentCode')return json(await codes(s,true));
    if(op==='parentStudentPractice'){
     const practice=asList(await db.from('dm_home_practice').select('id,kind,cursor,correct,deck,answers,settings,completed_at,created_at').eq('student_id',s.id).in('kind',['test','game']).order('created_at',{ascending:false}).limit(30));
     return json({ok:true,practices:practice.map(publicPractice)});
    }
    if(!s.email_verified_at)return op==='parentSwitchStatus'?json({ok:true,available:false}):fail('Öğrenci e-postasını doğrula.',403);
    const parent=asList(await db.from('dm_parents').select('*').eq('email',s.email?.toLowerCase()||'').not('verified_at','is',null).limit(1))[0];
    const linked=parent&&asList(await db.from('dm_parent_links').select('student_id').eq('parent_id',parent.id).eq('student_id',s.id).limit(1))[0];
    if(op==='parentSwitchStatus')return json({ok:true,available:!!linked});
    if(!linked||!/^\d{6}$/.test(b.pin)||s.status!=='approved')return fail('Veli bağlantısını ve geçiş kodunu kontrol et.',403);
    const credential=await switchCode(parent.id,s.id);
    if(credential.hash!==await switchDigest(parent.id,b.pin))return fail('Bu çocuk için belirlenen geçiş kodunu kontrol et.',403);
    return json({ok:true,token:await session(parent)});
   }
   if(op==='parentStudentAnswer'||op==='parentStudentResume'){
    const a=await auth(req,b,new URLSearchParams());if(a?.role!=='student'||a.teacher_portal_access_id)return fail('Öğrenci oturumu gerekli.',401);
    const row=asList(await db.from('dm_home_practice').select('*').eq('id',b.id).eq('student_id',a.student_id).limit(1))[0];if(!row)return fail('Çalışma bulunamadı.',404);
    if(op==='parentStudentResume')return json({ok:true,practice:publicPractice(row)});
    for(const key of dashboards.keys())if(key.includes('|'+a.student_id+'|'))dashboards.delete(key);
    const r=await db.rpc('dm_home_answer',{p_id:row.id,p_student:a.student_id,p_cursor:Number(b.cursor),p_answer:String(b.answer||'').slice(0,400)});if(r.error)throw r.error;
    return json({ok:true,practice:publicPractice(r.data)});
   }
   const parent=await identify(b.parentToken);
   if(!parent)return fail('Veli oturumun sona ermiş. Yeniden giriş yap.',401);
   if(parent.code_student_id&&!scopedParentOps.has(op))return fail('Bu işlem için ilgili hesabın kendi oturumu gerekli.',403);
   const budget=await rate('parent-account:'+op,parent.id,op==='parentLink'?5:op==='parentResend'?2:op==='parentStart'?20:120,900);if(budget)return budget;
   if(op==='parentLogout'){asList(await db.from('dm_parent_sessions').delete().eq('token_hash',await hash(b.parentToken)));return json({ok:true});}
   if(op==='parentResend'){
    if(parent.verified_at)return json({ok:true,verified:true});
    const pin=digits();asList(await db.from('dm_parents').update({pin_hash:await digest('parent:'+parent.id+':'+pin)}).eq('id',parent.id));
    return json({ok:true,mailed:await tokenMail(parent,'verify',pin)});
   }
   if(op==='parentMe'){
    await autoLink(parent);
    const links=parent.code_student_id?[]:asList(await db.from('dm_parent_links').select('student_id,switch_hash').eq('parent_id',parent.id));
    if(parent.verified_at)for(const l of links)if(!l.switch_hash)await switchCode(parent.id,l.student_id);
    const ids=parent.code_student_id?[parent.code_student_id]:links.map(l=>l.student_id);
    const rows=ids.length?asList(await db.from('students').select('id,username,full_name,class_no,streak,status').in('id',ids).is('frozen_at',null)):[];
    if(parent.code_student_id&&rows[0]?.status!=='approved')return fail('Öğrenci hesabı şu anda aktif değil.',403);
    const children=await Promise.all(rows.map(async s=>({...s,plan:await tier(s.id)})));
    return json({ok:true,parent:{name:parent.code_student_id?(rows[0].full_name||rows[0].username)+' · Veli':parent.name,email:parent.email,codeStudentId:parent.code_student_id,verified:!!parent.verified_at,settings:parent.settings},children});
   }
   if(!parent.verified_at)return fail('Önce e-posta adresini doğrula.',403);
   if(op==='parentLink'){
    if(!/^\d{6}$/.test(b.code))return fail('6 haneli kodu yaz.');
    const row=asList(await db.from('dm_parent_codes').select('student_id').eq('code_hash',await digest('link:'+b.code)).gt('expires_at',new Date().toISOString()).limit(1))[0];
    if(!row)return fail('Kod hatalı veya süresi dolmuş.');
    const r=await db.rpc('dm_parent_link',{p_parent:parent.id,p_student:row.student_id});if(r.error)throw r.error;
    if(r.data?.ok)asList(await db.from('dm_parents').update({settings:{...parent.settings,unlinkedIds:(parent.settings?.unlinkedIds||[]).filter(id=>id!==row.student_id)}}).eq('id',parent.id));
    return json(r.data);
   }
   if(op==='parentSettings'){
    for(const key of dashboards.keys())if(key.startsWith(parent.id+'|'))dashboards.delete(key);
    const settings={...parent.settings,teacherNotices:b.teacherNotices!==false,practiceReminders:b.practiceReminders!==false};if(!parent.code_student_id&&b.progressMail===true&&!settings.progressMailConsent)settings.progressMailConsent={at:new Date().toISOString(),source:'parent_settings_checkbox',email:parent.email};else if(b.progressMail===false)delete settings.progressMailConsent;
    asList(await db.from('dm_parents').update({settings}).eq('id',parent.id));return json({ok:true});
   }
   if(op==='parentPinResend')return fail('Ailem bölümünde çocuğunu seçerek geçiş kodunu belirleyebilirsin.');
   const s=await child(parent,b.studentId);
   if(op==='parentHomeworks')return json({ok:true,homeworks:await homeworks(s)});
   if(op==='parentHomeworkOpen'||op==='parentHomeworkSubmit'){
    const response=await parentHomework({db,student:s,getAdminIds:getAssignmentAdminIds,hash,operation:op,body:b,json});
    if(op==='parentHomeworkSubmit')for(const key of dashboards.keys())if(key.includes('|'+s.id+'|'))dashboards.delete(key);
    return response;
   }
   const plan=await tier(s.id);
   if(['parentStart','parentAnswer','parentGoal','parentUnlink'].includes(op))for(const key of dashboards.keys())if(key.includes('|'+s.id+'|'))dashboards.delete(key);
   if(op==='parentUnlink'){
    asList(await db.from('dm_parents').update({settings:{...parent.settings,unlinkedIds:[...new Set([...(parent.settings?.unlinkedIds||[]),s.id])]}}).eq('id',parent.id));
    asList(await db.from('dm_parent_links').delete().eq('parent_id',parent.id).eq('student_id',s.id));return json({ok:true});
   }
   if(op==='parentChildCode')return json({ok:true,code:(await switchCode(parent.id,s.id)).code});
   if(op==='parentSetChildCode'){
    if(typeof b.pin!=='string'||!/^\d{6}$/.test(b.pin))return fail('Altı rakam gir.');
    const fingerprint=await switchDigest(parent.id,b.pin);
    const update=await db.from('dm_parent_links').update({switch_hash:fingerprint,switch_custom:true}).eq('parent_id',parent.id).eq('student_id',s.id).select('student_id');
    if(update.error?.code==='23505')return fail('Bu kod kardeşinde kullanılıyor. Farklı bir kod seç.',409);
    if(!asList(update).length)return fail('Veli bağlantısı bulunamadı.',403);
    return json({ok:true});
   }
   if(op==='parentSwitchStudent'){
    const studentToken=await issueSession('student',s.id);
    asList(await db.from('dm_parent_sessions').delete().eq('token_hash',await hash(b.parentToken)));
    return json({ok:true,token:studentToken,username:s.username});
   }
   if(op==='parentGoal'){
    const days=Number(b.days),minutes=Number(b.minutes);if(![2,3,4,5,6,7].includes(days)||![5,10,15].includes(minutes))return fail('Hedef seçeneklerini kontrol et.');
    asList(await db.from('dm_parent_goals').upsert({parent_id:parent.id,student_id:s.id,days,minutes}));return json({ok:true});
   }
   if(op==='parentDashboard'){
    const cacheKey=parent.id+'|'+s.id+'|'+plan+'|'+!!b.previous+'|'+!!b.monthly;
    const cached=dashboards.get(cacheKey);if(cached&&Date.now()-cached.at<20000)return json(cached.body);
    const offset=b.previous?7:0,end=new Date(Date.now()-offset*864e5),start=new Date(end.getTime()-(b.monthly?30:7)*864e5);
    const [games,stops,lessons,history,goals,teacher,vocab,notices,events,assignedHomeworks]=await Promise.all([
     db.from('game_scores').select('correct_count,wrong_count,duration_seconds,created_at,unit_name').eq('student_id',s.id).gte('created_at',start.toISOString()).lt('created_at',end.toISOString()).limit(2000),
     db.from('level_completions').select('level_no,class_no,unit_no,completed_at').eq('student_id',s.id).order('completed_at',{ascending:false}).limit(4000),
     db.from('lesson_progress').select('topic_name,completed_at').eq('student_id',s.id).eq('test_success',true).gte('completed_at',start.toISOString()).limit(1000),
     db.from('dm_home_practice').select('id,kind,feature,deck,cursor,correct,answers,settings,created_at,completed_at').eq('student_id',s.id).order('created_at',{ascending:false}).limit(60),
     db.from('dm_parent_goals').select('days,minutes').eq('parent_id',parent.id).eq('student_id',s.id).limit(1),
     s.teacher_id?db.from('teachers').select('full_name,display_name,school').eq('id',s.teacher_id).limit(1):Promise.resolve({data:[]}),
     vocabulary(s),
     parent.settings?.teacherNotices===false?Promise.resolve({data:[]}):db.from('dm_teacher_student_notices').select('id,message,created_at').eq('student_id',s.id).order('created_at',{ascending:false}).limit(20),
     parent.settings?.teacherNotices===false?Promise.resolve({data:[]}):db.from('notifications').select('id,title,message,created_at').eq('recipient_student_id',s.id).in('type',['duyuru','gorev']).order('created_at',{ascending:false}).limit(20),
     homeworks(s).catch(error=>{console.error('[parent-center] parentDashboard assignments',error.message);return undefined;})
    ]);
    const g=asList(games),allStops=asList(stops).map(normalizeStop),l=asList(lessons),h=asList(history),goal=asList(goals)[0]||{days:4,minutes:10};
    const activity={};
    for(let n=b.monthly?29:6;n>=0;n--){const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date(end.getTime()-n*864e5));activity[date]=0;}
    for(const row of [...g.map(r=>({at:r.created_at})),...allStops.map(r=>({at:r.completed_at})),...l.map(r=>({at:r.completed_at})),...h.filter(r=>r.completed_at).map(r=>({at:r.completed_at}))]){
     const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date(row.at));if(date in activity)activity[date]++;
    }
    const today=day(),practiceToday=h.filter(r=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date(r.created_at))===today);
    const body={ok:true,plan:'free',student:{id:s.id,name:s.full_name||s.username,username:s.username,classNo:s.class_no,streak:s.streak,sameEmail:norm(s.email)===norm(parent.email)},activity,
     totalStops:allStops.length,lastStop:allStops[0]||null,goal,teacher:asList(teacher)[0]||null,notices:[...asList(notices),...asList(events)].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,30),
     homeworks:assignedHomeworks,
     gameSeconds:g.reduce((n,r)=>n+Number(r.duration_seconds||0),0),correct:g.reduce((n,r)=>n+Number(r.correct_count||0),0),wrong:g.reduce((n,r)=>n+Number(r.wrong_count||0),0),
     words:vocab.words,history:h.map(publicPractice),usage:{tests:practiceToday.filter(r=>r.kind==='test').length,games:practiceToday.filter(r=>r.kind==='game').length},
     summary:activity[today]?s.username+' bugün '+activity[today]+' kayıtlı etkinlik tamamladı.':s.username+' için bugün henüz tamamlanan etkinlik kaydı yok.'};
    if(dashboards.size>1000)dashboards.clear();dashboards.set(cacheKey,{at:Date.now(),body});return json(body);
   }
   if(op==='parentPool')return json({ok:true,words:await pool(s,b.settings||{},plan)});
   if(op==='parentStart'){
    if(!uuid(b.id))return fail('Çalışma kimliği geçersiz.');
    const settings=b.settings||{},kind=['test','game','plan','summary'].includes(b.kind)?b.kind:'test';
    const old=asList(await db.from('dm_home_practice').select('*').eq('id',b.id).eq('student_id',s.id).eq('parent_id',parent.id).limit(1))[0];
    if(old)return json({ok:true,practice:publicPractice(old)});
    const feature=kind==='plan'?(b.feature==='weekly'?'weekly':'daily'):kind==='summary'?'papi':'';let amount=practiceCount(settings);
    const types=Array.isArray(settings.types)?settings.types.filter(t=>['image','choice','listen','match','order','speak','memory'].includes(t)):['choice'];
    if(!types.length)return fail('En az bir soru türü seç.');
    const words=await pool(s,{...settings,types},plan);
    if(['plan','summary'].includes(kind)&&words.length)amount=Math.min(amount,words.length);
    if(words.length<amount)return fail(words.length===0?(types.includes('image')?'Bu seçimde görseli hazır kelime bulunamadı. Kelime sorularına geçebilir veya başka bir kaynak seçebilirsin.':types.some(t=>['listen','speak'].includes(t))?'Bu seçimde kayıtlı sesi hazır kelime bulunamadı. Kelime sorularına geçebilirsin.':'Bu kaynakta henüz çalışılmış kelime bulunamadı. Önce bir Parkur durağını tamamlayabilirsin.'):'Bu seçimde '+words.length+' kelime hazır. Daha az soru veya farklı bir kaynak seçebilirsin.');
    const selected=shuffle(words).slice(0,amount),deck=selected.map((w,i)=>{
     const type=types[i%types.length],order=type==='order',pieces=w.en.split(/\s+/),join=pieces.length>1?' ':'';
     const options=shuffle([w.en,...shuffle(words.filter(x=>norm(x.en)!==norm(w.en))).slice(0,3).map(x=>x.en)]);
     return {...w,pairs:type==='memory'?[w,...shuffle(words.filter(x=>norm(x.en)!==norm(w.en)&&norm(x.tr)!==norm(w.tr))).slice(0,2)].map(x=>({en:x.en,tr:x.tr})):undefined,type:order?'order':type,answer:w.en,options,tokens:order?shuffle(pieces.length>1?pieces:Array.from(w.en)):undefined,join};
    });
    const r=await db.rpc('dm_home_start',{p_id:b.id,p_parent:parent.id,p_student:s.id,p_kind:kind,p_feature:feature,p_deck:deck,p_settings:{source:settings.source,count:amount,content:settings.content,types,...(Array.isArray(settings.wordKeys)?{wordKeys:selected.map(w=>w.en+'|'+w.tr)}:{}),...(['plan','summary'].includes(kind)?{words:selected.map(w=>({en:w.en,tr:w.tr})),summary:s.username+' için tamamlanan duraklardan '+words.length+' kelime ve ifade tekrar edilebilir. Bu çalışmada '+selected.filter(w=>w.weak).length+' tekrar kelimesi bulunuyor.'}:{})}});
    if(r.error)throw r.error;if(r.data.ok===false)return json(r.data,403);
    return json({ok:true,practice:publicPractice(r.data)});
   }
   if(op==='parentResume'||op==='parentAnswer'){
    const row=asList(await db.from('dm_home_practice').select('*').eq('id',b.id).eq('student_id',s.id).limit(1))[0];if(!row)return fail('Çalışma bulunamadı.',404);
    if(op==='parentResume')return json({ok:true,practice:publicPractice(row)});
    const r=await db.rpc('dm_home_answer',{p_id:row.id,p_student:s.id,p_cursor:Number(b.cursor),p_answer:String(b.answer||'').slice(0,400)});if(r.error)throw r.error;
    return json({ok:true,practice:publicPractice(r.data)});
   }
   return fail('İşlem bulunamadı.',404);
  }catch(e){console.error('[parent-center]',op,e.message);return fail(e.message||'İşlem tamamlanamadı.',400);}
 }
 return {handle};
}
