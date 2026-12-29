import {worksheetRecipients} from './worksheet-homework.mjs';
import {canManageAnnouncements} from './announcements-api.mjs';
import {contentAssignment} from './homework-content.mjs';
import {validateRegistrationEmail} from './registration-email.mjs';
import {memberStudents,isClassroomGuest} from './classroom-identity.mjs';
import {isDemoTeacherGrant} from './demo-account.ts';
// Every grant is tied to a normal learner; neither role claims nor invite codes grant access.
// Private teacher codes use rate-limited authentication; owner credentials stay server-side.
export const teacherApplicationKey='teacher_portal_application_v1';
export const portalOps=new Set(['teacherPortalApply','teacherPortalBranchDeclare','teacherPortalBranchCorrect','teacherPortalBranchResume','teacherPortalStatus','teacherPortalAdminCreate','teacherPortalList','teacherPortalDecide','teacherPortalIssueCode','teacherPortalLogin','teacherPortalEnter','teacherPortalPersonalSession','teacherPortalResetRequest','teacherPortalReset','teacherPortalChangeCode','teacherPortalAppearance','teacherPortalEmailStatus','teacherPortalEmailResend','teacherPortalSyncStudents','teacherPortalStudentReport','teacherPortalClassAnalytics','teacherPortalAnnouncement','teacherPortalRubric','teacherPortalPerformance','teacherPortalStudentContact','teacherPortalStudents','teacherPortalParticipant','teacherPortalAssignment']);
export function portalOperationAllowed(op,b={}) {
 if(['kelimeCarkiBaslat','kelimeCarkiCevir','kelimeCarkiCevap','kelimeCarkiBitir','kelimeCarkiDurum','kelimeCarkiSiralama'].includes(op))return true;
 if(['','oturumBilgisi','cikis','sonGirisGuncelle','iletisimDurumu','memberStatus','wordReviewList','wordReviewAnswer','seviyeDurumu','sosyalOgrencilerGetir','kelimeleriGetir','kelimeHavuzuGetir','tumKelimeleriGetir','seviyeOyunOdulu','enerjiDurumuGetir','publicCatalogVersion','kelimelerGetir','kategorileriGetir','dogruYanlisSorulariGetir','etkinlikTanimlariGetir','konusmaEsAnlamlarGetir','companionDialogueOpen','companionDialogueAnswer','enerjiDegistir','okumaHiziKaydet','okumaGecmisGetir','dersKonulariGetir','dersKonuDetayGetir','dersTestSonucKaydet','dersBilmiyordumToggle','companionSummary','companionDialogues','dialogueList','dialogueStart','dialogueAnswer','dialogueComplete','reviewList','reviewAnswer','companionReview','companionDialogue','companionDialogueComplete'].includes(op))return true;
 if(op==='ekVeriGetir')return ['yo','seviye','oyun'].includes(b.anahtar);
 if(op==='ekVeriKaydet')return b.anahtar==='yo';
 if(op==='ekonomi')return ['durum','odulTalep','oyunGiris','enerjiHarca','jokerKullan'].includes(b.is);
 return /^(verifiedGame(Start|Answer|Status)|mola(Durum|Baslat|Bitir|Siralama|BolumGec)|konuOyun(Baslat|Cevap|Bitir|Durum|Siralama)|papi(Kart|Cards)|wheel|papiWheel|ralli)/.test(op)||/^(kelime|jeopardy|bosluk|hafiza|yagmur|asmaca|kelimebul|eslestirme|tren|dikte|cumle|harfBahcesi|canavar|kule|fener|konusma).*(LiderlikKaydet|LiderlikGetir|LiderlikTumunuGetir|Liderlik)$/.test(op);
}
export const ownerTeacher=a=>a?.role==='teacher'&&a.ogretmenKullanici==='teacher'&&a.yonetici===true;
const profileXp=(totalXp,legacyXp)=>typeof totalXp==='number'&&Number.isFinite(totalXp)&&totalXp>=0?totalXp:Number(legacyXp||0);
export function teacherPortalAPI(d){
 const {db,json,hash,hashPassword,verifyPassword,issueSession,mailShell,escape,queue,codeKey}=d;
 const fail=(mesaj,status=400)=>json({ok:false,mesaj},status),portal='https://app.dijimedu.com/ingilizce/';
 const byStudent=async id=>{const r=await db.from('teacher_portal_access').select('*').eq('student_id',id).maybeSingle();if(r.error)throw r.error;return r.data;};
 async function applicationProgress(studentId){
  const r=await db.from('extra_data').select('value').eq('student_id',studentId).eq('key_name',teacherApplicationKey).maybeSingle();
  if(r.error)throw r.error;
  return r.data?.value?.confirmed===true?'confirmed':r.data?'interested':'none';
 }
 async function saveApplicationProgress(studentId,confirmed){
  const r=await db.from('extra_data').upsert({student_id:studentId,key_name:teacherApplicationKey,value:{confirmed},updated_at:new Date().toISOString()},{onConflict:'student_id,key_name',ignoreDuplicates:!confirmed});
  if(r.error)throw r.error;
 }
 const branchInfo=r=>({branchStatus:r?.branch_status||'pending',branchDeclaredAt:r?.branch_declared_at||null,branchReview:!!r?.branch_review_required});
 const branchAllowed=r=>!!r&&(!r.student_id||r.branch_status==='english'||isDemoTeacherGrant(r));
 const personalFromGrant=async r=>{
  if(!r?.student_id||!r.teacher_id||r.state!=='approved'||r.branch_status==='other')return fail('Öğretmen erişimi aktif değil.',403);
  const [student,teacher]=await Promise.all([db.from('students').select('id,username,email_verified_at,status,frozen_at').eq('id',r.student_id).maybeSingle(),db.from('teachers').select('active,frozen_at').eq('id',r.teacher_id).maybeSingle()]);
  if(student.error||teacher.error)return fail('Hesap doğrulanamadı.',503);
  if(!student.data||student.data.status!=='approved'||student.data.frozen_at||!teacher.data?.active||teacher.data.frozen_at)return fail('Öğretmen erişimi aktif değil.',403);
  return json({ok:true,personal:true,token:await issueSession('student',r.student_id),name:student.data.username,role:'ogrenci',...branchInfo(r)});
 };
 const digest=code=>hash(codeKey+'|teacher-portal|'+code);
 async function autoApproveEnglishGrant(r){
  if(!r||r.state!=='pending'||r.branch_status!=='english'||r.branch_review_required||!r.code_digest||!r.student_id)return r;
  const owner=await db.from('teachers').select('id').eq('username','teacher').eq('is_admin',true).eq('active',true).is('frozen_at',null).maybeSingle();
  if(owner.error||!owner.data?.id)return r;
  const decided=await db.rpc('dm_teacher_portal_decide',{owner_id:owner.data.id,grant_id:r.id,decision:'approved'});
  if(decided.error)return r;
  return (await byStudent(r.student_id))||r;
 }
 function randomCode(){const a=[];while(a.length<6){for(const n of crypto.getRandomValues(new Uint8Array(20)))if(n<250&&a.length<6)a.push(String(n%10));}return a.join('');}
 async function codeMail(r,code,reset=null,initial=false){
  const text='Öğretmen platformu giriş kodun: '+code+'. Bu kodu kimseyle paylaşma. Öğrenci bağlama kodun farklıdır.';
  const out=await db.rpc('dm_teacher_portal_code',{grant_id:r.id,new_digest:await digest(code),mail_title:'Diji-Medu · Özel öğretmen giriş kodun',mail_html:mailShell('Öğretmen erişimin hazır',`<p>${escape(text)}</p><p><a href="${portal}?ogretmenGiris=1">Öğretmen girişini aç</a></p>`),mail_text:text,expected_version:r.version,reset_digest:reset,initial_only:initial});if(out.error)throw out.error;return out.data===true;
 }
 async function ensureCode(studentId,{returnCode=false}={}){const r=await byStudent(studentId);if(!r||r.state!=='approved'||r.branch_status==='other'||r.code_digest)return null;const code=randomCode();const sent=await codeMail(r,code,null,true);return sent&&returnCode?code:null;}
 async function grant(a){if(a?.role!=='teacher'||!a.teacher_portal_access_id)return null;const r=await db.from('teacher_portal_access').select('*').eq('id',a.teacher_portal_access_id).eq('state','approved').maybeSingle();if(r.error)throw r.error;return branchAllowed(r.data)?r.data:null;}
 async function session(r,role,sid){const token=await issueSession(role,sid,role==='teacher'?r.teacher_id:undefined,{teacher_portal_access_id:r.id,teacher_portal_version:r.version});return token;}
 async function activateApplication(r){
  if(!r||r.state!=='pending'||r.branch_status!=='english'||r.branch_review_required||!r.student_id)return r;
  if(!r.code_digest){
   await createSignupCode(r.student_id);
   r=await byStudent(r.student_id);
  }
  return autoApproveEnglishGrant(r);
 }
 // Registration atomically queues the login code and activates English teacher portal access
 // immediately; unverified teachers receive daily full-screen email verification reminders inside the panel.
 async function createSignupCode(studentId){
  await saveApplicationProgress(studentId,true);
  const inserted=await db.from('teacher_portal_access').upsert({student_id:studentId,branch_status:'english',branch_declared_at:new Date().toISOString()},{onConflict:'student_id',ignoreDuplicates:true});
  if(inserted.error)throw inserted.error;
  const grant=await byStudent(studentId);
  if(!grant||!['pending','approved'].includes(grant.state)||grant.code_digest)return null;
  for(let attempt=0;attempt<8;attempt++){
   const code=randomCode();
   const text='Diji-Medu’ya hoş geldiniz! Öğretmen paneli giriş kodunuz: '+code+'. Bu kodu kimseyle paylaşmayın. Öğretmen paneliniz kullanıma hazır! Hesabınızı güvende tutmak için e-posta adresinizi de doğrulamayı unutmayın: gelen doğrulama e-postasındaki bağlantıya tıklayın; bulamazsanız spam klasörünü kontrol edin. Öğrenci bağlama kodunuz farklıdır.';
   const saved=await db.rpc('dm_teacher_signup_code',{grant_id:grant.id,new_digest:await digest(code),mail_title:'Diji-Medu · Öğretmen paneli giriş kodun',mail_html:mailShell('Öğretmen giriş kodunuz',`<p>${escape(text)}</p><p><a href="${portal}?ogretmenGiris=1">Öğretmen girişini aç</a></p>`),mail_text:text});
   if(saved.error){if(saved.error.code==='23505')continue;throw saved.error;}
   if(saved.data===true){
    const fresh=await byStudent(studentId);
    if(fresh?.state==='pending')await autoApproveEnglishGrant({...fresh,code_digest:fresh.code_digest||'queued'});
    return code;
   }
   return null;
  }
  throw new Error('Unique teacher code could not be allocated');
 }
 return {ensureCode,trackSignup:createSignupCode,async apply(studentId,teacherId=null){const r=await db.from('teacher_portal_access').upsert({student_id:studentId,...(teacherId?{teacher_id:teacherId}:{})},{onConflict:'student_id',ignoreDuplicates:true});if(r.error)throw r.error;},async handle(op,b,a,method){
  if(!portalOps.has(op))return null;if(method!=='POST')return fail('POST gerekli.',405);
  if(op==='teacherPortalAnnouncement'&&!canManageAnnouncements(a))return fail('Duyuru gönderimi için teacher yönetici hesabı gerekli.',403);
  if(op==='teacherPortalBranchResume'){
   if(a?.role==='teacher')return json({ok:true,personal:false});
   if(typeof b.t!=='string'||!b.t)return fail('Oturum gerekli.',401);
   const old=await db.from('teacher_branch_resume_sessions').select('access_id,version').eq('token_hash',await hash(b.t)).gt('expires_at',new Date().toISOString()).maybeSingle();
   if(old.error)throw old.error;
   if(!old.data)return fail('Oturum sona erdi. Kişisel hesabınla giriş yap.',401);
   const found=await db.from('teacher_portal_access').select('*').eq('id',old.data.access_id).maybeSingle();
   if(found.error)throw found.error;
   if(found.data?.version!==old.data.version)return fail('Oturum sona erdi.',401);
   return personalFromGrant(found.data);
  }
  if(op==='teacherPortalBranchDeclare'||op==='teacherPortalBranchCorrect'){
   const admin=op==='teacherPortalBranchCorrect';
   if(admin?!ownerTeacher(a):a?.role!=='student'||!a.student_id||!!a.teacher_portal_access_id)return fail('Yetkili oturum gerekli.',403);
   const choice=String(b.choice||'');
   if(!['english','other'].includes(choice)&&!(admin&&choice==='pending'))return fail('Geçerli branş seçimi gerekli.');
   const r=await db.rpc('dm_teacher_branch_declare',{p_student:admin?null:a.student_id,p_grant:admin?String(b.id||''):null,p_admin:admin?a.teacher_id:null,p_choice:choice});
   if(r.error)return fail('Branş beyanı kaydedilemedi. Tekrar deneyebilirsin.',409);
   if(!admin&&choice==='english'&&r.data.state==='pending'){
    const current=await activateApplication(await byStudent(a.student_id));
    return json({ok:true,...r.data,state:current?.state||r.data.state,codeReady:!!current?.code_digest});
   }
   return json({ok:true,...r.data});
  }
  if(op==='teacherPortalPersonalSession'){
   // Never use the device's last learner account. Resolve the *linked* learner
   // exclusively from the authenticated, active teacher grant.
   const r=await grant(a);
   if(!r||!r.student_id||!r.teacher_id||r.teacher_id!==a.teacher_id)return fail('Bu öğretmen girişine bağlı kişisel Parkur hesabı bulunamadı.',403);
   const [personal,teacher]=await Promise.all([
    db.from('students').select('id,username,email_verified_at,status,frozen_at').eq('id',r.student_id).maybeSingle(),
    db.from('teachers').select('id,active,frozen_at').eq('id',r.teacher_id).maybeSingle()
   ]);
   if(personal.error||teacher.error)return fail('Kişisel hesap doğrulanamadı.',503);
   if(!personal.data||personal.data.status!=='approved'||personal.data.frozen_at||
      !teacher.data?.active||teacher.data.frozen_at)
    return fail('Önce kişisel hesabının ve öğretmen erişiminin aktif olması gerekiyor.',403);
   const token=await issueSession('student',r.student_id);
   return json({ok:true,token,name:personal.data.username,role:'ogrenci'});
  }
  if(op==='teacherPortalEnter'){
   // A teacher session can only be created from the actual authenticated student
   // session. Never accept student_id in body.
   if(a?.role!=='student'||!a.student_id||a.teacher_portal_access_id)return fail('Kişisel hesabına giriş yap.',401);
   let r=await byStudent(a.student_id);
   if(r?.state==='pending')r=await autoApproveEnglishGrant(r);
   if(!branchAllowed(r)||r.state!=='approved'||!r.teacher_id||!r.code_digest)return fail('Öğretmen erişimin henüz onaylanmadı.',403);
   const [student,teacher]=await Promise.all([
    db.from('students').select('id,email,email_verified_at,status,frozen_at').eq('id',a.student_id).maybeSingle(),
    db.from('teachers').select('id,username,active,frozen_at').eq('id',r.teacher_id).maybeSingle()
   ]);
   if(student.error||teacher.error)return fail('Hesap doğrulanamadı.',503);
   if(!student.data||student.data.status!=='approved'||student.data.frozen_at||
      !teacher.data?.active||teacher.data.frozen_at)return fail('Öğretmen erişimi aktif değil.',403);
   return json({ok:true,token:await session(r,'teacher'),name:teacher.data.username,emailVerified:!!student.data.email_verified_at,email:student.data.email||''});
  }
  if(op==='teacherPortalLogin'){
   if(!/^(?:\d{6}|\d{8})$/.test(String(b.code||'')))return fail('6 veya 8 haneli öğretmen giriş kodunu yaz.');
   const r=await db.from('teacher_portal_access').select('*').eq('code_digest',await digest(b.code)).in('state',['approved','pending']).maybeSingle();if(r.error)throw r.error;
   if(!r.data&&/^\d{8}$/.test(String(b.code||''))){
    const owner=await db.from('teachers').select('id,username,active,is_admin,frozen_at').eq('username','teacher').eq('is_admin',true).eq('active',true).maybeSingle();
    if(owner.data&&!owner.data.frozen_at){
     const access=await db.from('teacher_portal_access').select('*').eq('teacher_id',owner.data.id).is('student_id',null).eq('state','approved').maybeSingle();
     if(access.data?.code_digest==='owner:'+await hash(access.data.id+'|teacher-portal-owner|'+b.code))return json({ok:true,token:await session(access.data,'teacher'),name:owner.data.username,emailVerified:true});
    }
   }
   let grantRow=r.data;
   if(grantRow?.state==='pending')grantRow=await autoApproveEnglishGrant(grantRow);
   if(!grantRow||grantRow.state!=='approved'||grantRow.branch_status==='other')return fail('Kod geçersiz veya öğretmen erişimi kapatılmış.',401);
   if(!branchAllowed(grantRow))return personalFromGrant(grantRow);
   const t=await db.from('teachers').select('id,username,active,frozen_at').eq('id',grantRow.teacher_id).maybeSingle();
   const s=await db.from('students').select('email,email_verified_at,status,frozen_at').eq('id',grantRow.student_id).maybeSingle();
   if(!t.data?.active||t.data.frozen_at||!s.data||s.data.status!=='approved'||s.data.frozen_at)return fail('Öğretmen erişimi aktif değil.',403);
   return json({ok:true,token:await session(grantRow,'teacher'),name:t.data.username,emailVerified:!!s.data.email_verified_at,email:s.data.email||''});
  }
  if(op==='teacherPortalResetRequest'){
   const generic={ok:true,mesaj:'Bilgiler eşleşiyorsa e-postana kod yenileme bağlantısı gönderilecek.'};
   const s=await db.from('students').select('id,email,email_verified_at,status').eq('username',String(b.username||'')).maybeSingle();
   if(!s.data?.email_verified_at||s.data.status!=='approved'||s.data.email?.toLowerCase()!==String(b.email||'').trim().toLowerCase())return json(generic);
   const r=await byStudent(s.data.id);if(r?.state!=='approved'||r.branch_status==='other')return json(generic);
   const token=crypto.randomUUID()+crypto.randomUUID(),link=portal+'ogretmen-kod-yenile.html#token='+token;
   const ins=await db.from('teacher_portal_resets').insert({digest:await hash(token),access_id:r.id,version:r.version,expires_at:new Date(Date.now()+3600000).toISOString()});if(ins.error)throw ins.error;
   await queue({student_id:s.data.id,to_email:s.data.email,kind:'kayit',subject:'Diji-Medu · Öğretmen kodunu yenile',html:mailShell('Öğretmen kodunu yenile',`<p><a href="${link}">Yeni giriş kodu belirle</a></p><p>Bağlantı 1 saat geçerlidir ve tek kullanımlıktır. Bu isteği sen yapmadıysan işlem yapmana gerek yok.</p>`),text_body:link});return json(generic);
  }
  if(op==='teacherPortalReset'){
   if(!/^[a-f\d-]{72}$/i.test(String(b.resetToken||''))||!/^\d{6}$/.test(String(b.code||'')))return fail('Geçerli bağlantı ve 6 haneli kod gerekli.');
   const token=await hash(b.resetToken),t=await db.from('teacher_portal_resets').select('access_id').eq('digest',token).is('used_at',null).gt('expires_at',new Date().toISOString()).maybeSingle();
   if(!t.data)return fail('Bağlantı kullanılmış veya süresi dolmuş.');
   const r=await db.from('teacher_portal_access').select('*').eq('id',t.data.access_id).maybeSingle();
   return r.data&&r.data.branch_status!=='other'&&await codeMail(r.data,b.code,token)?json({ok:true,mesaj:'Kodun yenilendi. Yeni kod e-postana da gönderilecek.'}):fail('Bağlantı geçersiz veya erişim kapalı.');
  }
  if(op==='teacherPortalAdminCreate'){
   if(!ownerTeacher(a))return fail('Bu işlem yalnızca teacher yöneticisine açıktır.',403);
   const username=String(b.username||'').trim(),name=String(b.fullName||'').trim(),email=String(b.email||'').trim().toLowerCase(),password=String(b.password||'');
   const mailCheck=await validateRegistrationEmail(email);if(!mailCheck.ok)return fail(mailCheck.message,mailCheck.temporary?503:400);
   if(!/^[A-Za-z0-9çğıöşüÇĞİÖŞÜ._-]{3,20}$/.test(username)||name.length<3||name.length>80||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||email.length>254||password.length<6||password.length>64)return fail('Kullanıcı adı (3–20), ad soyad, geçerli e-posta ve 6–64 karakterli başlangıç şifresi gerekli.');
   const account=await db.from('students').insert({username,full_name:name,email,password_hash:await hashPassword(password),role:'student',status:'approved',email_verification_required:true}).select('id').single();
   if(account.error)return fail(account.error.code==='23505'?'Bu kullanıcı adı veya e-posta zaten kayıtlı.':'Kişisel hesap oluşturulamadı.',account.error.code==='23505'?409:503);
   try{await createSignupCode(account.data.id);}catch(e){return fail('Hesap oluşturuldu ancak panel kurulumu tamamlanamadı. Mevcut hesabı kontrol et.',503);}
   // Reuse the same one-time verification RPC as normal signup. The account
   // stays unverified until the email link is used.
   try{
    const token=crypto.randomUUID()+crypto.randomUUID(),link=portal+'hesap-dogrula.html#token='+encodeURIComponent(token);
    const subject='Diji-Medu · Öğretmen hesabını doğrula';
    const html=mailShell('Öğretmen hesabın hazır',`<p>Merhaba <strong>${escape(username)}</strong>, öğretmen hesabın oluşturuldu.</p><p>E-posta adresini doğrulamak için aşağıdaki düğmeye dokun.</p><p style="text-align:center;margin:28px 0"><a href="${link}" style="display:inline-block;background:#7c3aed;color:white;padding:16px 24px;border-radius:12px;text-decoration:none;font-weight:bold">Hesabımı doğrula</a></p><p>Bağlantı 24 saat geçerlidir ve tek kullanımlıktır. Öğretmen paneli erişimin otomatik açılır. Bu hesabı beklemiyorsan e-postayı yok sayabilirsin.</p>`);
    const text='Merhaba '+username+', öğretmen hesabın oluşturuldu. Hesabını doğrula: '+link+'\nBağlantı 24 saat geçerlidir ve tek kullanımlıktır. Öğretmen paneli erişimin otomatik açılır.';
    const issued=await db.rpc('dm_email_issue',{actor:account.data.id,digest:await hash(token),mail:email,title:subject,html_body:html,plain_body:text});
    if(issued.error||!issued.data)throw new Error('Verification issuance failed');
    // The existing verification retry worker runs every minute and processes
    // unsent dogrulama messages marked for dispatch, with quota/retry handling.
    const scheduled=await db.from('mail_queue').update({error:'Doğrulama gönderimi sırada.',send_after:new Date().toISOString()}).eq('id',issued.data).is('sent_at',null);
    if(scheduled.error)throw scheduled.error;
   }catch(err){return json({ok:true,studentId:account.data.id,mailQueued:false,mesaj:'Kişisel hesap ve başvuru oluşturuldu. Doğrulama e-postası kuyruğa alınamadı; giriş ekranından yeni doğrulama bağlantısı isteyin.'});}
   return json({ok:true,studentId:account.data.id,mailQueued:true,mesaj:'Kişisel hesap oluşturuldu; doğrudan doğrulama bağlantısı e-posta kuyruğuna alındı. Öğretmen erişimi otomatik açılır.'});
  }
  if(op==='teacherPortalList'||op==='teacherPortalDecide'||op==='teacherPortalIssueCode'){
   if(!ownerTeacher(a))return fail('Bu bölüm yalnızca teacher hesabına aittir.',403);
   if(op==='teacherPortalDecide'){
    const before=await db.from('teacher_portal_access').select('id,state').eq('id',String(b.id||'')).maybeSingle();
    if(before.error)return fail('Başvuru kontrol edilemedi.',503);
    const wasApproved=before.data?.state==='approved';
    const decision=String(b.decision||'');
    const r=await db.rpc('dm_teacher_portal_decide',{owner_id:a.teacher_id,grant_id:String(b.id||''),decision});if(r.error)return fail('Karar kaydedilemedi.',409);
    const issuedCode=decision==='approved'?await ensureCode(r.data.studentId,{returnCode:true}):null;
    let approvalMailQueued=false;
    if(decision==='approved'&&!wasApproved){
     const member=await db.from('students').select('email,username,email_verified_at').eq('id',r.data.studentId).maybeSingle();
     if(member.error)return json({ok:true,mailQueued:false,mesaj:'Öğretmen onaylandı ancak bilgilendirme e-postası hazırlanamadı.'});
     const address=String(member.data?.email||'').trim();
     if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)){
      try{
       const content='Öğretmen onayınız tamamlandı! Diji-Medu öğretmen paneliniz artık yönetici tarafından onaylandı. Kayıt sırasında güvenle sakladığınız 6 haneli öğretmen kodunu Öğretmen Girişi ekranında kullanabilirsiniz. Öğretmen araçlarını kullanmak için kişisel e-posta adresinizi de doğrulamış olmanız gerekir. Kodunuzu unuttuysanız Öğretmen Kodumu Unuttum seçeneğiyle yenileyebilirsiniz. Öğrencilerin size bağlanma kodu bundan farklıdır.';
       approvalMailQueued=(await queue({student_id:r.data.studentId,to_email:address,kind:'kayit',subject:'Diji-Medu · Öğretmen onayınız tamamlandı',html:mailShell('Öğretmen onayınız tamamlandı!',`<p>${escape(content)}</p><p><a href="${portal}?ogretmenGiris=1">Öğretmen Girişi</a></p>`),text_body:content+' '+portal+'?ogretmenGiris=1'}))!==false;
      }catch(err){console.error('teacher approval notification queue',err);}
     }
    }
    return json({ok:true,...(issuedCode?{issuedCode}:{}),mailQueued:!!issuedCode||approvalMailQueued,approvalMailQueued});
   }
   if(op==='teacherPortalIssueCode'){
    const r=await db.from('teacher_portal_access').select('*,students!student_id(email_verified_at)').eq('id',String(b.id||'')).maybeSingle();
    if(r.error)throw r.error;
    if(!r.data||r.data.state!=='approved'||r.data.branch_status==='other')return fail('Öğretmen onaylı değil.',403);
    if(!r.data.students?.email_verified_at)return fail('Öğretmen e-posta adresini doğrulamalı.',409);
    const code=randomCode(),queued=await codeMail(r.data,code);
    return queued?json({ok:true,issuedCode:code,mailQueued:true}):fail('Kod oluşturulamadı; tekrar deneyebilirsin.',409);
   }
   const r=await db.from('teacher_portal_access').select('id,teacher_id,state,branch_status,branch_declared_at,branch_review_required,requested_at,code_sent_at,code_digest,student_id,students!student_id(username,full_name,email,email_verified_at,school,phone)').not('student_id','is',null).order('requested_at',{ascending:false});if(r.error)throw r.error;
   const legacy=await db.from('teachers').select('id,username,full_name,email,school,phone,active').eq('is_admin',false);if(legacy.error)throw legacy.error;
   const teacherIds=new Set((r.data||[]).map(row=>row.teacher_id).filter(Boolean));
   const missing=(legacy.data||[]).filter(t=>!teacherIds.has(t.id)).map(({id,active,...students})=>({id,state:'legacy',branch_status:'pending',branch_review_required:true,legacyOnly:true,students,codeReady:false}));
   return json({ok:true,items:[...(r.data||[]).map(({code_digest,...row})=>({...row,codeReady:!!code_digest})),...missing]});
  }
  if(op==='teacherPortalApply'||op==='teacherPortalStatus'){
   if(a?.role!=='student'||!a.student_id||a.teacher_portal_access_id)return fail('Kişisel hesabına giriş yap.',401);
   const id=a.student_id;
   let r=await byStudent(id);
   if(op==='teacherPortalStatus'&&r?.state==='pending'&&(r.branch_declared_at||r.code_digest))r=await activateApplication(r);
   const state=r?.state||'none';
   // A rejected/withdrawn application without a linked teacher is not a teacher membership.
   // Keep the application history intact and do not offer branch verification or panel shortcuts.
   if(r&&!r.teacher_id&&['rejected','revoked'].includes(state))return json({ok:true,state,teacherAccount:false,offer:false,codeSent:false});
   if(r?.branch_status==='other')return op==='teacherPortalStatus'?json({ok:true,state,teacherAccount:false,offer:false,...branchInfo(r)}):fail('Branş beyanını yalnızca yönetici değiştirebilir.',403);
   if(r&&op==='teacherPortalStatus'&&!branchAllowed(r))return json({ok:true,state,teacherAccount:true,offer:false,codeReady:!!r.code_digest,...branchInfo(r)});
   if(state==='approved'){
    const issued=!b.offerOnly&&!r.code_digest&&await ensureCode(id,{returnCode:true});
    return json({ok:true,state,teacherAccount:true,...branchInfo(r),codeReady:!!(r.code_digest||issued),codeSent:!!(r.code_sent_at||issued)});
   }
   if(!['none','pending'].includes(state))return json({ok:true,state,teacherAccount:!!r,...(r?branchInfo(r):{}),codeSent:false});
   const progress=await applicationProgress(id);
   const offer=progress!=='confirmed'&&(progress==='interested'||state==='pending');
   if(progress==='confirmed'&&state==='pending'||op==='teacherPortalStatus'&&b.offerOnly&&!offer)return json({ok:true,state,offer:false,teacherAccount:!!r||progress!=='none',...(r?branchInfo(r):{}),codeReady:!!r?.code_digest});
   const member=await db.from('students').select('school,phone').eq('id',id).eq('status','approved').maybeSingle();
   if(member.error)throw member.error;
   if(!member.data)return fail('Kişisel hesabına giriş yap.',401);
   const [first,second,...rest]=String(member.data.school||'').split(' · ');
   const storedSchool=rest.length?{city:first,district:second,school:rest.join(' · ')}:{city:'',district:'',school:first};
   if(op==='teacherPortalStatus')return json({ok:true,state,offer,teacherAccount:!!r||progress!=='none',...(r?branchInfo(r):{}),codeReady:!!r?.code_digest,school:storedSchool,hasPhone:!!member.data.phone});
   if(b.confirm!==true||b.englishTeacher!==true)return fail('İngilizce öğretmeni olduğunu ve başvurunu onayla.');
   const field=(value,max)=>typeof value==='string'?value.replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,max):'';
   const city=field(b.city??storedSchool.city,40),district=field(b.district??storedSchool.district,60),school=field(b.school??storedSchool.school,120);
   if(!city||!district||!school)return fail('İl, ilçe ve okul adını yaz.');
   let phone=member.data.phone;
   if(!phone){
    const digits=String(b.phone||'').replace(/\D/g,'');
    if(!/^(?:0|90)?5\d{9}$/.test(digits))return fail('Geçerli bir telefon numarası yaz (05XX XXX XX XX).');
    phone='0'+digits.slice(-10);
   }
   const location=[city,district,school].join(' · ');
   if(location!==member.data.school||phone!==member.data.phone){
    const update=await db.from('students').update({school:location,phone}).eq('id',id).eq('status','approved');
    if(update.error)throw update.error;
   }
   await this.apply(id);
   const declaration=await db.rpc('dm_teacher_branch_declare',{p_student:id,p_grant:null,p_admin:null,p_choice:'english'});if(declaration.error)throw declaration.error;
   const activated=await activateApplication(await byStudent(id));
   return json({ok:true,state:activated?.state||'pending',codeSent:!!activated?.code_sent_at,offer:false});
  }
  const r=await grant(a);if(!r)return fail('Kodla öğretmen girişi gerekli.',403);
  if(!r.student_id&&!ownerTeacher(a))return fail('Yönetici erişimi gerekli.',403);
  if(op==='teacherPortalChangeCode'&&!r.student_id){
   if(!/^\d{8}$/.test(String(b.code||''))||r.code_digest!=='owner:'+await hash(r.id+'|teacher-portal-owner|'+b.currentCode))return fail('Mevcut kod ve 8 haneli yeni kod gerekli.',403);
   if(b.code===b.currentCode)return fail('Yeni kod farklı olmalı.');
   const saved=await db.from('teacher_portal_access').update({code_digest:'owner:'+await hash(r.id+'|teacher-portal-owner|'+b.code),version:r.version+1}).eq('id',r.id).eq('version',r.version).select('id');
   if(saved.error||!saved.data?.length)return fail('Kod değiştirilemedi.',409);return json({ok:true});
  }
  if(op==='teacherPortalChangeCode'){
   if(!/^\d{6}$/.test(String(b.code||''))||!/^\d{6}$/.test(String(b.currentCode||''))||await digest(b.currentCode)!==r.code_digest)return fail('Mevcut kod ve 6 haneli yeni kod gerekli.',403);
   if(b.code===b.currentCode)return fail('Yeni kod mevcut koddan farklı olmalı.');
   return await codeMail(r,b.code)?json({ok:true,mesaj:'Kodun değiştirildi. Yeni kodla tekrar giriş yap.'}):fail('Kod değiştirilemedi.',409);
  }
  if(op==='teacherPortalEmailStatus'){
   if(!r.student_id||isDemoTeacherGrant(r))return json({ok:true,emailVerified:true,email:''});
   const st=await db.from('students').select('email,email_verified_at').eq('id',r.student_id).maybeSingle();
   if(st.error)throw st.error;
   return json({ok:true,emailVerified:!!st.data?.email_verified_at,email:st.data?.email||''});
  }
  if(op==='teacherPortalEmailResend'){
   if(!r.student_id||isDemoTeacherGrant(r))return json({ok:true,verified:true,mesaj:'E-posta adresin zaten doğrulanmış.'});
   const st=await db.from('students').select('id,username,email,email_verified_at').eq('id',r.student_id).maybeSingle();
   if(st.error)throw st.error;
   if(st.data?.email_verified_at)return json({ok:true,verified:true,mesaj:'E-posta adresin zaten doğrulanmış.'});
   if(!st.data?.email||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(st.data.email))return fail('Kayıtlı geçerli bir e-posta adresi bulunamadı.');
   if(typeof d.welcome!=='function')return fail('Doğrulama e-postası gönderici hazır değil.',503);
   try{await d.welcome(st.data);return json({ok:true,mesaj:'Doğrulama bağlantısı e-posta kuyruğuna alındı. Gelen kutusunu ve spam klasörünü kontrol et.'});}catch(e){return fail(String(e?.message||'Doğrulama e-postası gönderilemedi.'),429);}
  }
  if(op==='teacherPortalAppearance'){
   if(!r.student_id)return json({ok:true,appearance:null,emailVerified:true});
   // Personal avatar only. Never grant the preview student access to the teacher's wallet or learning data.
   const [record,st]=await Promise.all([
    db.from('extra_data').select('value').eq('student_id',r.student_id).eq('key_name','yo').maybeSingle(),
    db.from('students').select('email,email_verified_at').eq('id',r.student_id).maybeSingle()
   ]);
   if(record.error)throw record.error;
   if(st.error)throw st.error;
   let profile=record.data?.value||{};
   if(typeof profile==='string'){try{profile=JSON.parse(profile);}catch{profile={};}}
   if(!profile||typeof profile!=='object'||Array.isArray(profile))profile={};
   const emailVerified=isDemoTeacherGrant(r)||!!st.data?.email_verified_at;
   if(b.save!==true)return json({ok:true,appearance:profile.karakter||null,emailVerified,email:st.data?.email||''});
   const incoming=b.appearance;
   if(!incoming||typeof incoming!=='object'||Array.isArray(incoming)||!['k','e'].includes(incoming.cins)||!incoming.s||typeof incoming.s!=='object'||Array.isArray(incoming.s)||JSON.stringify(incoming.s).length>4000)return fail('Geçerli karakter seçimi gerekli.',400);
   const safe={};for(const [key,val] of Object.entries(incoming.s)){if(!/^[a-zA-Z0-9_-]{1,40}$/.test(key))continue;if(typeof val==='string'&&val.length<=120)safe[key]=val;}
   const old=profile.karakter&&typeof profile.karakter==='object'?profile.karakter:{};
   profile.karakter={...old,cins:incoming.cins,s:{...(old.s||{}),...safe}};
   const up=await db.from('extra_data').upsert({student_id:r.student_id,key_name:'yo',value:profile,updated_at:new Date().toISOString()},{onConflict:'student_id,key_name'});
   if(up.error)throw up.error;
   return json({ok:true,appearance:profile.karakter});
  }
  if(op==='teacherPortalSyncStudents'){
   const code=String(b.code||'').trim().toUpperCase();
   if(!/^[A-Z0-9]{1,10}$/.test(code))return fail('Geçerli öğretmen bağlantı kodunu gir.',400);
   const teacher=await db.from('teachers').select('id,invite_code,active').eq('id',r.teacher_id).maybeSingle();
   if(teacher.error)throw teacher.error;
   if(!teacher.data?.active||String(teacher.data.invite_code||'').toUpperCase()!==code)return fail('Bu kod giriş yaptığın öğretmen hesabına ait değil.',403);
   const linked=await memberStudents(db.from('students').select('id')).eq('teacher_id',r.teacher_id).eq('role','student').eq('status','approved').is('frozen_at',null);
   if(linked.error)throw linked.error;
   return json({ok:true,count:(linked.data||[]).length});
  }
  if(op==='teacherPortalStudentReport'){
   const sid=String(b.studentId||'');
   if(!/^[a-f0-9-]{36}$/i.test(sid))return fail('Geçerli öğrenci seç.',400);
   const student=await memberStudents(db.from('students').select('id,username,full_name,class_no,teacher_id,xp,points,streak')).eq('id',sid).eq('teacher_id',r.teacher_id).eq('status','approved').is('frozen_at',null).maybeSingle();
   if(student.error)throw student.error;if(!student.data)return fail('Öğrenci sana bağlı değil.',403);
   const [reports,games,progress]=await Promise.all([
    db.from('teacher_reports').select('report_date,reading_score,writing_score,vocabulary_score,speaking_score,grammar_score,genel_score,exam_score').eq('student_id',sid).order('report_date',{ascending:false}).limit(30),
    db.from('game_scores').select('game_key,score,correct_count,wrong_count,played_on').eq('student_id',sid).order('played_on',{ascending:false}).limit(100),
    db.from('extra_data').select('totalXp:value->totalXp').eq('key_name','yo').eq('student_id',sid).maybeSingle()
   ]);
   if(reports.error)throw reports.error;if(games.error)throw games.error;if(progress.error)throw progress.error;
   const totals=(games.data||[]).reduce((o,g)=>({plays:o.plays+1,correct:o.correct+Number(g.correct_count||0),wrong:o.wrong+Number(g.wrong_count||0)}),{plays:0,correct:0,wrong:0});
   return json({ok:true,student:{username:student.data.username,fullName:student.data.full_name,classNo:student.data.class_no,xp:profileXp(progress.data?.totalXp,student.data.xp),points:student.data.points,streak:student.data.streak},totals,reports:reports.data||[]});
  }

  if(['teacherPortalClassAnalytics','teacherPortalAnnouncement','teacherPortalRubric','teacherPortalPerformance','teacherPortalStudentContact','teacherPortalAssignment'].includes(op)){
   const pupils=await memberStudents(db.from('students').select('id,username,full_name,class_no,branch,email,phone,points,xp,email_verified_at')).eq('teacher_id',r.teacher_id).eq('status','approved').is('frozen_at',null);
   if(pupils.error)throw pupils.error;
   const all=pupils.data||[],sid=String(b.studentId||''),pupil=all.find(x=>x.id===sid);
   if(op==='teacherPortalStudentContact'){
    if(!pupil)return fail('Bağlı öğrenciyi seç.',403);
    if(b.save!==true)return json({ok:true,student:{username:pupil.username,email:pupil.email||'',phone:pupil.phone||'',verified:!!pupil.email_verified_at}});
    const phone=String(b.phone??'').replace(/\D/g,'');
    if(phone&& !/^(05\d{9}|5\d{9})$/.test(phone))return fail('Telefon 05XX XXX XX XX biçiminde olmalı.');
    // Do not allow a teacher portal code to reset a minor's login or verified email.
    const update=await db.from('students').update({phone:phone?(phone.length===10?'0'+phone:phone):null}).eq('id',sid).eq('teacher_id',r.teacher_id);
    if(update.error)throw update.error;
    return json({ok:true,mesaj:'Telefon güncellendi. E-posta ve şifre için öğrenci hesap doğrulaması gerekir.'});
   }
   if(op==='teacherPortalPerformance'){
    if(!pupil)return fail('Bağlı öğrenciyi seç.',403);
    const delta=Number(b.delta);
    if(![0.3,-2].includes(delta))return fail('Geçerli puan işlemi seç.',400);
    const next=Math.max(0,Math.min(100,Math.round((Number(pupil.points||0)+delta)*10)/10));
    const up=await db.from('students').update({points:next}).eq('id',sid).eq('teacher_id',r.teacher_id);
    if(up.error)throw up.error;
    const history=await db.from('points_transactions').insert({student_id:sid,change_amount:next-Number(pupil.points||0),balance_after:next,reason:'Ders içi performans'});
    if(history.error)throw history.error;
    return json({ok:true,points:next});
   }
   if(op==='teacherPortalRubric'){
    if(!pupil)return fail('Bağlı öğrenciyi seç.',403);
    const scores=['reading_score','writing_score','vocabulary_score','speaking_score','grammar_score'].map(k=>Number(b[k]));
    if(scores.some(v=>!Number.isFinite(v)||v<0||v>100))return fail('Rubrik puanları 0–100 olmalı.');
    const average=Math.round(scores.reduce((a,v)=>a+v,0)/5);
    const record={student_id:sid,teacher_id:r.teacher_id,report_date:new Date().toISOString().slice(0,10),reading_score:scores[0],writing_score:scores[1],vocabulary_score:scores[2],speaking_score:scores[3],grammar_score:scores[4],genel_score:average};
    const previous=await db.from('teacher_reports').select('id').eq('student_id',sid).eq('report_date',record.report_date).maybeSingle();
    if(previous.error)throw previous.error;
    const saved=previous.data?await db.from('teacher_reports').update(record).eq('id',previous.data.id):await db.from('teacher_reports').insert(record);
    if(saved.error)throw saved.error;
    return json({ok:true,average});
   }
   // Resolve a classroom only from the authenticated teacher's own created classes.
   // Never use a client-supplied class number, branch or arbitrary student list as authority.
   if(op==='teacherPortalAssignment'||op==='teacherPortalAnnouncement'){
    const classId=String(b.classId||''),studentId=String(b.studentId||'');
    if(!/^[a-f0-9-]{36}$/i.test(classId))return fail('Önce kendi oluşturduğun sınıfı seç.',400);
    const c=await db.from('dm_teacher_classes').select('id,class_no,branch').eq('id',classId).eq('teacher_id',r.teacher_id).is('archived_at',null).maybeSingle();
    if(c.error)throw c.error;
    if(!c.data)return fail('Bu sınıf sana ait değil veya arşivlenmiş.',403);
    const recipients=all.filter(x=>x.class_no===c.data.class_no&&String(x.branch||'').trim().toLocaleLowerCase('tr')===String(c.data.branch||'').trim().toLocaleLowerCase('tr'));
    if(!recipients.length)return fail('Bu sınıfta kayıtlı öğrenci yok.',400);
    if(op==='teacherPortalAssignment'){
     if(studentId)return fail('Ödevleri yalnızca kendi sınıfına gönder.',400);
     const targeted=b.kind==='worksheetSelected';
     const ids=targeted?worksheetRecipients(b.recipientIds,recipients):null;
     if(targeted&&!ids||!targeted&&b.recipientIds!==undefined)return fail('Seçili öğrencileri kontrol et. Sınıf listesi değişmiş olabilir.',403);
     const request=targeted?{...b,kind:'worksheet'}:b;
     if(b.kind==='lessonBook'){
      const level=String(b.level||''),category=String(b.category||''),topics=Array.isArray(b.topics)?[...new Set(b.topics)]:[];
      if(!['A1','A2','B1','B2'].includes(level)||!['grammar','vocab','comm','pron'].includes(category)||!topics.length||topics.length>100||topics.some(t=>typeof t!=='string'||!t.trim()||t.length>160))return fail('Geçerli konuları seç.',400);
      const due=String(b.dueDate||''),note=String(b.note||'').trim().slice(0,300);
      if(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due))return fail('Geçerli bitiş tarihi gir.',400);
      const source=await db.from('lesson_topics').select('topic_name').eq('active',true).eq('level',level).eq('category',category).in('topic_name',topics);
      if(source.error)throw source.error;
      if((source.data||[]).length!==topics.length)return fail('Bazı ders konuları artık yayında değil.',400);
      const rows=topics.map(topic=>({teacher_id:r.teacher_id,class_no:c.data.class_no,branch:c.data.branch,kind:'ders',title:topic,payload:{seviye:level,kategori:category,konu:topic,lessonBook:true,assignedStudentIds:recipients.map(student=>student.id)},due_date:due||null,note,active:true}));
      const saved=await db.from('assignments').insert(rows).select('id');if(saved.error)throw saved.error;
      return json({ok:true,count:saved.data.length,studentCount:recipients.length});
     }
     if(request.kind==='worksheet'&&Number(b.grade)!==Number(c.data.class_no))return fail('Çalışma kâğıdı için uygun sınıfı seç.',403);
     if(request.kind==='listenPick'&&Number(b.grade)!==Number(c.data.class_no))return fail('Dinle ve Seç için uygun sınıfı seç.',403);
     let assignmentError='';
     const assignment=contentAssignment(request,message=>{assignmentError=message;});
     if(!assignment)return fail(assignmentError||(request.kind==='listenPick'?'Dinle ve Seç ödevinin ses veya görselleri geçersiz.':'Geçerli bir konu anlatımı, hikâye veya diyalog seç.'),400);
     if(ids)assignment.payload.recipientIds=ids;
     assignment.payload.assignedStudentIds=ids??recipients.map(student=>student.id);
     if(request.kind==='worksheet'&&typeof b.topic==='string'&&b.topic.trim())assignment.title=b.topic.trim().slice(0,90)+' · Çalışma Kâğıdı';
     const due=String(b.dueDate||''),note=String(b.note||'').trim().slice(0,500);
     if(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due))return fail('Geçerli bitiş tarihi gir.',400);
     const saved=await db.from('assignments').insert({teacher_id:r.teacher_id,class_no:c.data.class_no,branch:c.data.branch,...assignment,due_date:due||null,note,active:true}).select('id').single();
     if(saved.error)throw saved.error;
     return json({ok:true,id:saved.data.id,studentCount:ids?.length??recipients.length,classNo:c.data.class_no,branch:c.data.branch});
    }
    if(studentId&&!recipients.some(x=>x.id===studentId))return fail('Bu öğrenci seçilen sınıfta değil.',403);
    const title=String(b.title||'').trim(),message=String(b.message||'').trim();
    if(title.length<3||title.length>120||message.length<3||message.length>2000)return fail('Başlık 3–120, duyuru 3–2000 karakter olmalı.',400);
    const pupil=studentId?recipients.find(x=>x.id===studentId):null;
    const imageLink=String(b.imageLink||'').trim(),theme=String(b.theme||'mavi'),limit=Number(b.displayLimit??3);
    if(imageLink&&(!/^https:\/\/[^\s]+$/i.test(imageLink)||imageLink.length>1000))return fail('Geçerli HTTPS görsel bağlantısı gir.',400);
    if(!['mavi','yesil','mor','turuncu','kirmizi'].includes(theme)||![0,1,2,3,5,10].includes(limit))return fail('Geçerli duyuru gösterim ayarı seç.',400);
    const saved=await db.from('announcements').insert({title,message,target_type:pupil?'secili':'sube',target_list:pupil?[pupil.username]:[c.data.class_no+'|'+String(c.data.branch||'').trim()],active:true,teacher_id:r.teacher_id,image_link:imageLink||null,theme,display_limit:limit});
    if(saved.error)throw saved.error;
    return json({ok:true,studentCount:pupil?1:recipients.length});
   }
   const classId=String(b.classId||'');
   if(!/^[a-f0-9-]{36}$/i.test(classId))return fail('Kendi oluşturduğun sınıfı seç.',400);
   const owned=await db.from('dm_teacher_classes').select('id,class_no,branch').eq('id',classId).eq('teacher_id',r.teacher_id).is('archived_at',null).maybeSingle();
   if(owned.error)throw owned.error;
   if(!owned.data)return fail('Bu sınıf sana ait değil.',403);
   const selected=all.filter(p=>Number(p.class_no)===Number(owned.data.class_no)&&String(p.branch||'').trim().toLocaleLowerCase('tr')===String(owned.data.branch||'').trim().toLocaleLowerCase('tr'));
   const ids=selected.map(p=>p.id),since=new Date(Date.now()-7*86400000).toISOString();
   if(!ids.length)return json({ok:true,students:[],inactive:[],summary:{plays:0,correct:0,wrong:0,averageXp:0},rubrics:[]});
   const [games,reports,progress]=await Promise.all([
    db.from('game_scores').select('student_id,game_key,correct_count,wrong_count,played_on').in('student_id',ids).gte('played_on',since).limit(1000),
    db.from('teacher_reports').select('student_id,report_date,reading_score,writing_score,vocabulary_score,speaking_score,grammar_score,genel_score,exam_score').in('student_id',ids).order('report_date',{ascending:false}).limit(500),
    db.from('extra_data').select('student_id,totalXp:value->totalXp').eq('key_name','yo').in('student_id',ids)
   ]);
   if(games.error)throw games.error;if(reports.error)throw reports.error;if(progress.error)throw progress.error;
   const xpByStudent=new Map((progress.data||[]).map(row=>[row.student_id,row.totalXp]));
   const students=selected.map(p=>({id:p.id,name:p.full_name||p.username,xp:profileXp(xpByStudent.get(p.id),p.xp),points:p.points,plays:(games.data||[]).filter(g=>g.student_id===p.id).length,email:p.email||'',phone:p.phone||''}));
   const rows=games.data||[],active=new Set(rows.map(g=>g.student_id)),wrongByGame={};
   for(const g of rows){const key=String(g.game_key||'Bilinmeyen oyun').slice(0,60);wrongByGame[key]=(wrongByGame[key]||0)+Number(g.wrong_count||0);}
   const summary={plays:rows.length,correct:rows.reduce((n,g)=>n+Number(g.correct_count||0),0),wrong:rows.reduce((n,g)=>n+Number(g.wrong_count||0),0),averageXp:Math.round(students.reduce((n,x)=>n+x.xp,0)/students.length),wrongByGame:Object.entries(wrongByGame).sort((a,b)=>b[1]-a[1]).slice(0,8)};
   return json({ok:true,students,inactive:selected.filter(p=>!active.has(p.id)).map(p=>p.full_name||p.username),summary,rubrics:reports.data||[]});
  }
  if(op==='teacherPortalStudents'){
   let query=memberStudents(db.from('students').select('id,username,full_name,class_no')).eq('role','student').eq('status','approved').is('frozen_at',null);if(!ownerTeacher(a))query=query.eq('teacher_id',r.teacher_id);const out=await query.order('username');if(out.error)throw out.error;
   const guests=await db.from('teacher_portal_guests').select('student_id').eq('access_id',r.id);if(guests.error)throw guests.error;const ids=new Set((guests.data||[]).map(x=>x.student_id));return json({ok:true,items:out.data.filter(s=>!ids.has(s.id))});
  }
  if(op==='teacherPortalParticipant'){
   let sid=b.studentId;const self=b.self===true;let selfName='';if(self){const owner=await db.from('teachers').select('username').eq('id',r.teacher_id).maybeSingle();if(owner.error)throw owner.error;selfName=String(owner.data?.username||'Öğretmen').slice(0,32);if(selfName.length<3)selfName='Öğretmen '+selfName;}
   if(self||b.preview===true||b.guestName){
    const alias=self?selfName:b.preview===true?'Önizleme':String(b.guestName||'').trim().replace(/\s+/g,' ');
    if([...alias].length<3)return fail('En az 3 harf girin.');if(!/^[\p{L}\p{N} ._-]{3,32}$/u.test(alias))return fail('İsim 3–32 karakter olmalı; harf ve rakam kullan.');
    const result=await db.rpc('dm_teacher_portal_guest',{grant_id:r.id,guest_alias:alias,is_preview:self||b.preview===true,secret_hash:await hashPassword(crypto.randomUUID())});if(result.error)throw result.error;sid=result.data;
   }
   const pupil=await db.from('students').select('id,username,status,teacher_id,frozen_at,profile').eq('id',String(sid||'')).maybeSingle();
   if(!self&&!b.guestName&&b.preview!==true&&isClassroomGuest(pupil.data))return fail('Misafir adını oyun için yeniden gir.',403);
   if(!pupil.data||pupil.data.status!=='approved'||pupil.data.frozen_at||(!ownerTeacher(a)&&pupil.data.teacher_id!==r.teacher_id))return fail('Yalnızca sana bağlı öğrencileri seçebilirsin.',403);
   return json({ok:true,token:await session(r,'student',pupil.data.id),name:pupil.data.username,preview:self||b.preview===true,self,displayName:self?selfName:undefined});
  }
  return fail('İşlem desteklenmiyor.');
 }};
}
