import { memberStudents } from './classroom-identity.mjs';

export function adminStudentsAPI(db: any, json: any, hashPassword: any, security: any = {}) {
  const allowed = (a: any) => !!a && a.role === 'teacher' && a.yonetici === true && a.ogretmenKullanici === 'teacher';
  const fields = 'id,username,full_name,school,class_no,branch,status,updated_at';
  const escapeLike = (v: string) => v.replace(/[\\%_]/g, '\\$&');
  return { allowed, async handle(op: string, body: any, q: URLSearchParams, a: any, method: string) {
    if (op === 'ogretmenOgrenciOlustur') {
      if (!a || a.role !== 'teacher' || !a.teacher_id) return json({ok:false,mesaj:'Öğretmen oturumu gerekli.'},403);
      if (method !== 'POST') return json({ok:false,mesaj:'POST gerekli.'},405);
      if (!Array.isArray(body.ogrenciler) || body.ogrenciler.length<1 || body.ogrenciler.length>50) return json({ok:false,mesaj:'Bir istekte 1–50 öğrenci eklenebilir.'},400);
      const rows:any[] = [], seen = new Set<string>();
      for (const [i,x] of body.ogrenciler.entries()) {
        const username=String(x.kullanici||'').trim(), password=String(x.sifre||''), classNo=Number(x.sinif);
        /* [v5.0] Herkese görünen kullanıcı adı takma ad olmalı: boşluksuz, 3-20 karakter */
        if (!/^[A-Za-z0-9çğıöşüÇĞİÖŞÜ._-]{3,20}$/.test(username)) return json({ok:false,mesaj:`${i+1}. satır: kullanıcı adı takma ad olmalı (3-20 karakter, boşluksuz; harf, rakam, nokta, alt çizgi, tire). Öğrencinin gerçek adını yazma.`},400);
        const branch=String(x.sube||'').trim().toLocaleUpperCase('tr'), school=String(x.okul||'').trim();
        if (username.length<3 || username.length>50 || /[<>\x00-\x1f]/.test(username) || seen.has(username.toLowerCase()) || password.length<6 || password.length>64 || !Number.isInteger(classNo) || classNo<1 || classNo>8 || !branch || branch.length>10 || /[<>\x00-\x1f]/.test(branch) || (school && school.length<3) || school.length>120 || /[<>\x00-\x1f]/.test(school)) return json({ok:false,mesaj:`${i+1}. satır geçersiz: kullanıcı 3–50, şifre 6–64 karakter; sınıf 1–8 ve şube gerekli. Aynı kullanıcı iki kez eklenemez.`},400);
        seen.add(username.toLowerCase()); rows.push({username,password_hash:await hashPassword(password),class_no:classNo,branch,school:school||null});
      }
      const r=await db.rpc('teacher_students_create',{p_actor:a.teacher_id,p_rows:rows});
      if (r.error) return json({ok:false,mesaj:r.error.code==='23505'?'Bir kullanıcı adı zaten kayıtlı. Bu gruptaki öğrenciler eklenmedi; adları kontrol et.':'Öğrenciler eklenemedi.'},r.error.code==='23505'?409:500);
      return json({ok:true,ogrenciler:r.data,mesaj:'Öğrenciler doğrudan sana bağlı olarak kaydedildi.'});
    }
    if (!['yoneticiOgrenciler','yoneticiOgrenciKaydet','yoneticiOgrenciSil','yoneticiIletisimListesi','yoneticiOgretmenBaglantilari'].includes(op)) return null;
    if (!allowed(a)) return json({ok:false,mesaj:'Bu bölüm yalnızca uygulama yöneticisine açık.'},403);
    if (op === 'yoneticiOgretmenBaglantilari') {
      if (method !== 'POST') return json({ok:false,mesaj:'POST gerekli.'},405);
      const teacherId = String(body.ogretmenId ?? '');
      const page = Math.max(0, Math.min(10000, Math.floor(Number(body.sayfa) || 0)));
      const pageSize = 25;
      const from = page * pageSize;
      if (teacherId) {
        if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(teacherId)) {
          return json({ok:false,mesaj:'Geçerli bir öğretmen seç.'},400);
        }
        const students = await memberStudents(db.from('students')
          .select('username,class_no,branch,status',{count:'exact'})
          .eq('role','student').eq('teacher_id',teacherId)
          .neq('id','dcde2026-1015-4000-8000-000000000001'))
          .order('username').order('id').range(from,from + pageSize - 1);
        if (students.error) return json({ok:false,mesaj:'Bağlı öğrenciler alınamadı.'},503);
        return json({ok:true,liste:students.data,toplam:students.count ?? 0,boyut:pageSize});
      }
      const key = (value: unknown, limit = 200) => String(value ?? '').trim().slice(0,limit).normalize('NFC').toLocaleLowerCase('tr');
      const search = key(body.arama,80), city = key(body.il,40), district = key(body.ilce,60);
      const inCity = new Map<string,string>(), inDistrict = new Map<string,string>();
      const directory = [];
      const batchSize = 500;
      for (let offset = 0; ; offset += batchSize) {
        const teachers = await memberStudents(db.from('teachers')
          .select('id,username,full_name,school,active,members:students!students_teacher_id_fkey(count)')
          .eq('members.role','student').neq('members.id','dcde2026-1015-4000-8000-000000000001'),'members')
          .order('id').range(offset,offset + batchSize - 1);
        if (teachers.error) return json({ok:false,mesaj:'Öğretmen bağlantıları alınamadı.'},503);
        for (const {members,...teacher} of teachers.data) {
          const [il,ilce,...schoolName] = String(teacher.school ?? '').split(' · ').map(part=>part.trim());
          const hasLocation = Boolean(il && ilce && schoolName.join(' · '));
          const cityKey = hasLocation ? key(il,40) : '';
          const districtKey = hasLocation ? key(ilce,60) : '';
          if (cityKey && !inCity.has(cityKey)) inCity.set(cityKey,il);
          if (city && city===cityKey && !inDistrict.has(districtKey)) inDistrict.set(districtKey,ilce);
          if ((city && city!==cityKey) || (district && district!==districtKey)) continue;
          if (search && ![teacher.username,teacher.full_name].some(value=>key(value).includes(search))) continue;
          directory.push({...teacher,il:hasLocation?il:'',ilce:hasLocation?ilce:'',
            school:hasLocation?schoolName.join(' · '):teacher.school,ogrenciSayisi:Number(members?.[0]?.count ?? 0)});
        }
        if (teachers.data.length < batchSize) break;
      }
      const direction = body.siralama === 'artan' ? 1 : -1;
      directory.sort((a,b)=>direction*(a.ogrenciSayisi-b.ogrenciSayisi)||a.username.localeCompare(b.username,'tr')||a.id.localeCompare(b.id));
      const options = (values: Map<string,string>) => [...values].map(([value,label])=>({value,label})).sort((a,b)=>a.label.localeCompare(b.label,'tr'));
      return json({ok:true,liste:directory.slice(from,from + pageSize),toplam:directory.length,boyut:pageSize,
        iller:options(inCity),ilceler:options(inDistrict)});
    }
    if (op === 'yoneticiIletisimListesi') {
      // Bulk contact list (e-mail + phone) of every student account, admin only.
      const search = String(body.arama ?? q.get('arama') ?? '').trim().slice(0,80);
      const classNo = Number(body.sinif ?? q.get('sinif') ?? 0);
      const all: any[] = [];
      for (let from = 0; from < 20000; from += 1000) {
        let query = db.from('students').select('id,username,school,class_no,branch,status,email,phone,email_verified_at,created_at')
          .eq('role','student').neq('id','dcde2026-1015-4000-8000-000000000001');
        if (search) query = query.ilike('username','%' + escapeLike(search) + '%');
        if (Number.isInteger(classNo) && classNo >= 1 && classNo <= 8) query = query.eq('class_no',classNo);
        const r = await query.order('username').order('id').range(from,from+999);
        if (r.error) return json({ok:false,mesaj:'İletişim listesi alınamadı.'},503);
        all.push(...(r.data || []));
        if (!r.data || r.data.length < 1000) break;
      }
      // Mail consent: progress-mail recipient rows (opted in, not unsubscribed) plus the signup checkbox record.
      const consent = new Map<string,string>();
      const ids = all.map((s: any) => s.id);
      for (let i = 0; i < ids.length; i += 200) {
        const part = ids.slice(i,i+200);
        const [pref, box] = await Promise.all([
          db.from('dm_progress_mail_preferences').select('student_id,email,opted_in_at,unsubscribed_at').in('student_id',part),
          db.from('extra_data').select('student_id,value').eq('key_name','progress_mail_consent_v1').in('student_id',part),
        ]);
        if (pref.error || box.error) return json({ok:false,mesaj:'Mail izin bilgisi alınamadı.'},503);
        for (const b of box.data || []) { const e = String(b.value?.email || '').trim().toLowerCase(); if (e) consent.set(b.student_id + '|' + e, 'var'); }
        for (const p of pref.data || []) {
          const k = p.student_id + '|' + String(p.email || '').trim().toLowerCase();
          if (p.unsubscribed_at) consent.set(k, 'cikti'); else if (p.opted_in_at && consent.get(k) !== 'cikti') consent.set(k, 'var');
        }
      }
      const liste = all.map((s: any) => ({
        kullanici: s.username, okul: s.school || '', sinif: s.class_no ?? null, sube: s.branch || '', durum: s.status,
        email: String(s.email || '').trim().toLowerCase(), emailOnayli: !!s.email_verified_at,
        telefon: String(s.phone || '').trim(), kayit: s.created_at,
        mailIzni: consent.get(s.id + '|' + String(s.email || '').trim().toLowerCase()) || 'yok',
      })).map((x: any) => x.email ? x : {...x, mailIzni: 'yok'});
      return json({ok:true,liste,toplam:liste.length,emailSayisi:liste.filter(x=>x.email).length,telefonSayisi:liste.filter(x=>x.telefon).length,izinliSayisi:liste.filter(x=>x.mailIzni==='var').length});
    }
    if (op === 'yoneticiOgrenciSil') {
      if (method !== 'POST') return json({ok:false,mesaj:'POST gerekli.'},405);
      const id=String(body.id||'').toLowerCase(), password=String(body.mevcutSifre||'');
      if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||id==='dcde2026-1015-4000-8000-000000000001')return json({ok:false,mesaj:'Geçerli bir öğrenci seç.'},400);
      if(!password||password.length>256)return json({ok:false,mesaj:'Silmek için kendi yönetici şifreni gir.'},400);
      if(!security.verifyPassword||!security.hash||!security.attempts||!security.audit)return json({ok:false,mesaj:'Şifre doğrulama şu anda kullanılamıyor.'},503);
      const rateKey='admin:'+a.teacher_id;
      if(await security.attempts('ogrenci_sil_hata',rateKey,15)>=5)return json({ok:false,mesaj:'Çok fazla hatalı şifre. 15 dakika sonra tekrar dene.'},429);
      const actor=await db.from('teachers').select('id,password_hash').eq('id',a.teacher_id).eq('active',true).eq('is_admin',true).maybeSingle();
      if(actor.error||!actor.data)return json({ok:false,mesaj:'Yönetici oturumu doğrulanamadı.'},403);
      if(!await security.verifyPassword(password,actor.data.password_hash)){
        await security.audit('ogrenci_sil_hata',rateKey);
        return json({ok:false,mesaj:'Yönetici şifren yanlış. Öğrenci silinmedi.'},403);
      }
      const target=await db.from('students').select('id,username,password_hash,updated_at').eq('id',id).eq('role','student').maybeSingle();
      if(target.error)return json({ok:false,mesaj:'Öğrenci bilgileri alınamadı.'},503);
      if(!target.data)return json({ok:false,mesaj:'Öğrenci bulunamadı. Listeyi yenile.'},404);
      if(body.onayKullanici!==target.data.username||!body.sonGuncelleme||Date.parse(body.sonGuncelleme)!==Date.parse(target.data.updated_at))return json({ok:false,mesaj:'Öğrenci bilgisi değişti. Listeyi yenileyip yeniden seç.'},409);
      // Reuse the existing transactional deletion: revoke sessions, remove progress,
      // redact shared references and enqueue Google identity cleanup together.
      const ticketHash=await security.hash(crypto.randomUUID()+'-'+crypto.randomUUID());
      const ticket=await db.from('diji_deletion_tickets').insert({token_hash:ticketHash,account_id:id,account_role:'student',password_hash_snapshot:target.data.password_hash});
      if(ticket.error)return json({ok:false,mesaj:'Silme işlemi hazırlanamadı.'},503);
      const deleted=await db.rpc('diji_delete_account',{p_ticket_hash:ticketHash,p_confirmation:'HESABIMI SİL'});
      if(deleted.error||!deleted.data?.ok){
        await db.from('diji_deletion_tickets').delete().eq('token_hash',ticketHash);
        return json({ok:false,mesaj:'Hesap silinemedi. Listeyi yenileyip tekrar kontrol et.'},409);
      }
      return json({ok:true,silinen:id,mesaj:'Öğrenci hesabı ve bağlı ilerlemesi silindi.'});
    }
    if (op === 'yoneticiOgrenciler') {
      const search = String(body.arama ?? q.get('arama') ?? '').trim().slice(0,80);
      const page = Math.max(0, Math.min(10000, Math.floor(Number(body.sayfa ?? q.get('sayfa')) || 0)));
      let query = db.from('students').select(fields,{count:'exact'}).eq('role','student').neq('id','dcde2026-1015-4000-8000-000000000001');
      if (search) query = query.ilike('username','%' + escapeLike(search) + '%');
      const r = await query.order('username').order('id').range(page*50,page*50+49);
      if (r.error) return json({ok:false,mesaj:'Öğrenci listesi alınamadı.'},503);
      return json({ok:true,liste:r.data || [],toplam:r.count || 0,sayfa:page,boyut:50});
    }
    if (method !== 'POST') return json({ok:false,mesaj:'POST gerekli.'},405);
    const id = String(body.id || ''), username = String(body.kullanici || '').trim().replace(/\s+/g,' ');
    const school = String(body.okul || '').trim().replace(/\s+/g,' ');
    const branch = String(body.sube || '').trim().toLocaleUpperCase('tr');
    const classNo = Number(body.sinif), password = String(body.yeniSifre || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ok:false,mesaj:'Öğrenci seçimi geçersiz.'},400);
    if (username.length<3 || username.length>50 || /[<>\x00-\x1f]/.test(username) || username.toLowerCase()==='teacher') return json({ok:false,mesaj:'Kullanıcı adı 3–50 karakter olmalı.'},400);
    if ((school && school.length<3) || school.length>120 || /[<>\x00-\x1f]/.test(school)) return json({ok:false,mesaj:'Okul adı 3–120 karakter olmalı; boş bırakılabilir.'},400);
    if (!Number.isInteger(classNo) || classNo<1 || classNo>8 || !branch || branch.length>10 || /[<>\x00-\x1f]/.test(branch)) return json({ok:false,mesaj:'Sınıf 1–8, şube 1–10 karakter olmalı.'},400);
    if (password && (password.length<6 || password.length>64)) return json({ok:false,mesaj:'Yeni şifre 6–64 karakter olmalı.'},400);
    if (!body.sonGuncelleme || Number.isNaN(Date.parse(body.sonGuncelleme))) return json({ok:false,mesaj:'Öğrenci bilgilerini yeniden yükle.'},409);
    const patch: any = {username,school:school || null,class_no:classNo,branch};
    if (password) patch.password_hash = await hashPassword(password);
    const r = await db.rpc('admin_student_update',{p_actor:a.teacher_id,p_student:id,p_expected:body.sonGuncelleme,p_changes:patch});
    if (r.error) {
      const code = r.error.code;
      const mesaj = code==='23505' ? 'Bu kullanıcı adı başka bir hesapta kullanılıyor.' : code==='40001' ? 'Bu öğrenci başka bir işlemle güncellendi. Listeyi yenileyip tekrar dene.' : code==='P0002' ? 'Öğrenci bulunamadı.' : 'Değişiklik kaydedilemedi.';
      return json({ok:false,mesaj},code==='23505'||code==='40001'?409:code==='P0002'?404:500);
    }
    return json({ok:true,ogrenci:r.data,mesaj:password?'Bilgiler ve yeni şifre kaydedildi. Öğrencinin tekrar giriş yapması gerekiyor.':'Öğrenci bilgileri kaydedildi.'});
  }};
}
