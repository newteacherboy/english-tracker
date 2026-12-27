import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
import { validToken, fcmMessage, deadToken, apnsMessage, apnsDead, IOS_TOPIC } from './rules.mjs';

const key = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const db = createClient(Deno.env.get('SUPABASE_URL')!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type,x-diji-token', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

const b64url = (v: string | ArrayBuffer) => {
  const bytes = typeof v === 'string' ? new TextEncoder().encode(v) : new Uint8Array(v);
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
let cached: { value: string; until: number; project: string } | null = null;
async function fcmAuth() {
  if (cached && cached.until > Date.now() + 60000) return cached;
  const sa = JSON.parse(Deno.env.get('FCM_SERVICE_ACCOUNT') || 'null');
  if (!sa?.client_email || !sa?.private_key || !sa?.project_id) throw Error('fcm_not_configured');
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k, new TextEncoder().encode(head + '.' + body));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + body + '.' + b64url(sig) }), signal: AbortSignal.timeout(10000) });
  const j = await r.json();
  if (!r.ok || !j.access_token) throw Error('fcm_auth_failed');
  cached = { value: j.access_token, until: Date.now() + Number(j.expires_in || 3600) * 1000, project: sa.project_id };
  return cached;
}

// APNs sağlayıcı jetonu (ES256, en fazla saatte bir yenilenir; Apple 20-60 dk arası öneriyor).
let apnsCached: { value: string; until: number } | null = null;
async function apnsAuth() {
  if (apnsCached && apnsCached.until > Date.now()) return apnsCached.value;
  const p8 = Deno.env.get('APNS_KEY_P8') || '', kid = Deno.env.get('APNS_KEY_ID') || '8W84J5T9X6', team = Deno.env.get('APNS_TEAM_ID') || 'S6VSP7F35Q';
  if (!p8) throw Error('apns_not_configured');
  const der = Uint8Array.from(atob(p8.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64url(JSON.stringify({ alg: 'ES256', kid })), body = b64url(JSON.stringify({ iss: team, iat: Math.floor(Date.now() / 1000) }));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(head + '.' + body));
  apnsCached = { value: head + '.' + body + '.' + b64url(sig), until: Date.now() + 40 * 60000 };
  return apnsCached.value;
}

async function session(req: Request) {
  const token = req.headers.get('x-diji-token') || '';
  if (token.length < 16 || token.length > 1024) return null;
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const { data } = await db.from('portal_sessions').select('id,student_id,teacher_id,role,expires_at,teacher_portal_access_id').eq('token_hash', hash).maybeSingle();
  if (!data || !Number.isFinite(Date.parse(data.expires_at)) || Date.parse(data.expires_at) <= Date.now()) return null;
  return data;
}
type Device = { token: string; platform: string };
async function sendAll(devices: Device[], msg: { title: string; body: string; tab?: string; expiresAt?: number; duelId?: string; assignmentId?: string }) {
  let sent = 0, failed = 0, missing = 0; const dead: string[] = [];
  const android = devices.filter(d => d.platform !== 'ios').map(d => d.token), ios = devices.filter(d => d.platform === 'ios').map(d => d.token);
  // Bir platformun anahtarı eksikse diğeri yine gönderilir.
  let auth: { value: string; project: string } | null = null;
  if (android.length) { try { auth = await fcmAuth(); } catch { missing += android.length; } }
  let apns = '';
  if (ios.length) { try { apns = await apnsAuth(); } catch { missing += ios.length; } }
  if (!auth && !apns) throw Error(android.length ? 'fcm_not_configured' : 'apns_not_configured');
  const iosBody = JSON.stringify(apnsMessage(msg));
  for (let i = 0; apns && i < ios.length; i += 20) {
    await Promise.all(ios.slice(i, i + 20).map(async t => {
      try {
        if (msg.expiresAt && Date.now() >= msg.expiresAt) return;
        const headers = new Headers({ authorization: 'bearer ' + apns, 'apns-topic': IOS_TOPIC, 'apns-push-type': 'alert', 'apns-priority': '10' });
        if (msg.expiresAt) headers.set('apns-expiration', String(Math.floor(msg.expiresAt / 1000)));
        const r = await fetch('https://api.push.apple.com/3/device/' + t, { method: 'POST', headers, body: iosBody, signal: AbortSignal.timeout(10000) });
        if (r.ok) { sent++; return; }
        const j = await r.json().catch(() => ({}));
        failed++; if (apnsDead(r.status, j)) dead.push(t);
      } catch { failed++; }
    }));
  }
  const tokens = auth ? android : [];
  const url = auth ? `https://fcm.googleapis.com/v1/projects/${auth.project}/messages:send` : '';
  for (let i = 0; i < tokens.length; i += 20) {
    await Promise.all(tokens.slice(i, i + 20).map(async t => {
      try {
        const ttl = msg.expiresAt ? Math.floor((msg.expiresAt - Date.now()) / 1000) : undefined;
        if (ttl !== undefined && ttl < 1) return;
        const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + auth!.value, 'Content-Type': 'application/json' }, body: JSON.stringify(fcmMessage(t, { ...msg, ttl })), signal: AbortSignal.timeout(10000) });
        if (r.ok) { sent++; return; }
        const j = await r.json().catch(() => ({}));
        failed++; if (deadToken(r.status, j)) dead.push(t);
      } catch { failed++; }
    }));
  }
  if (dead.length) await db.rpc('dm_teacher_push_service',{op:'remove',arg:{dead}});
  return { sent, failed: failed + missing, removed: dead.length };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  let body: any;
  try { const raw = await req.text(); if (raw.length > 8192) return reply({ error: 'Request too large' }, 413); body = JSON.parse(raw); } catch { return reply({ error: 'Invalid request' }, 400); }
  if (!body || typeof body !== 'object') return reply({ error: 'Invalid request' }, 400);
  if(body.action==='dispatch_annual'){
   const secret=req.headers.get('x-papi-worker');
   if(!secret)return reply({ok:false},401);
   const auth=await db.rpc('dm_push_cron_auth',{p_secret:secret});
   if(auth.error||auth.data!==true)return reply({ok:false},403);
   const claim=await db.rpc('dm_teacher_annual_push_service',{op:'claim',arg:{}});
   if(claim.error||!claim.data?.ok)return reply({ok:false},503);
   const items=(claim.data.items||[]) as Array<{teacher_id:string;day_tr:string;notify_time:string;classes:Array<{planId?:string;shortTitle?:string;label?:string}>;devices:Device[]}>;
   let totalSent=0,totalFailed=0;
   for(const item of items){
    const clsNames=(item.classes||[]).map(c=>c.label?`${c.label} (${c.shortTitle||c.planId||''})`:(c.shortTitle||c.planId||'İngilizce')).filter(Boolean);
    const title=clsNames.length===1?`${clsNames[0]} · Defter Kazanımı 📅`:`Bugünkü Defter Kazanımları (${clsNames.length} Ders) 📅`;
    const bodyText=`Bugün dersiniz var: ${clsNames.slice(0,4).join(', ')}${clsNames.length>4?'…':''}. Sınıf defterine yazılacak haftalık kazanımlar hazır, dokunup kopyalayın.`;
    let res={sent:0,failed:0,removed:0};
    try{if(item.devices?.length)res=await sendAll(item.devices,{title,body:bodyText,tab:'annual-plans',expiresAt:Date.now()+7200000})}
    catch{res.failed=item.devices?.length||0}
    totalSent+=res.sent;totalFailed+=res.failed;
    await db.rpc('dm_teacher_annual_push_service',{op:'finish',arg:{teacher_id:item.teacher_id,day_tr:item.day_tr,notify_time:item.notify_time,sent:res.sent,failed:res.failed}});
   }
   return reply({ok:true,teachers:items.length,sent:totalSent,failed:totalFailed});
  }
  if(body.action==='dispatch'||body.action==='probe'){
   const secret=req.headers.get('x-papi-worker');
   if(!secret)return reply({ok:false},401);
   const auth=await db.rpc('dm_push_cron_auth',{p_secret:secret});
   if(auth.error||auth.data!==true)return reply({ok:false},403);
   const slots=['09:30','13:00','21:00'];
   const pools=[[["Derse bir bilmeceyle başla 🧩","Bugünkü üniteden üç kelime seç. Farklı Olanı Bul’da öğrencilerinden seçimlerini İngilizce açıklamalarını iste."],["Tahtada ilk söz kimde? 🎤","Akıllı Tahta Sunumları’ndan bir görsel aç. Sınıfın görseli anlatan üç cümle kursun."],["Kulaklar hazır mı? 🎧","Dinle ve Seç’te kısa bir tur aç. İkinci dinlemede kelimeyi sınıfça tekrar edin."],["Bugünün kelime avı 🔎","Görselli Tema Föyü’nden beş resim seç. İngilizcelerini ilk kim hatırlayacak?"],["Bir harf eksik mi? 🔤","Harfleri Diz ile geçen ünitenin kelimelerini tahtaya taşı. İlk kelimeyi birlikte çözün."],["Dersin açılışı bingo! 🎉","Kelime Bingosu’nda üniteni seç. İlk turda kelimeleri sen oku, ikinci turda sıra öğrencilerde."],["Sınıfınla küçük bir prova 🎭","Günlük konuşma kalıplarından iki replik seç. Tema föyünü açıp ikili diyalogları başlat."],["Tahtayı sınıfa bırak ✍️","Akıllı Tahta Sunumları’nda kalemi aç. İlk eşleştirmeyi bir öğrencin yapsın."],["Isınma turuna ne dersin? ⚡","Etkinlikler’den iki ünite seçip beş soruluk bir Quiz hazırla."],["Bir resim, üç ipucu 🖼️","Sunumdaki bir görseli büyüt. Öğrencilerin kelimeyi söylemeden üç ipucu versin."],["Bugün söz sırası kimde? 🙋","Sözlü Yap ekranını aç. İlk soruyu geçen dersin en zor kelimesinden seç."],["Kelimeler takımlara ayrılıyor 🧺","Grupla etkinliğini aç. İlk iki kelimenin neden aynı grupta olduğunu sınıfa sor."],["İlk tur denizde 🐟","Papi Balıkçı’da sınıfını ve üniteni seç. 45 saniyelik tur için üç öğrenciyi tahtaya çağır."],["Dünkü ders akıllarda mı? 💭","Ödevler’den son çalışmaya göz at. Bugünkü ilk örneği zorlanılan konudan seç."],["Tahtada sessiz başlangıç 🤫","Eşini Bul’u aç. İlk turda konuşmadan eşleştirin, sonra kelimeleri sesli okuyun."],["Cümlenin kayıp parçası 🧩","Boşluğu Doldur etkinliğinde ilk cümleyi aç. Cevabı göstermeden iki tahmin al."],["Yeni öğrencin var mı? 👋","Öğrenci Talepleri’ni kontrol et. Bekleyen sınıf bağlantılarını ders öncesinde gözden geçir."],["Günün mini testi hazır mı? 📝","İçerik Oluştur’dan bugünkü temayı seç. Online testin ilk sorusunu sınıfça çözün."],["Bir örnek de senden 🌟","Akıllı tahtada örnek cevabı aç. Her öğrenci tek kelimeyi değiştirerek yeni bir cümle kursun."],["Dersin hedefini paylaş 🎯","Sınıfa Duyuru ile günün hedefini tek cümlede yaz. Ders sonunda birlikte kontrol edin."],["Hangi oyunu seçelim? 🎮","Sınıf Oyunları’nı aç. İki oyun öner, ilk turu sınıfın oyları belirlesin."]],[["Çıkış bileti zamanı 🎟️","Quiz’de üç soru hazırlayıp son dakikada uygulayın. Hangi konuya tekrar dönmek gerekiyor?"],["Ödevini küçük tut ✏️","Ödev Ver’den bugünkü konuyu seç. Öğrencilerine kısa bir tekrar görevi bırak."],["Balıklar kaçmadan! 🐠","Papi Balıkçı’yı iki kişilik aç. İlk turun ardından oyuncuları değiştir."],["Bir soru, iki cevap 💬","Tema föyündeki bir soruyu seç. Sınıfın aynı soruya iki farklı cevap bulsun."],["Dinle, seç, tekrar et 🔊","Dinle ve Seç’te doğru görseli bulduktan sonra kelimeyi bir cümlede kullanın."],["Kimin emeği öne çıktı? ⭐","Artı Eksi Ver ekranında bugün derse katılan öğrencilerin notlarını güncelle."],["Öğleden sonra kelime molası ☀️","Eşini Bul’da önceki üniteden bir tur aç. Eşleşen her kelime için bir örnek iste."],["Tahtada sıra değişimi 🔄","Sunumda bir etkinlik aç. Bir öğrenci çözsün, diğeri kalemle kontrol etsin."],["Bir dakikalık sınıf yoklaması 📋","Sınıfım’dan öğrenci listeni aç. Eksik kalan bağlantılar için öğretmen kodunu paylaş."],["Bugün en zor kelime hangisi? 🤔","Sınıfın seçtiği kelimeleri görselli sözlükte bulun. Her resim için kısa bir ipucu yazın."],["Bir tur daha bingo! 🔔","Kelime Bingosu’nda bu kez tanımları oku. Öğrencilerin doğru İngilizce kelimeyi bulsun."],["Kısa bir duyuru bırak 📣","Sınıfa Duyuru’dan bir sonraki ders için gerekli malzemeleri paylaş."],["Sınıfın ne kadar ilerledi? 📈","Öğrenme özetini aç. Tekrar etmek istediğin bir konuyu belirle."],["Kelimeleri karıştır 🌀","Harfleri Diz’de bir kelimeyi çözdükten sonra aynı harfle başlayan başka bir kelime iste."],["İki ünite karşı karşıya 🏁","Etkinlikler’de iki üniteyi birlikte seç. Karışık sorularla kısa bir tekrar yapın."],["Kitaptan oyuna geç 🎲","Tahtada işlediğin ünitenin kelimelerini Sınıf Oyunları’nda yeniden çalışın."],["Cümleyi sen tamamla 💡","Boşluğu Doldur’da cevapları açmadan önce öğrencilere ikili düşünme süresi ver."],["Birlikte gruplandıralım 🗂️","Grupla etkinliğini başlat. Her gruba bir İngilizce başlık bulmayı deneyin."],["Ödevlere hızlı bir bakış 👀","Ödevler ekranında son görevin teslim durumunu kontrol et."],["Küçük bir konuşma turu 🎙️","Sözlü Yap’ı aç. Öğrencilerinden bugünkü temayla ilgili birer soru kurmalarını iste."],["Farkı açıklayabilir misin? 🕵️","Farklı Olanı Bul’da bir tur başlat. Doğru cevaptan sonra diğer kelimelerin ortak yönünü sorun."]],[["Yarınki dersin ilk adımı 🌙","Akıllı Tahta Sunumları’nda sıradaki sayfayı aç. Derse hangi görselle başlayacağına karar ver."],["Ödevler nasıl gidiyor? 📚","Ödevler ekranında tamamlanan çalışmaları incele. Yarın birlikte çözeceğiniz bir soru seç."],["Tema föyünü hazırla 🖨️","İçerik Oluştur’da sınıfını ve temanı seç. Görselli Tema Föyü’nü PDF olarak hazırla."],["Yarın için beş soru 📝","Etkinlikler’den beş soruluk bir Quiz oluştur. İlk soruyu kolay bir tekrar olarak seç."],["Sınıfına bir notun var mı? 💌","Sınıfa Duyuru ekranına göz at. Yarınki ders için kısa bir hatırlatma hazırlayabilirsin."],["Raporlara bir göz at 📊","Öğretmen panelindeki raporlardan sınıfının çalışmalarını incele. Bir sonraki tekrarın konusunu seç."],["Bir sonraki derste hangi oyun? 🎮","Sınıf Oyunları’ndaki seçenekleri incele. Yeni üniteye uygun bir oyun belirle."],["Sınıf bağlantılarını tamamla 🤝","Öğrenci Talepleri’nde bekleyen istekleri kontrol et. Tanıdığın öğrencileri doğru sınıfa bağla."],["İki dilde bir örnek 📖","Tema föyündeki iki dilli örneklerden birini seç. Yarın çeviriyi kapatıp sınıfa sor."],["Yarın tahtada kimler var? 🏆","Yarışma Yönetimi’ni aç. Sıradaki sınıf yarışmasının ayarlarını gözden geçir."],["Kısa konu özeti hazırla 📄","İçerik Oluştur’dan konu anlatımı PDF’ini hazırla. Derste vurgulamak istediğin örneği seç."],["Kelime listesini keşfet 🔍","Genişletilmiş kelime listesinden yarın kullanacağın beş kelimeyi belirle."],["Sözlüye mini hazırlık 🎤","Sözlü Yap ekranını incele. Yarınki konuşma turu için bir günlük yaşam sorusu düşün."],["Ödev planını gözden geçir 🗓️","Ödev Ver’de hedef sınıfı ve üniteyi kontrol et. Yeni görevi öğrencilerin seviyesine göre düzenle."],["Yarın için bir dinleme turu 🎧","Dinle ve Seç’te hangi üniteden başlayacağını belirle. Benzer sesli kelimeleri birlikte çalışın."],["Tahtada sürpriz bir soru ✨","Sunumlardan bir eşleştirme sayfası seç. Yarın ilk cevabı öğrenciler tahmin etsin."],["Sınıf listelerin güncel mi? 🏫","Sınıfım bölümünü aç. Yeni katılan öğrencilerin doğru şubede olduğunu kontrol et."],["Dil bilgisine küçük bir dokunuş 🪄","Tema föyündeki dil bilgisi tablosundan bir kural seç. Yarın iki örnekle pekiştirin."],["Dersin sonunu şimdiden planla 🎯","Online test oluşturup son soruyu dersin ana kazanımına ayır."],["Etkinliği ödeve dönüştür 🏡","Etkinlikler’den bir tekrar çalışması seç. Uygun sınıfa ödev olarak gönderebilirsin."],["Günün son kontrolü ✅","Artı Eksi Ver ekranından bugünkü katılım kayıtlarına göz at. Eksik kalanları tamamla."]]];
   if(body.action==='probe')return reply({ok:true,counts:pools.map(p=>p.length),android:!!Deno.env.get('FCM_SERVICE_ACCOUNT'),ios:!!Deno.env.get('APNS_KEY_P8')});
   const slot=body.slot,i=slots.indexOf(slot);
   if(i<0)return reply({ok:false},400);
   const pool=pools[i],day=Math.floor((Date.now()+10800000)/86400000);
   const [title,message]=pool[day%pool.length];
   const claim=await db.rpc('dm_teacher_push_service',{op:'claim',arg:{slot,title,body:message}});
   if(claim.error)return reply({ok:false},503);
   if(!claim.data)return reply({ok:true,skipped:true});
   const devices=claim.data as Device[];
   let result={sent:0,failed:0,removed:0};
   try{if(devices.length)result=await sendAll(devices,{title,body:message,expiresAt:Date.now()+3600000})}
   catch{result.failed=devices.length}
   const logged=await db.rpc('dm_teacher_push_service',{op:'finish',arg:{slot,...result}});
   return reply({ok:!logged.error,...result},logged.error?503:200);
 }
 const s=await session(req);
 if(!s||s.role!=='teacher'||!s.teacher_id)return reply({ok:false},401);
 if(!['register','unregister'].includes(body.action)||!validToken(body.token)||!['ios','android'].includes(body.platform))return reply({ok:false},400);
 const saved=await db.rpc('dm_teacher_push_service',{op:body.action,arg:{session:s.id,token:body.token,platform:body.platform}});
 return reply({ok:saved.data===true},saved.error?503:saved.data===true?200:403);
});
