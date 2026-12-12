/* Account-scoped announcement inbox. Classroom preview is never a recipient. */
export const canManageAnnouncements = a => a?.role === 'teacher' && !!a.teacher_id &&
 a.ogretmenKullanici === 'teacher' && a.yonetici === true && a.session_scope !== 'smartboard';
const teachersOnly = 'teachers_only';
const studentsOnly = 'students_only';
const allTargets = ['all','herkes','tumogrenciler'];
const normalize=v=>String(v||'').trim().toLocaleLowerCase('tr');
export function announcementTargets(row,recipient,admins){
 if(!row.active)return false;
 const globalAuthor=!row.teacher_id||admins.has(row.teacher_id);
 const all=allTargets.includes(row.target_type);
 if(recipient.role==='teacher')return globalAuthor&&(all||row.target_type===teachersOnly);
 if(row.target_type===teachersOnly)return false;
 if(row.target_type===studentsOnly)return globalAuthor&&!!recipient.student;
 const s=recipient.student;
 if(!s||!globalAuthor&&row.teacher_id!==s.teacher_id)return false;
 const list=(Array.isArray(row.target_list)?row.target_list:[]).map(normalize);
 if(all||row.target_type==='ogretmen')return true;
 if(row.target_type==='sinif')return list.includes(normalize(s.class_no));
 if(row.target_type==='sube')return list.includes(normalize(`${s.class_no||''}|${s.branch||''}`));
 return row.target_type==='secili'&&list.includes(normalize(s.username));
}
const managementOps = ['duyuruListesiGetir','duyuruEkle','duyuruAktifPasif','duyuruSil'];
async function manage(db,json,op,body,a,method){
 const fail=(message,status)=>json({status:'error',message},status);
 if(!canManageAnnouncements(a))return fail('Duyuru yönetimi için teacher yönetici hesabı gerekli.',403);
 if(op==='duyuruListesiGetir'){
  const result=await db.from('announcements').select('id,title,message,target_type,display_limit,theme,active,created_at,image_link').order('created_at',{ascending:false}).order('id');
  if(result.error)return fail('Duyurular alınamadı.',503);
  return json((result.data||[]).map(d=>({
   id:d.id,baslik:d.title,mesaj:d.message,hedefTipi:allTargets.includes(d.target_type)?'herkes':d.target_type,
   gosterimSinir:d.display_limit||0,tema:d.theme||'mavi',aktif:d.active?'evet':'hayir',tarih:d.created_at,gorselLink:d.image_link||''
  })));
 }
 if(method!=='POST')return fail('POST gerekli.',405);
 if(op==='duyuruEkle'){
  const title=String(body.baslik||'').replace(/[<>]/g,'').trim();
  const message=String(body.mesaj||'').replace(/[<>]/g,'').trim();
  if(!title||title.length>120||!message||message.length>2000)return fail('Başlık ve mesajı karakter sınırlarına uygun gir.',400);
  const requested=String(body.hedefTipi||'all');
  const target=allTargets.includes(requested)?'all':requested;
  if(!['all',teachersOnly,studentsOnly,'sinif','sube','secili'].includes(target))return fail('Geçerli bir alıcı seç.',400);
  const scoped=['sinif','sube','secili'].includes(target);
  const list=scoped&&Array.isArray(body.hedefListesi)
   ? [...new Set(body.hedefListesi.filter(v=>typeof v==='string').map(v=>v.trim()).filter(Boolean))] : [];
  if(scoped&&(!list.length||list.length>500||list.some(v=>v.length>120)))return fail('Geçerli bir alıcı listesi seç.',400);
  const image=String(body.gorselLink||'').trim(),theme=String(body.tema||'mavi'),limit=Number(body.gosterimSinir??1);
  if(image&&(!/^https?:\/\/[^\s<>"']+$/i.test(image)||image.length>2048))return fail('Geçerli bir görsel bağlantısı gir.',400);
  if(!['mavi','yesil','mor','turuncu','kirmizi'].includes(theme)||![0,1,2,3,5,10].includes(limit))return fail('Geçerli bir gösterim ayarı seç.',400);
  const result=await db.from('announcements').insert({
   title,message,image_link:image||null,target_type:target,target_list:list,display_limit:limit||null,
   theme,active:true,teacher_id:a.teacher_id
  });
  return result.error?fail('Duyuru kaydedilemedi.',503):json({status:'success'});
 }
 const id=String(body.duyuruId||'');
 if(!id)return fail('Duyuru seç.',400);
 const table=db.from('announcements');
 const query=op==='duyuruSil'?table.delete():table.update({active:body.durum===true||body.durum==='evet'});
 const result=await query.eq('id',id);
 return result.error?fail('Duyuru güncellenemedi.',503):json({status:'success'});
}
export function announcementsAPI(db,json){return {async handle(op,body,a,method){
 if(managementOps.includes(op))return manage(db,json,op,body,a,method);
 if(!['announcementInbox','announcementRead'].includes(op))return null;
 if(method!=='POST')return json({ok:false,mesaj:'POST gerekli.'},405);
 if(!a||!['student','teacher'].includes(a.role))return json({ok:false,mesaj:'Oturum gerekli.'},401);
 if(a.role==='student'&&a.teacher_portal_access_id)return json({ok:false,mesaj:'Kişisel hesap gerekli.'},403);
 let recipient={role:a.role};
 if(a.role==='student'){
  const s=await db.from('students').select('id,username,class_no,branch,teacher_id').eq('id',a.student_id).maybeSingle();
  if(s.error)return json({ok:false,mesaj:'Duyuru alıcısı doğrulanamadı.'},503);
  if(!s.data)return json({ok:false,mesaj:'Hesap bulunamadı.'},403);
  recipient.student=s.data;
 }else if(!a.teacher_id)return json({ok:false,mesaj:'Öğretmen oturumu gerekli.'},403);
 const [notices,owners]=await Promise.all([
  db.from('announcements').select('*').eq('active',true).order('created_at',{ascending:false}).order('id'),
  db.from('teachers').select('id').eq('is_admin',true).eq('active',true)
 ]);
 if(notices.error||owners.error)return json({ok:false,mesaj:'Duyurular alınamadı.'},503);
 const admins=new Set((owners.data||[]).map(x=>x.id));
 const eligible=(notices.data||[]).filter(x=>announcementTargets(x,recipient,admins));
 if(op==='announcementRead'){
  const id=String(body.id||'');
  if(!eligible.some(x=>x.id===id))return json({ok:false,mesaj:'Duyuru bulunamadı.'},404);
  let r;
  if(a.role==='student')r=await db.from('announcement_reads').upsert({announcement_id:id,student_id:a.student_id,seen_at:new Date().toISOString()},{onConflict:'announcement_id,student_id'});
  else{
   const old=await db.from('audit_logs').select('id').eq('actor_role','teacher').eq('actor_id',a.teacher_id).eq('operation','announcementRead').eq('target',id).limit(1);
   if(old.error)return json({ok:false,mesaj:'Duyuru kaydedilemedi.'},503);
   r=old.data?.length?{}:await db.from('audit_logs').insert({actor_role:'teacher',actor_id:a.teacher_id,operation:'announcementRead',target:id,payload:{}});
  }
  return r.error?json({ok:false,mesaj:'Duyuru kaydedilemedi.'},503):json({ok:true});
 }
 const read=a.role==='student'
  ?await db.from('announcement_reads').select('announcement_id').eq('student_id',a.student_id)
  :await db.from('audit_logs').select('target').eq('actor_role','teacher').eq('actor_id',a.teacher_id).eq('operation','announcementRead');
 if(read.error)return json({ok:false,mesaj:'Okunma bilgisi alınamadı.'},503);
 const seen=new Set((read.data||[]).map(x=>x.announcement_id||x.target));
 return json({ok:true,liste:eligible.filter(x=>!seen.has(x.id)).map(x=>({id:x.id,baslik:x.title,mesaj:x.message,tema:x.theme||'mavi',gorselLink:x.image_link||'',tarih:x.created_at}))});
}};}
