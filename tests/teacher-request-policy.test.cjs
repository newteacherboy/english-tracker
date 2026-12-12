const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('ingilizce/teacher-portal-boot.js','utf8');
function policy(){const c={URLSearchParams,location:{search:''}};vm.runInNewContext(code,c);return c.DMTeacherRequestPolicy;}
test('legacy teacher operations use the teacher session including missing report/announcement endpoints',()=>{
 const p=policy();for(const op of ['yoneticiOgrenciler','yoneticiOgrenciKaydet','yoneticiOgrenciSil','yoneticiIletisimListesi','announcementInbox','announcementRead','ogretmenBilgim','teacherPlacementResults','ogretmenSohbetListesi','ogretmenCevapGonder','bekleyenKayitlariGetir','kayitOnayla','rubrikKaydet','sinifIciPuanVer','odevVer','odevSil','odevListesiOgretmen','duyuruListesiGetir','duyuruEkle','duyuruSil','etkinlikAta','disLinkEtkinlikAta','etkinlikTanimlariGetir','tumVideolariGetir','videoOgrenciEkle','planTikGuncelle','ozellikListesiGetir','ekVeriTumu','haftalikVeliRaporu','raporMail','ogrenciSifreSifirla'])assert.equal(p.isTeacher(op),true,op);
});
test('root teacher data and another pupil report are scoped to tools; gameplay keeps participant session',()=>{
 const p=policy(),ctx={tools:true,participant:'Preview'};
 assert.equal(p.isTeacher('',{},ctx),true);assert.equal(p.isTeacher('',{},{tools:false}),false);
 assert.equal(p.isTeacher('ekVeriGetir',{ogrenci:'Ada'},ctx),true);
 assert.equal(p.isTeacher('ekVeriGetir',{ogrenci:'Preview'},ctx),false);
 for(const op of ['oturumBilgisi','enerjiDurumuGetir','ekonomi','verifiedGameStart','companionSummary','bildirimlerim','seviyeDurumu'])assert.equal(p.isTeacher(op,{},ctx),false,op);
});
function prepareFixture(response,identity=()=>({teacherToken:'owner-token'})){
 const s=fs.readFileSync('ingilizce/teacher-portal.js','utf8'),start=s.indexOf(' async function prepareTeacherTools(){'),end=s.indexOf(' async function legacyTool(',start),saved=new Map();
 const ctx={requestAnimationFrame:f=>f(),paginateDashboard(){},dedupeDashboardTools(){},teacherDock(){},boardOwnerToken:null,smartboardMode:false,preparingTools:null,globalDataCache:[{ogrenci:'stale'}],state:identity,api:response,nativeFetch:async()=>({json:async()=>null}),Event,window:{dispatchEvent(){}},sessionStorage:{setItem:(k,v)=>saved.set(k,v)},document:{querySelector:()=>null,getElementById:()=>null}};
 vm.runInNewContext(s.slice(start,end),ctx);return {ctx,saved};
}
test('fresh teacher lists replace preview data and an empty teacher list clears previous pupils',async()=>{
 for(const rows of [[{ogrenci:'Ada'}],[]]){
  const calls=[],f=prepareFixture(async(op,data,t)=>{calls.push({op,t});return op?{ok:true,kullanici:'ActualTeacher',yonetici:false}:rows;});
  await f.ctx.prepareTeacherTools();assert.equal(f.ctx.globalDataCache,rows);assert.equal(f.saved.get('ing_ogr_token'),'owner-token');assert.equal(f.saved.get('ing_ogr_ad'),'ActualTeacher');assert.deepEqual(calls.map(x=>x.t),['owner-token','owner-token']);
 }
});
test('failed or stale teacher data never replaces the current account list',async()=>{
 let owner='owner-token',release;const f=prepareFixture(op=>op?Promise.resolve({ok:true}):new Promise(r=>release=r),()=>({teacherToken:owner}));
 const p=f.ctx.prepareTeacherTools();owner='new-owner';release([{ogrenci:'OldOwnerPupil'}]);await assert.rejects(p,/hesabı değişti/);assert.equal(f.ctx.globalDataCache[0].ogrenci,'stale');assert.equal(f.saved.size,0);
 const g=prepareFixture(async()=>{throw Error('offline');});await assert.rejects(g.ctx.prepareTeacherTools(),/offline/);assert.equal(g.ctx.globalDataCache[0].ogrenci,'stale');assert.equal(g.ctx.preparingTools,null);
});

test('teacher transfer inbox and decisions use the teacher session only',()=>{
 const p=policy();
 for(const op of ['teacherChangeInbox','teacherChangeDecide'])assert.equal(p.isTeacher(op),true,op);
 for(const op of ['teacherChangeStatus','teacherChangeRequest','teacherChangeCancel'])assert.equal(p.isTeacher(op),false,op);
});

test('request wrapper keeps teacher credentials for roster and smartboard reads with an active game participant',async()=>{
 const html=fs.readFileSync('ingilizce/index.html','utf8');
 const start=html.indexOf('(function () {\n  var TOKEN');
 const end=html.indexOf('  /* Sekme arka plandayken',start);
 const roleStart=code.indexOf(' window.dmTeacherRequestRole=');
 const roleEnd=code.indexOf('\n\n',roleStart);
 assert.ok(start>=0&&end>start&&roleStart>=0&&roleEnd>roleStart);
 const requests=[];
 const state={teacherToken:'teacher-token',participant:{name:'Guest',token:'participant-token'}};
 const context={
  URL,location:{href:'https://example.test/ingilizce/?ogretmen=1'},
  state,ss:{getItem:()=>JSON.stringify(state)},
  localStorage:{getItem:()=>state.participant.token},sessionStorage:{getItem:()=>state.teacherToken},
  window:{dmTeacherPortalMode:true,fetch:async(_url,options)=>{
   requests.push(JSON.parse(options.body));
   return {clone:()=>({json:async()=>({})})};
  }}
 };
 context.window.DMTeacherRequestPolicy=policy();
 vm.runInNewContext(code.slice(roleStart,roleEnd),context);
 vm.runInNewContext(html.slice(start,end)+'})();',context);
 const post=async(islem,t)=>context.window.fetch(
  'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api',
  {method:'POST',body:JSON.stringify({islem,t})}
 );
 await post('yoneticiOgretmenBaglantilari',state.teacherToken);
 await post('yoneticiIletisimListesi',state.teacherToken);
 await post('teacherBoardCatalog',state.teacherToken);
 await post('teacherBoardPage',state.teacherToken);
 await post('verifiedGameStart',state.participant.token);
 assert.deepEqual(requests.map(({t})=>t),['teacher-token','teacher-token','teacher-token','teacher-token','participant-token']);
});
