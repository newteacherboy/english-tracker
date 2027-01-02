import {retiredForActor} from './student-game-retirement.mjs';
import './school-curriculum.js';
import UNIFIED_CONTENT from './unified-route-content.json' with {type:'json'};
import {unifiedFrontier,unifiedStopAllowed} from './unified-access.mjs';
import {soloGames,progressKey,loadCatalog} from './solo-levels.mjs';
import './konu-oyunlari-a1.js';
import './konu-oyunlari-a2.js';
// Authoritative grading: only bank-backed tasks are persisted, no client correctness flags.
import {loadStartPath} from './start-path-access.mjs';
import {schoolStopProblem} from './start-path.mjs';
export const games=new Set(['ky','jp','bosluk','hafiza','yagmur','kelimebul','eslestirme','tren','harfbahcesi','canavar','kule','fener','kp','dikte','cumle','ba']);
export const norm=v=>String(v??'').normalize('NFKC').toLocaleLowerCase('en').replace(/[’‘`]/g,"'").replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const key=v=>String(v??'').trim().toLocaleLowerCase('en');
// [12 Kas 2026] Öğrenme Yolum seviye kipi: istemci (game-launch.js levelWords) sorulari A1/A2 konu
// kelime listelerinden seçer; B1/B2 şimdilik A1+A2. Doğrulama aynı listelerle yapılır (word_bank değil).
export function levelPool(level){
 const sources=level==='A1'?['A1']:level==='A2'?['A2']:['A1','A2'],out=[],seen=new Set();
 for(const c of sources)for(const topic of globalThis['DijiTopicGames'+c]||[]){
  if(topic?.type!=='vocab')continue;
  for(const it of topic.items||[]){const en=String(it.en||'').trim(),tr=String(it.tr||'').trim();if(!en||!tr||seen.has(en.toLowerCase()))continue;seen.add(en.toLowerCase());out.push({en,tr});}
 }
 return out;
}
export const types=['teach','hatirla','soyle','dinleSec','eslestir','eksik','lab','wordOrder','patternOrder','patternComplete','patternListen','patternTranslate'];
export function compile(game,words){
 if(game!=='ba')return words.map(w=>({...w,kind:['ky','jp','kp'].includes(game)?'either':['hafiza','eslestirme','yagmur','kule','fener'].includes(game)?'tr':'en'}));
 return types.map((kind,i)=>{
  const w=words[i%words.length],phrase=words.find(x=>norm(x.en).split(' ').length>1&&(' '+norm(x.en)+' ').includes(' '+norm(w.en)+' '))||w;
  const expected=kind==='lab'?w.tr:kind==='patternComplete'?phrase.en.trim().split(/\s+/).at(-1):['wordOrder','patternOrder','patternListen','patternTranslate'].includes(kind)?phrase.en:w.en;
  return {...w,kind,expected,pairs:kind==='eslestir'?words.filter((w,j)=>words.findIndex(x=>norm(x.tr)===norm(w.tr))===j):undefined};
 });
}
export function grade(task,answer,game){
 if(task.schoolVersion===9)return globalThis.DMSchoolCurriculum.grade(task,answer);
 if(answer===null)return {valid:true,correct:false,complete:true}; // explicit skip
 if(task.kind==='teach')return {valid:answer===true,correct:answer===true,complete:true};
 if(answer&&typeof answer==='object'&&!Array.isArray(answer)&&typeof answer.letter==='string'&&answer.letter.length===1){
  const text=String(task.en).toLowerCase(),letter=answer.letter.toLowerCase();
  const correct=game==='asmaca'?text.includes(letter):Number.isInteger(answer.index)&&text[answer.index]===letter;
  return {valid:true,correct,complete:game==='ba'};
 }
 if(task.kind==='eslestir'){
  const valid=Array.isArray(answer)&&answer.length===task.pairs.length&&answer.every(x=>x&&typeof x.en==='string'&&typeof x.tr==='string');
  return {valid,complete:true,correct:valid&&new Set(answer.map(x=>norm(x.en))).size===task.pairs.length&&task.pairs.every(p=>answer.some(x=>norm(x.en)===norm(p.en)&&norm(x.tr)===norm(p.tr)))};
 }
 if(typeof answer!=='string'||answer.length>1000)return {valid:false,correct:false,complete:false};
 // Konuşma sorusunu mikrofon yerine seçenekle geçmek ilerletir ama doğru sayılmaz (ödül ve kombo yok).
 if(task.kind==='soyle'&&answer.startsWith('~yardim~'))return {valid:true,correct:false,complete:true,assisted:true};
 const expected=task.expected||(task.kind==='tr'?task.tr:task.en);
 const candidates=game==='kp'||task.kind==='soyle'?answer.split('|'):[answer];
 if(candidates.length>3)return {valid:false,correct:false,complete:false};
 const correct=candidates.some(x=>norm(x)===norm(expected)||task.kind==='either'&&norm(x)===norm(task.tr));
 return {valid:true,complete:correct||game==='ba'||['ky','yagmur','dikte','kelimebul','cumle','harfbahcesi','canavar','kule','fener'].includes(game),correct};
}
export function verifiedGamesAPI(db,json){
 const fail=(message,status=409)=>json({ok:false,mesaj:message},status);
 /* Sıralı cevap paketi: her cevap sunucuda puanlanır ve dm_verified_answer ile kaydedilir (parkurda enerji de orada
    düşer). İlk hatada durur; o ana kadar işlenenler results içinde döner. */
 async function applyAnswers(a,run,data,list){
  const results=[],stop=(mesaj,status,extra={})=>({ok:false,mesaj,status,results,processed:results.length,...extra});
  if(retiredForActor(data.game,a,data.deck?.[0]?.soloVariant))return stop('Bu oyun artık öğrenci hesabında sunulmuyor.',410);
  if(!Array.isArray(list)||!list.length||list.length>64)return stop('Geçersiz cevap paketi.',400);
  for(const item of list){
   const slot=Number(item?.slot),task=data.deck[slot];if(!Number.isInteger(slot)||!task)return stop('Geçersiz soru.',400);
   const g=grade(task,item?.answer,data.game);if(!g.valid)return stop('Geçersiz cevap biçimi.',400);
   const res=await db.rpc('dm_verified_answer',{actor:a.student_id,run_key:run,slot_no:slot,event_key:String(item?.eventId||''),is_correct:g.correct,is_complete:g.complete});
   if(res.error){const m=String(res.error.message||'Cevap kaydedilemedi.');return stop(m,409,/enerji yetersiz/i.test(m)?{energyEmpty:true}:{});}
   results.push(res.data);
  }
  return {ok:true,results,processed:results.length};
 }
 async function required(){const r=await db.rpc('dm_verified_required');return !!r.error||r.data!==false;}
 return {required,async handle(op,body,a,method){
  /* [Kota 29 Eki 2026] Cevaplar ödül isteğiyle birlikte gelebilir: önce cevaplar kaydedilir, sonra ödül işlenir
     (ayrı cevap paketi isteği gerekmez). Cevaplardan biri reddedilirse ödül işlenmez, hata döner. */
  if(op==='seviyeOyunOdulu'){
   delete body.__answersAck;
   delete body.__answerEnergy;
  }
  if(op==='seviyeOyunOdulu'&&Array.isArray(body?.verifiedAnswers)&&body.verifiedAnswers.length){
   if(method!=='POST')return fail('POST gerekli.',405);
   if(a?.role!=='student'||!a.student_id)return fail('Öğrenci oturumu gerekli.',401);
   const run=String(body.runId||'');if(!/^[a-zA-Z0-9_-]{16,100}$/.test(run))return fail('Geçersiz oyun oturumu.',400);
   const r=await db.from('dm_verified_runs').select('game,deck,expires_at').eq('student_id',a.student_id).eq('run_id',run).maybeSingle();
   if(r.error)return fail('Cevap doğrulanamadı.',503);if(!r.data||Date.parse(r.data.expires_at)<Date.now())return fail('Oyun oturumu sona erdi. Yeniden başlat.');
   const out=await applyAnswers(a,run,r.data,body.verifiedAnswers);
   if(!out.ok){const {status,...rest}=out;return json({...rest,answersInClaim:true},status);}
   body.__answersAck=out.processed;
   if(r.data.game==='ba')body.__answerEnergy=out.results.at(-1)?.energy;
   delete body.verifiedAnswers;
   return null;
  }
  if(!['verifiedGameStart','verifiedGameAnswer','verifiedGameAnswers','verifiedGameStatus'].includes(op))return null;
  if(method!=='POST')return fail('POST gerekli.',405);
  if(a?.role!=='student'||!a.student_id)return fail('Öğrenci oturumu gerekli.',401);
  const run=String(body.runId||'');if(!/^[a-zA-Z0-9_-]{16,100}$/.test(run))return fail('Geçersiz oyun oturumu.',400);
  if(op==='verifiedGameStart'){
   const game=String(body.game||''),classNo=Number(body.classNo),units=Array.isArray(body.units)?[...new Set(body.units.map(Number))].sort((a,b)=>a-b):[];
   if(retiredForActor(game,a,Number(body.soloLevel)>0?body.soloVariant:null))return fail('Bu oyun artık öğrenci hesabında sunulmuyor.',410);
   if(!games.has(game)||!Number.isInteger(classNo)||classNo<1||classNo>10||!units.length||units.length>20||units.some(u=>!Number.isInteger(u)||u<1||u>100))return fail('Geçersiz oyun kapsamı.',400);
   const code=({ky:'oyun_kelime',jp:'oyun_jeopardy',kp:'kelime_modu',ba:'parkur'})[game]||'oyun_'+game;
   const ctx=await db.rpc('dm_progress_context',{actor:a.student_id});if(ctx.error)return fail('Seviye doğrulanamadı.',503);
   const C=globalThis.DijiProgressionCatalog;if(!C?.gates[code]||!a.teacher_portal_access_id&&!ctx.data.levelEarlyAccess&&ctx.data.level<C.gates[code])return fail('Bu oyun henüz açılmadı.',403);
   const level=['A1','A2','B1','B2'].includes(body.level)&&game!=='ba'&&game!=='kp'&&game!=='tren'&&game!=='cumle'?body.level:'';
   let soloStage=null;const soloKey=game==='ky'&&body.soloVariant==='golu'?'golu':game;
   if(body.soloLevel&&!a.teacher_portal_access_id&&soloGames.has(game)){
    const saved=await db.from('extra_data').select('value').eq('student_id',a.student_id).eq('key_name',progressKey(soloKey)).maybeSingle();
    if(saved.error)return fail('Seviye yüklenemedi.',503);
    const stages=await loadCatalog(db,soloKey),current=Math.max(1,Number(saved.data?.value?.next)||1);
    soloStage=stages[Math.min(current,stages.length)-1];
    if(!soloStage||Number(body.soloLevel)!==soloStage.number||classNo!==soloStage.classNo||JSON.stringify(units)!==JSON.stringify(soloStage.units))return fail('Bu seviye henüz açılmadı.',403);
   }
   let available;
   if(soloStage)available=soloStage.words;
   else if(level){available=levelPool(level);if(available.length<4)return fail('Seviye kelimeleri yüklenemedi.',503);}
   else{
     let bankQuery=db.from(a.teacher_portal_access_id&&classNo===7&&game!=='ba'&&game!=='kp'?'teacher_grade7_word_bank':'word_bank').select('english,turkish,class_no,unit_no').eq('active',true);
     bankQuery=game==='kp'?bankQuery.in('class_no',[1,2,3,4,5,6,7,8]):bankQuery.eq('class_no',classNo);
     const bank=await bankQuery.in('unit_no',units).limit(5000);
     if(bank.error)return fail('Kelime havuzu yüklenemedi.',503);
     available=(bank.data||[]).filter(w=>w.english?.trim()&&w.turkish?.trim()).map(w=>({en:w.english.trim(),tr:w.turkish.trim()}));
   }
   let words=[],stop=Number(body.stopNo)||0,commonEnrollment=null;
   if(game==='ba'){
    const door=ctx.data.units.findIndex(row=>row.includes(stop)),unit=Math.floor((stop-200000)%10000/100),part=stop%100-51;
    if(door<0||classNo!==Math.floor((stop-200000)/10000)||units.length!==1||units[0]!==unit||part<0||part>48)return fail('Geçersiz parkur durağı.',403);
   // A resumed school session must always use the deck already stored for its run.
   if(body.schoolVersion===9){
    const saved=await db.from('dm_verified_runs').select('game,class_no,units,stop_no,deck,answers,expires_at').eq('student_id',a.student_id).eq('run_id',run).maybeSingle();
    if(saved.error)return fail('Oyun oturumu yüklenemedi.',503);
    const old=saved.data;
    if(old){
     if(old.game!==game||Number(old.class_no)!==classNo||Number(old.stop_no)!==stop||JSON.stringify(old.units)!==JSON.stringify(units)||old.deck?.[0]?.schoolVersion!==9||Date.parse(old.expires_at)<Date.now())return fail('Oyun oturumu sona erdi veya kapsamı değişti.',409);
     return json({ok:true,answersInClaim:true,total:old.deck.length,words:old.deck[0].cards,tasks:old.deck,answers:old.answers,slots:old.deck.map((t,slot)=>({slot,en:t.en,kind:t.kind,pairs:t.pairs}))});
    }
   }
    const path=await loadStartPath(db,a.student_id,ctx.data);
    if(body.routeMixVersion===1&&!a.teacher_portal_access_id){
     const result=await db.from('dm_thematic_enrollment').select('unified_route_version,inherited_count,start_chapter').eq('actor_key','s:'+a.student_id).maybeSingle();
     if(result.error)return fail('Parkur ilerlemesi alınamadı.',503);
     if(result.data?.unified_route_version===1)commonEnrollment=result.data;
    }
    if(body.routeMixVersion===1&&body.routeFrontierVersion===1&&!commonEnrollment&&!a.teacher_portal_access_id)return fail('Ortak parkuru yenile ve tekrar dene.',409);
    if(commonEnrollment&&body.routeFrontierVersion===1){
     const story=await db.from('papi_story_progress').select('chapter').eq('actor_key','s:'+a.student_id).eq('completed',true).gte('chapter',1000).limit(1000);
     if(story.error)return fail('Parkur ilerlemesi alınamadı.',503);
     const done=(story.data||[]).map(r=>Number(r.chapter));
     for(let i=0;i<Number(commonEnrollment.inherited_count||0);i++)done.push(1000+i);
     const frontier=unifiedFrontier(UNIFIED_CONTENT.order,path,ctx.data.done,done,commonEnrollment.start_chapter);
     if(!unifiedStopAllowed(UNIFIED_CONTENT.order,frontier,stop))return fail('Önce sıradaki durağı tamamla.',403);
    }else{const problem=schoolStopProblem(path,ctx.data,stop);if(problem)return fail(problem,403);}
    const baseWords=[...new Map(available.map(w=>[key(w.en),w])).values()].sort((a,b)=>a.en.localeCompare(b.en,'en')),size=classNo>=9?5:4,baseCount=Math.ceil(baseWords.length/size);
    const schoolV9=body.schoolVersion===9;
    const mixed=part>=baseCount&&[1,3,7,8].includes(classNo)&&part<baseCount*2;
    let ids=[],banks=[];
    if(mixed||(schoolV9&&part<baseCount&&baseWords.length<size)){
      const all=await db.from('word_bank').select('english,turkish,unit_no').eq('active',true).eq('class_no',classNo).order('unit_no').limit(5000);
      if(all.error)return fail('Sınıf kelimeleri yüklenemedi.',503);
      const rows=(all.data||[]).filter(w=>w.english?.trim()&&w.turkish?.trim()&&w.unit_no>0);
      ids=[...new Set(rows.map(w=>Number(w.unit_no)))].sort((a,b)=>a-b);
      banks=ids.map(id=>[...new Map(rows.filter(w=>Number(w.unit_no)===id).map(w=>[key(w.english),{en:w.english.trim(),tr:w.turkish.trim()}])).values()].sort((a,b)=>a.en.localeCompare(b.en,'en')));
    }
    if(part<baseCount){
      words=schoolV9?globalThis.DMSchoolCurriculum.stopWords(baseWords,part,banks.flat(),size):
        baseWords.slice(part*4,part*4+4+(baseWords.length%4===1&&part===baseCount-2?1:0));
    }else if(mixed){
      const i=ids.filter(id=>id<unit).reduce((sum,id)=>sum+Math.ceil(banks[ids.indexOf(id)].length/4),0)+part-baseCount,seen=new Set();
      for(let round=0;words.length<4&&round<100;round++)for(let j=0;j<banks.length&&words.length<4;j++){
        const list=banks[(i+j)%banks.length],w=list[(Math.floor(i/banks.length)+round)%list.length];
        if(w&&!seen.has(key(w.en))){words.push(w);seen.add(key(w.en));}
      }
    }
   }else{
    if(!Array.isArray(body.words)||body.words.length<1||body.words.length>32)return fail('Geçersiz soru listesi.',400);
    let eligible=available;
    if(['tren','cumle'].includes(game))eligible=available.filter(w=>w.en.split(/\s+/).length>=3&&w.en.split(/\s+/).length<=9);
    if(game==='dikte')eligible=available.filter(w=>/^[a-zA-Z]{3,10}$/.test(w.en));
    if(game==='kelimebul')eligible=available.filter(w=>/^[a-zA-Z]{3,9}$/.test(w.en));
    if(game==='harfbahcesi')eligible=available.filter(w=>/^[a-zA-Z]{2,12}$/.test(w.en));
    if(game==='asmaca')eligible=available.filter(w=>w.en.replace(/[^a-zA-Z]/g,'').length>=3);
    if(game==='bosluk'){const plain=available.filter(w=>w.en.length>=3&&!w.en.includes(' ')&&!w.en.includes("'"));if(plain.length>=5)eligible=plain;}
    const expected=Math.min(game==='kp'?1:12,new Set(eligible.map(w=>key(w.en))).size);
    if(game==='kp'?body.words.length<expected||body.words.length>12:body.words.length!==expected)return fail('Soru oturumu eksik. Oyunu yeniden başlat.',400);
    const seen=new Set();for(const requested of body.words){const w=eligible.find(w=>key(w.en)===key(requested.en)&&norm(w.tr)===norm(requested.tr));if(!w||seen.has(key(w.en)))return fail('Sorular etkin kelime havuzuyla uyuşmuyor.',400);seen.add(key(w.en));words.push(w);}
   }
   if(!words.length)return fail('Bu bölümde soru bulunamadı.',400);
   // All source words remain in the deck; an extra existing thematic card is added only
   // on a new unified personal run, after the immutable saved-run lookup above.
   let routeMixed=false;
   if(game==='ba'&&body.schoolVersion===9&&body.routeMixVersion===1&&!a.teacher_portal_access_id){
    const candidates=commonEnrollment?(UNIFIED_CONTENT.schoolCandidates[classNo+':'+units[0]]||[]):[];
    const start=Math.abs(stop)%Math.max(1,candidates.length);
    for(let k=0;k<candidates.length;k++){
     const card=candidates[(start+k)%candidates.length];
     if(words.some(w=>norm(w.en)===norm(card.en)||norm(w.tr)===norm(card.tr)))continue;
     words=[...words,card];routeMixed=true;break;
    }
   }
   const deck=game==='ba'&&body.schoolVersion===9?globalThis.DMSchoolCurriculum.build(words,available,stop,classNo<9&&body.routeVisualQuestions===true,routeMixed):compile(game,words);
   if(soloStage){if(deck.length!==12)return fail('Seviye 12 soru içermeli.',400);for(const t of deck){t.soloLevel=soloStage.number;if(soloKey!==game)t.soloVariant=soloKey;}}
   const rpc=a.teacher_portal_access_id?'dm_teacher_verified_start':['canavar','kule','fener'].includes(game)?'dm_arcade_verified_start':body.energyV2Client===true?'dm_personal_verified_start':'dm_verified_start';
   const r=await db.rpc(rpc,{actor:a.student_id,run_key:run,game_code:game,cls:classNo,unit_ids:units,stop_id:stop,tasks:deck,...(rpc==='dm_personal_verified_start'&&typeof body.virtualDuelId==='string'&&/^[0-9a-f-]{36}$/i.test(body.virtualDuelId)?{p_virtual_duel:body.virtualDuelId}:{})});
   if(r.error)return fail(rpc==='dm_personal_verified_start'||['canavar','kule','fener'].includes(game)?r.error.message:'Oyun oturumu kaydedilemedi.',409);
   return json({ok:true,answersInClaim:true,total:deck.length,words,...(body.schoolVersion===9?{tasks:deck}:{}),slots:deck.map((w,i)=>({slot:i,en:w.en,kind:w.kind,pairs:w.pairs})),...r.data});
  }
  const r=await db.from('dm_verified_runs').select('game,class_no,units,stop_no,deck,answers,expires_at').eq('student_id',a.student_id).eq('run_id',run).maybeSingle();
  if(r.error)return fail('Cevap doğrulanamadı.',503);if(!r.data||Date.parse(r.data.expires_at)<Date.now())return fail('Oyun oturumu sona erdi. Yeniden başlat.');
  if(retiredForActor(r.data.game,a,r.data.deck?.[0]?.soloVariant))return fail('Bu oyun artık öğrenci hesabında sunulmuyor.',410);
  if(op==='verifiedGameStatus')return json({ok:true,answersInClaim:true,...(r.data.deck[0]?.schoolVersion===9?{tasks:r.data.deck,words:r.data.deck[0].cards,answers:r.data.answers}:{}),game:r.data.game,classNo:r.data.class_no,units:r.data.units,stopNo:r.data.stop_no,slots:r.data.deck.map((t,slot)=>({slot,en:t.en,kind:t.kind,pairs:t.pairs}))});
  /* [Kota 28 Eki 2026] Toplu cevap: tek istekte sıralı birden çok cevap. Her cevap tek cevaptaki gibi sunucuda
     puanlanır ve dm_verified_answer ile kaydedilir (parkurda enerji de orada düşer). İlk hatada durur; o ana kadar
     işlenenler results içinde döner, istemci kalanları kuyrukta tutar. */
  if(op==='verifiedGameAnswers'){const out=await applyAnswers(a,run,r.data,body.answers);if(!out.ok){const {status,...rest}=out;return json(rest,status);}return json(out);}
  const slot=Number(body.slot),task=r.data.deck[slot];if(!Number.isInteger(slot)||!task)return fail('Geçersiz soru.',400);
  const g=grade(task,body.answer,r.data.game);if(!g.valid)return fail('Geçersiz cevap biçimi.',400);
  const result=await db.rpc('dm_verified_answer',{actor:a.student_id,run_key:run,slot_no:slot,event_key:String(body.eventId||''),is_correct:g.correct,is_complete:g.complete});
  if(result.error)return fail(result.error.message,409);return json({ok:true,...result.data});
 }};
}
