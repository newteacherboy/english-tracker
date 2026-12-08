const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../supabase/functions/diji-api/index.ts'),'utf8');
const block=source.slice(source.indexOf('  // Google Auth is an additional'),source.indexOf('  // [YAMA 7]'));
const emailHelpers=fs.readFileSync('supabase/functions/diji-api/registration-email.mjs','utf8').replace(/export /g,'');
const helpers=emailHelpers+fs.readFileSync('supabase/functions/diji-api/learner-profile.mjs','utf8').replace(/export /g,'')+fs.readFileSync('supabase/functions/diji-api/class-code.mjs','utf8').replace(/export /g,'')+'const kodlaOgretmen=async(kod,alan)=>!kod?{ogretmen:null,sinif:null}:kod==="GNWGVVE"?{ogretmen:{id:"t1",active:true},sinif:{teacherId:"t1",classNo:5,branch:"B"}}:{ogretmen:(await supabase.from("teachers").select(alan).ilike("invite_code",kod).limit(1)).data?.[0]||null,sinif:null};';
const stripped=helpers+block;
const run=new (Object.getPrototypeOf(async function(){}).constructor)('req','body','q','supabase','json','studentByNameGenel','verifyPassword','issueSession','denemeSay','denemeYaz','encName','temizMetin','likeKacir','hashPassword','crypto','sorumluEpostalar','kuyrugaEkle','mailKabugu','hk','onboarding','yeniOgretmenYoneticiBildirimi','teacherPortal','const op=body.islem;const registrationQuota=async()=>await denemeSay()>=20?"limited":"ok";const TAKMA_AD=/^[A-Za-z0-9çğıöşüÇĞİÖŞÜ._-]{3,20}$/,AD_SOYAD=/^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû .\'-]{3,60}$/,sadeHarf=v=>String(v||"").toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g,c=>({"ç":"c","ğ":"g","ı":"i","ö":"o","ş":"s","ü":"u","â":"a","î":"i","û":"u"})[c]).replace(/[^a-z]/g,"");\n'+stripped);
const valid={islem:'googleKayit',ogrenciAdi:'yildiz_42',adSoyad:'Yeni Öğrenci',telefon:'05551234567',email:'parent@gmail.com',sinif:'5',sube:'A',kvkkOnay:true};
function fixture(opts={}) {
 let inserts=0,sessions=0,notifications=[],adminNotices=[],payload;
 const student={id:'new-student',username:'Yeni Öğrenci',status:opts.status||'approved'};
 const db={auth:{getUser:async t=>({data:{user:t==='valid'?{id:'verified-google',identities:[{provider:opts.provider||'google'}]}:null}})},
 from(table){const b={select(){return this},eq(){return this},ilike(){return this},limit(){return this},update(){return this},insert(){return this},upsert:async()=>({error:null}),
 async maybeSingle(){return {data:table==='student_google_accounts'?(opts.mapping?{student_id:'old-student'}:null):student}},
 then(resolve){resolve({data:table==='teachers'?(opts.teacher?[{id:'teacher',active:true}]:[]):null,error:null})}};return b},
 async rpc(name,args){inserts++;payload=args.p_payload;return {data:opts.rpcError?null:'new-student',error:opts.rpcError?{code:'23505'}:null}}};
 return {counts:()=>({inserts,sessions}),notifications,adminNotices,payload:()=>payload,call:async(body=valid,token='valid',method='POST')=>run(new Request('https://example.test',{method,headers:{authorization:'Bearer '+token}}),body,new URLSearchParams(),db,(data,status=200)=>({data,status}),async()=>opts.existing?student:null,async()=>false,async()=>{sessions++;return 'portal-token'},async()=>opts.rateLimit?20:0,async()=>{},x=>x,x=>String(x||'').slice(0,10),x=>x,async()=> 'secure-random-password-hash',require('node:crypto').webcrypto,async()=>['teacher@gmail.com'],async x=>notifications.push(x),(_,html)=>html,x=>String(x),{welcome:async s=>notifications.push({subject:"Hoş geldin",...s})},async s=>adminNotices.push(s),{trackSignup:async()=> '123456'})};
}
test('verified Google creates active student and session, then one welcome email',async()=>{const f=fixture(),r=await f.call();assert.equal(r.data.kayitOlustu,true);assert.equal(r.data.token,'portal-token');assert.equal(r.data.rol,'ogrenci');assert.deepEqual(f.counts(),{inserts:1,sessions:1});assert.equal(f.payload().phone,'05551234567');assert.equal(f.notifications.length,1);assert.equal(f.adminNotices.length,0);assert.doesNotMatch(f.notifications[0].subject,/onay/);assert.equal(f.payload().password_hash,'secure-random-password-hash')});
test('invalid token and non Google identity never register',async()=>{for(const [opts,token] of [[{},'forged'],[{provider:'email'},'valid']]){const f=fixture(opts);assert.equal((await f.call(valid,token)).status,401);assert.deepEqual(f.counts(),{inserts:0,sessions:0})}});
test('existing Google mapping or student is never recreated or overwritten',async()=>{for(const opts of [{mapping:true},{existing:true}]){const f=fixture(opts);assert.equal((await f.call()).status,409);assert.deepEqual(f.counts(),{inserts:0,sessions:0})}});
test('missing guardian declaration and invalid registration fields rejected',async()=>{for(const change of [{kvkkOnay:false},{telefon:'123'},{email:'bad'},{sinif:'9'},{sube:''},{ogrenciAdi:'<script>'},{ogrenciAdi:'Yeni Öğrenci'},{adSoyad:''},{ogrenciAdi:'YeniOgrenci',adSoyad:'Yeni Öğrenci'}]){const f=fixture();assert.equal((await f.call({...valid,...change})).status,400);assert.deepEqual(f.counts(),{inserts:0,sessions:0})}});
test('rate limit and inactive teacher cannot create accounts',async()=>{let f=fixture({rateLimit:true});assert.equal((await f.call()).status,429);assert.deepEqual(f.counts(),{inserts:0,sessions:0});f=fixture();assert.equal((await f.call({...valid,ogretmenKodu:'UNKNOWN'})).status,400);assert.deepEqual(f.counts(),{inserts:0,sessions:0})});
test('transaction conflict and nonactive status never issue session',async()=>{for(const opts of [{rpcError:true},{status:'rejected'}]){const f=fixture(opts);assert.equal((await f.call()).data.ok,false);assert.equal(f.counts().sessions,0)}});
test('GET registration is forbidden',async()=>{const f=fixture();assert.equal((await f.call(valid,'valid','GET')).status,405);assert.deepEqual(f.counts(),{inserts:0,sessions:0})});

test('Google signup supports all-age profiles with optional class for high school/university and optional phone',async()=>{{const f=fixture(),r=await f.call({...valid,telefon:'',sinif:'',sube:'',learnerProfile:{version:1,purpose:'school',ageBand:'teen'}});assert.notEqual(r.data.kayitOlustu,true,'school learners must name their stage');}for(const profile of [{purpose:'independent',ageBand:'adult'},{purpose:'school',educationStage:'high',ageBand:'teen'},{purpose:'school',educationStage:'university',ageBand:'adult'}]){const f=fixture(),r=await f.call({...valid,telefon:'',sinif:'',sube:'',learnerProfile:{version:1,...profile}});assert.equal(r.data.kayitOlustu,true,JSON.stringify(r));assert.equal(f.payload().class_no,null);assert.equal(f.payload().phone,'');}});

test('Apple registration requires Apple identity, while Google cannot authorize the Apple route',async()=>{const apple={...valid,islem:'appleKayit'};const f=fixture({provider:'apple'});assert.equal((await f.call(apple)).data.token,'portal-token');assert.equal((await fixture().call(apple)).status,401);assert.equal((await fixture({provider:'apple'}).call(valid)).status,401);});

test('class code joins the class branch when the chosen grade matches, and rejects a different grade',async()=>{
 const ok=fixture(),r=await ok.call({...valid,sube:'A',ogretmenKodu:'GNWGVVE'});
 assert.equal(r.data.kayitOlustu,true);assert.equal(ok.payload().teacher_id,'t1');assert.equal(ok.payload().branch,'B');assert.equal(ok.payload().class_no,5);
 const bad=fixture(),b=await bad.call({...valid,sinif:'6',ogretmenKodu:'GNWGVVE'});
 assert.equal(b.status,400);assert.match(b.data.mesaj,/5\. sınıf/);assert.deepEqual(bad.counts(),{inserts:0,sessions:0});
});

test('Google and Apple notify the administrator only for a new teacher application',async()=>{
 for(const [provider,islem] of [['google','googleKayit'],['apple','appleKayit']]){
  const student=fixture({provider});
  assert.equal((await student.call({...valid,islem})).data.kayitOlustu,true);
  assert.equal(student.adminNotices.length,0);
  const teacher=fixture({provider});
  const result=await teacher.call({...valid,islem,requestTeacherAccess:true,englishTeacher:true,
   okulIl:'Amasya',okulIlce:'Merkez',okul:'Örnek Okul'});
  assert.equal(result.data.teacherAccount,true,JSON.stringify(result));
  assert.deepEqual(teacher.adminNotices,[{id:'new-student',username:valid.ogrenciAdi}]);
  assert.equal(teacher.notifications.length,1);
 }
});
