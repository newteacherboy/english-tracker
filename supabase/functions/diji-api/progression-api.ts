import {arcadeRewards} from './arcade-rewards.mjs';
import {arcadeRounds} from './arcade-rounds.mjs';
import {submitKafaDuel} from './kafa-duel.mjs';
import {dortnala} from './dortnala-api.mjs';
import {outcome} from './solo-levels.mjs';
import {userCard} from './user-card.mjs';
import {allTimeLeague} from './league-alltime.mjs';
import {publicParticipant} from './demo-account.ts';
import {loadStartPath} from './start-path-access.mjs';
import {schoolStopProblem,studyAccess} from './start-path.mjs';
import {assignmentBelongs,lessonAssignmentMatches} from './assignment-completion.mjs';
import {socialSafetyAPI} from './social-safety.mjs';
import './progression-catalog.js';
import items from './progression-shop.json' with {type:'json'};
const C=(globalThis as any).DijiProgressionCatalog;
export function progressionAPI(db:any,json:any,secret:string,arcadeEconomy:any={}){
 const rounds=arcadeRounds(secret,arcadeEconomy);
 async function membershipRows(rows:any[]){
  const plans=new Map<string,string>(), avatars=new Map<string,string>();
  for(let i=0;i<rows.length;i+=100){
   const ids=rows.slice(i,i+100).map(r=>r.id).filter(Boolean);
   if(!ids.length)continue;
   const [{data,error},portraitRows]=await Promise.all([
    db.rpc('dm_member_badge_plans',{p_ids:ids}),
    db.from('extra_data').select('student_id,papi:value->karakter->>papi').eq('key_name','yo').in('student_id',ids)
   ]);
   if(!portraitRows.error)for(const row of portraitRows.data||[])if(row.papi)avatars.set(row.student_id,row.papi);
   if(!error)for(const p of data||[])plans.set(p.id,p.tier);
  }
  return rows.map(r=>({...r,membership_tier:plans.get(r.id)||'free',papi:avatars.get(r.id)||undefined}));
 }
 const value=(body:any,q:URLSearchParams,k:string)=>body[k]??q.get(k)??'';
 async function context(a:any,includeStudy=false){
  const {data,error}=await db.rpc('dm_progress_context',{actor:a.student_id});if(error)throw error;if(!includeStudy)return a.teacher_portal_access_id?{...data,level:40}:data;
  const startPath=await loadStartPath(db,a.student_id,data);
  return {...data,level:a.teacher_portal_access_id?40:data.level,startPath,studyAccess:a.teacher_portal_access_id?{A1:true,A2:true,B1:true,B2:true}:studyAccess(startPath),studyPlacementLevel:startPath.testLevel};
 }
 const deny=(n:any)=>json({ok:false,status:'kilitli',mesaj:typeof n==='number'?`Bu özellik ${n}. seviyede açılır.`:n},403);
 async function handle(op:string,body:any,q:URLSearchParams,a:any){
  if(!['papiAvatar','kullaniciBilgiKarti','haftalikHedefSec','haftalikHedefOdulAl','seviyeDurumu','seviyeEnerjiDoldur','seviyeSandikAc','seviyeUrunAl','seviyeLigListesi','seviyeOyunOdulu','seviyeParkurPekistirme','arcadeXpClaim','arcadeRoundStart','kafaMarket','kafaDuelFinish','dortnala'].includes(op))return null;
  if(a?.role!=='student'||!a.student_id)return json({ok:false,mesaj:'Öğrenci oturumu gerekli.'},401);
  if(op==='papiAvatar'){
   if(a.teacher_portal_access_id)return deny('Papi seçimi öğrenci hesabında yapılabilir.');
   const {data,error}=await db.rpc('dm_papi_avatar',{actor:a.student_id,avatar_id:String(body.avatar||''),action:String(body.action||'')});
   return error?json({ok:false,mesaj:error.code==='P0001'?error.message:'Papi işlemi tamamlanamadı. Tekrar dene.'},error.code==='P0001'?409:503):json({ok:true,yo:data});
  }
  if(op==='dortnala')return dortnala(db,json,body,a);
  if(op==='arcadeRoundStart')return rounds.start(db,json,body,a);
  if(op==='kafaDuelFinish')return submitKafaDuel(db,json,body,a);
  if(op==='kafaMarket')return rounds.market(json,a);
  if(op==='arcadeXpClaim')return arcadeRewards(db,json,body,a,rounds);
  if(op==='kullaniciBilgiKarti'){
   const safety=socialSafetyAPI({db,json});
   const result=await userCard(db,{viewer:a.student_id,target:value(body,q,'kullanici'),filterStudents:(rows:any[],viewer:string)=>safety.filterStudents(rows,viewer),publicParticipant,level:(xp:number)=>C.level(xp)});
   const {status=200,...data}=result;
   if(data.ok&&data.name){const {data:member}=await db.from('students').select('id').eq('username',data.name).eq('role','student').maybeSingle();if(member?.id){const plan=await db.rpc('dm_plan',{actor:member.id,account_role:'student'});return json({...data,membership_tier:['pro','premium_pro'].includes(plan.data)?plan.data:'free'},status);}}
   return json(data,status);
  }
  if(op==='haftalikHedefSec'){
    const xp=Number(body.xp);
    if(![1000,1500,2500].includes(xp))return json({ok:false,mesaj:'Geçerli haftalık hedef seç.'},400);
    const {data,error}=await db.rpc('dm_weekly_target_select',{actor:a.student_id,target_xp:xp});
    if(error)return json({ok:false,mesaj:error.message},400);
    return json(data);
   }
   if(op==='haftalikHedefOdulAl'){
    const {data,error}=await db.rpc('dm_weekly_target_claim',{actor:a.student_id});
    if(error)return json({ok:false,mesaj:error.message},400);
    return json(data);
   }
  if(op==='seviyeParkurPekistirme'){
    const ctx=await context(a,true),run=String(body.runId||''),stop=Number(body.stopNo),classNo=Number(body.classNo);
    const door=ctx.units.findIndex((row:any[])=>row.includes(stop));
    if(!Number.isInteger(stop)||!Number.isInteger(classNo)||door<0
       ||Math.floor((stop-200000)/10000)!==classNo)
      return deny('Geçerli ve açık parkur durağı gerekli.');
    if(Math.floor((stop-200000)/10000)>ctx.startPath.maxGrade)return deny(schoolStopProblem(ctx.startPath,ctx,stop));
    const {data,error}=await db.rpc('dm_parkur_fair_recover',{
       actor:a.student_id,run_key:run,stop_no:stop,
       expected_step:Number(body.step),selected:String(body.answer||'')});
    if(error)return json({ok:false,mesaj:error.message},400);
    return json(data);
  }
  if(op==='seviyeOyunOdulu'&&a.teacher_portal_access_id){
   const checked=await db.from('dm_verified_runs').select('ranking_only').eq('student_id',a.student_id).eq('run_id',String(body.runId||'')).maybeSingle();
   if(checked.error||!checked.data?.ranking_only)return json({ok:false,mesaj:'Öğretmen oyun oturumu gerekli.'},409);
   const wallet=await db.from('extra_data').select('value').eq('student_id',a.student_id).eq('key_name','yo').maybeSingle();
   return json({ok:true,rankingOnly:true,xp:0,gold:0,reason:'ranking_only',yo:wallet.data?.value||{}});
  }
  if(op==='seviyeOyunOdulu'){
   const ctx=await context(a,body.game==='ba'),game=String(body.game||''),code=({ky:'oyun_kelime',jp:'oyun_jeopardy',kp:'kelime_modu',ba:'parkur',harfbahcesi:'oyun_harfbahcesi',eslestirme:'oyun_eslestirme'} as any)[game]||'oyun_'+game;
   if(!Object.hasOwn(C.gates,code)||!ctx.levelEarlyAccess&&ctx.level<C.gates[code])return deny(C.gates[code]||40);
   let units=Array.isArray(body.units)?body.units.map(Number):[];
   if(game==='ba'){
    const stop=Number(body.stopNo||200000+Number(body.classNo)*10000+Number(units[0])*100+1);
    const door=ctx.units.findIndex((u:any[])=>u.includes(stop));
    if(!Number.isInteger(stop)||door<0||Math.floor((stop-200000)/10000)!==Number(body.classNo)||Math.floor((stop-200000)%10000/100)!==Number(units[0]))return deny('Geçerli ve açık parkur durağı gerekli.');
    const problem=schoolStopProblem(ctx.startPath,ctx,stop);if(problem)return deny(problem);
    units=[stop];
   }
   const checked=await db.rpc('dm_verified_result',{actor:a.student_id,run_key:String(body.runId||''),game_code:game,cls:Number(body.classNo),unit_ids:game==='ba'?[Math.floor((units[0]-200000)%10000/100)]:[...new Set(units)].sort((a,b)=>a-b),stop_id:game==='ba'?units[0]:0});
   if(checked.error){const required=await db.rpc('dm_verified_required');if(game==='fener'||required.error||required.data!==false)return json({ok:false,mesaj:'Doğrulanmış cevaplar gerekli. Uygulamayı yenileyip oyunu yeniden başlat.'},409);}
   else body={...body,correct:checked.data.correct,wrong:checked.data.wrong,seconds:checked.data.seconds,boost:1};
   if(game!=='ba'){const run=await db.from('dm_verified_runs').select('deck,answers').eq('student_id',a.student_id).eq('run_id',String(body.runId||'')).maybeSingle();if(run.data?.deck?.[0]?.soloLevel){try{const result=outcome(run.data);body={...body,correct:result.correct,wrong:result.wrong};}catch(e){return json({ok:false,mesaj:e.message},409);}}}
   const fair=game==='ba'; // Always enforce recorded outcomes; old clients cannot bypass the fairness gate.
   const {data,error}=fair
      ?await db.rpc('dm_parkur_fair_claim',{actor:a.student_id,run_key:String(body.runId||''),
         class_id:Number(body.classNo),stop_no:units[0],seconds:Number(body.seconds)})
      :await db.rpc('dm_solo_fair_claim',{actor:a.student_id,run_key:String(body.runId||''),game_code:game,class_id:Number(body.classNo),unit_ids:units,right_count:Number(body.correct),wrong_count:Number(body.wrong),duration_seconds:Number(body.seconds),boost_factor:1});
   if(error)return json({ok:false,mesaj:error.message},400);
   /* [28 Eki 2026, kullanıcı kararı] Durak hediyesi (her 3 durakta altın, dm_progress_award_stop) kaldırıldı. */
   if(fair&&data?.ok)return json({...data,stopGiftGold:0});
   return json(data);
  }
  if(op==='seviyeDurumu')return json({ok:true,...await context(a,true)});
  if(op==='seviyeEnerjiDoldur'){
   if(a.teacher_portal_access_id)return deny('Enerji dolumu öğrenci hesabında kullanılabilir.');
   const earnedLevel=Number(body.level);
   if(!Number.isInteger(earnedLevel)||earnedLevel<2||earnedLevel>40)return json({ok:false,mesaj:'Geçerli seviye gerekli.'},400);
   const {data,error}=await db.rpc('dm_collect_level_energy',{actor:a.student_id,earned_level:earnedLevel});
   if(error)throw error;
   return json({ok:true,levelEnergy:data});
  }
  if(op==='seviyeLigListesi'){
   const scope=String(body.kapsam||q.get('kapsam')||'weekly');
   if(!['weekly','alltime'].includes(scope))return json({ok:false,mesaj:'Geçerli lig kapsamı gerekli.'},400);
   if(scope==='alltime'){
    const ctx=await context(a);if(!ctx.levelEarlyAccess&&ctx.level<15)return deny(15);
    const safety=socialSafetyAPI({db,json});
    const liste=await allTimeLeague(db,(rows:any[],viewer:string)=>safety.filterStudents(rows,null),a.student_id,(xp:number)=>C.level(xp),publicParticipant);
    return json({ok:true,kapsam:'alltime',liste:await membershipRows(liste)});
   }
   const {data,error}=await db.rpc('dm_progress_league');if(error)throw error;
   return json({ok:true,liste:await membershipRows(await socialSafetyAPI({db,json}).filterStudents(data||[],null))});
  }
  if(op==='seviyeSandikAc'){const {data,error}=await db.rpc('dm_progress_chest',{actor:a.student_id,chest:String(body.sandik||'')});if(error)return deny(error.message);return json({ok:true,...data});}
  const item=(items as any[]).find(x=>x.id===String(body.item));if(!item)return json({ok:false,mesaj:'Ürün bulunamadı.'},400);
  // Daily display rotation is deterministic and computed independently of the client.
  const {data:st,error:se}=await db.from('students').select('username').eq('id',a.student_id).single();if(se)throw se;
  const ctx=await context(a);if(!C.compatible(item,ctx.yo?.karakter?.cins))return deny('Bu ürün diğer karakter seçimine ait.');const owned=new Set(ctx.owned||[]),date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date());
  const candidates=(items as any[]).filter(x=>!x.atolye&&!x.parca&&C.compatible(x,ctx.yo?.karakter?.cins)&&x.sv!=='temel'&&!owned.has('d:'+x.id));let h=0;for(const ch of date+st.username)h=(h*31+ch.charCodeAt(0))>>>0;
  const showcase=candidates.length&&candidates[h%candidates.length].id===item.id;
  const {data,error}=await db.rpc('dm_progress_purchase',{actor:a.student_id,item_key:item.id,is_showcase:!!showcase});if(error)return deny(error.message);return json({ok:true,...data});
 }
 async function guard(op:string,body:any,q:URLSearchParams,a:any){
  if(a?.teacher_portal_access_id&&op!=='ekVeriKaydet')return null;
  if(a?.role!=='student'||!a.student_id)return null;
  if(['dersKonulariGetir','akisTumu','odevlerim','odevTamamla'].includes(op))return null;
  let code=C.features.find((f:any)=>f.ops.includes(op))?.code;
  if(['akisOlayToggle','bildirimGonder'].includes(op)){const t=String(value(body,q,'tur'));code=t==='takip'?'takip':['begeni','tebrik','like','congrats'].includes(t)?'tebrik':undefined;}
  if(['duelloKabul','duelloRed','duelloSonuc','duelloYanit','duelloSonucKaydet','duelloGonder'].includes(op))code='duello';
  if(['oyunEslesmeOlustur','oyunEslesmeHazir','oyunEslesmeCevap','oyunEslesmeDurum','oyunEslesmelerim'].includes(op))code='iki_kisilik';
  if(op==='takipDavetListesi')code='takip';
  if(op==='okumaKaydet')code='okuma_hizi';
  if(op==='enerjiDegistir'&&String(body.oyun))code='oyun_'+String(body.oyun);
  const lesson=['dersKonuDetayGetir','dersTestSonucKaydet','dersBilmiyordumToggle'].includes(op);
  const save=op==='ekVeriKaydet'&&body.anahtar==='yo';
  if(!code&&!lesson&&!save&&op!=='buyuSeviyeTamamla')return null;
  const ctx=await context(save?{...a,teacher_portal_access_id:null}:a,lesson||op==='buyuSeviyeTamamla'),l=ctx.level;
  if(code==='akis'&&!ctx.feed)return deny('Akış, ana parkurda 3. durağa ulaşınca açılır.');
  if(code&&!ctx.levelEarlyAccess&&l<(C.gates[code]||1))return deny(C.gates[code]);
  if(op==='buyuSeviyeTamamla'){const supplied=Number(body.seviyeNo),no=supplied>=1000&&supplied<2000?200000+Math.floor((supplied-1000)/100)*10000+((supplied-1000)%100)*100+1:supplied,door=ctx.units.findIndex((d:any[])=>d.includes(no));if(door<0)return deny('Geçerli parkur durağı gerekli.');const problem=schoolStopProblem(ctx.startPath,ctx,no);if(problem)return deny(problem);
    // The authenticated server reward transaction now writes level_completions.
    // A direct client completion must never create a pass before the verified claim.
    if(!ctx.done.includes(no))return deny('Önce parkur sorularını başarıyla tamamla.');
   }
  if (lesson) {
   const ce = String(value(body,q,'seviye')).toUpperCase();
   if (!['A1','A2','B1','B2'].includes(ce)) return deny('Geçerli ders seviyesi gerekli.');
   const topic = String(value(body,q,op==='dersKonuDetayGetir'?'konu':'konuAdi'));
   const cat = String(value(body,q,'kategori'));
   if (!ctx.studyAccess[ce]) {
    const [student, admins, assignments] = await Promise.all([
     db.from('students').select('id,class_no,branch,teacher_id').eq('id',a.student_id).single(),
     db.from('teachers').select('id').eq('active',true).eq('is_admin',true),
     db.from('assignments').select('kind,payload,class_no,branch,teacher_id')
      .eq('active',true).eq('kind','ders').eq('payload->>konu',topic)
    ]);
    if (student.error || admins.error || assignments.error) throw student.error || admins.error || assignments.error;
    const adminIds = new Set(admins.data.map((teacher:any) => teacher.id));
    if (!assignments.data.some((assignment:any) => assignmentBelongs(assignment,student.data,adminIds)
     && lessonAssignmentMatches(assignment,ce,cat,topic))) {
     return deny(ce+' konuları, '+ctx.startPath.maxCefr+' konularının tamamı bitince veya başlangıç testiyle açılır.');
    }
   }
   const check = await db.from('lesson_topics').select('id').eq('active',true).eq('level',ce).eq('category',cat).eq('topic_name',topic).limit(1);
   if (check.error) throw check.error;
   if (!check.data?.length) return deny('Yayımlanmış ders konusu gerekli.');
  }
  if(save){let incoming=body.deger;try{if(typeof incoming==='string')incoming=JSON.parse(incoming);}catch{return deny('Geçersiz veri.');}
   const before=ctx.yo||{};
   if(incoming?.karakter?.cins&&!['k','e'].includes(incoming.karakter.cins))return deny('Geçerli karakter seçimi gerekli.');
   if(incoming?.profilKrk&&incoming?.profilKrk!==before.profilKrk&&!ctx.levelEarlyAccess&&l<20)return deny(20);
   const oldOwned=new Set(before.karakter?.sahip||[]),newOwned=incoming?.karakter?.sahip||[];
   if(!Array.isArray(newOwned)||newOwned.some((id:any)=>!oldOwned.has(id)))return deny('Yeni ürünler mağazanın satın alma işlemiyle kazanılır.');
   // Paid rights, weekly XP and reward ledgers can only be credited by the server.
   if(l<(C.gates.haftalik_hedef||1)&&incoming?.haftaHedef&&JSON.stringify(incoming?.haftaHedef)!==JSON.stringify(before.haftaHedef))return deny(C.gates.haftalik_hedef||1);
   if(l<(C.gates.gunluk_gorev||1)&&incoming?.gorev&&JSON.stringify(incoming?.gorev)!==JSON.stringify(before.gorev))return deny(C.gates.gunluk_gorev||1);
   if(incoming?.karakter){
    const c=incoming.karakter.cins,changedGender=c!==before.karakter?.cins;
    const defaults:any={ten:'1',sac:c==='k'?'uzun':'kisa',sacRenk:c==='k'?'#6b4226':'#2b2331',goz:'normal',agiz:'gulumse',kiyafet:c==='k'?'tisort-mor':'tisort-mavi',sapka:'yok',gozluk:'yok',dost:'yok',detay:'yanak',arka:c==='k'?'mor':'mavi',cerceve:'yok'};
    for(const kat of Object.keys(C.category)){
      const selected=incoming.karakter.s?.[kat];
      if(!selected||selected===before.karakter?.s?.[kat]&&!changedGender)continue;
      if(changedGender&&selected===defaults[kat])continue;
      const item=(items as any[]).find(x=>x.kat===kat&&(x.atolye?x.itemId===selected:x.id===selected));
      if(!item)return deny('Geçerli bir görünüm ürünü seç.');
      if(!C.compatible(item,c))return deny('Bu ürün diğer karakter seçimine ait.');
      const key=item.atolye?kat+':'+item.itemId:'d:'+item.id,owned=oldOwned.has(key);
      if(!owned&&!ctx.levelEarlyAccess&&C.itemLevel(item)>l)return deny(C.itemLevel(item));
      if(!owned&&item.f>0)return deny('Önce bu ürünü mağazadan satın al.');
    }
   }
  }
  return null;
 }
 return {handle,guard,context};
}
