const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{stripTypeScriptTypes}=require('node:module');
const DATA=require('../ingilizce/thematic-curriculum.json'),CORE=require('../ingilizce/learning-core.js');
function fixture(options={}){const tables={portal_sessions:[{token_hash:require('node:crypto').createHash('sha256').update('token').digest('hex'),role:'student',student_id:'00000000-0000-4000-8000-000000000001',expires_at:'2099-01-01'}],students:[{id:'00000000-0000-4000-8000-000000000001',role:'student',status:'approved'}],teachers:[],papi_story_progress:[],dm_thematic_enrollment:[]};let rewards=0,cost=0;const calls=[];
const match=(r,p)=>Object.entries(p).every(([k,v])=>['select','order','limit'].includes(k)||!String(v).includes('.')||String(v).startsWith('eq.')?(['select','order','limit'].includes(k)||r[k]===String(v).slice(3)||String(r[k])===String(v).slice(3)):v.startsWith('lt.')?r[k]<+v.slice(3):v.startsWith('gte.')?r[k]>=+v.slice(4):true);
const db={select:async(t,p)=>(tables[t]||[]).filter(r=>match(r,p)).map(r=>structuredClone(r)),insert:async(t,r)=>{if(tables[t].some(x=>x.actor_key===r.actor_key&&(t!=='papi_story_progress'||x.chapter===r.chapter)))return [];const row={questions_seen:0,charged_cursor:-1,last_reward:{},mistakes:0,route_combo:0,...structuredClone(r)};tables[t].push(row);return [structuredClone(row)];},update:async(t,p,r)=>{const a=tables[t].filter(x=>match(x,p));a.forEach(x=>Object.assign(x,r));return structuredClone(a);},rpc:async(name,b)=>{if(name==='dm_progress_context')return options.progress||{};calls.push(b);assert.equal(name,options.legacy?'dm_story_apply':'dm_thematic_fair_step');const r=tables.papi_story_progress.find(x=>x.actor_key===b.owner_key&&x.chapter===b.chapter_no);if(r.cursor!==b.expected_cursor||r.version!==b.expected_version)return {ok:true,stale:true,progress:structuredClone(r)};if(b.is_question&&r.charged_cursor!==r.cursor){r.questions_seen++;r.charged_cursor=r.cursor;cost++;tables.students[0].energy=(tables.students[0].energy??30)-1;}if(b.is_question)r.route_combo=(b.combo_correct??b.answer_correct)?r.route_combo+1:0;if(b.answer_correct)r.cursor++;else r.mistakes++;const comboGain=b.is_question&&r.route_combo>0&&r.route_combo%5===0?1:0;if(comboGain)tables.students[0].energy++;r.version++;const finished=r.cursor>=b.step_count;if(finished&&!r.reward_claimed){rewards++;r.last_reward={xp:30,gold:0};}if(finished){r.completed=true;r.reward_claimed=true;}return {ok:true,correct:b.answer_correct,finished,combo:r.route_combo,comboGain,enerjiKalan:tables.students[0].energy??30,enerjiMax:30,progress:structuredClone(r),reward:r.last_reward};}};
const context={DATA,UNIFIED_CONTENT:require('../supabase/functions/thematic-learning/unified-route-content.json'),crypto,TextEncoder,Request,Response,URLSearchParams,console,DMLearningCore:CORE,DMThematicV8Candidate:require('../ingilizce/thematic-v8-candidate.js'),...(options.legacy?{Deno:{env:{get:key=>key==='DM_THEMATIC_FIRST_ATTEMPT_LEDGER'?'false':undefined}}}:{})};vm.createContext(context);const src=stripTypeScriptTypes(fs.readFileSync('supabase/functions/thematic-learning/core.ts','utf8').replace(/^import[^\n]+\n/gm,''),{mode:'transform'}).replaceAll('export ','');vm.runInContext(fs.readFileSync('supabase/functions/thematic-learning/start-path.mjs','utf8').replaceAll('export ','')+'\n'+fs.readFileSync('supabase/functions/thematic-learning/unified-access.mjs','utf8').replaceAll('export ','')+'\n'+src+';globalThis.handler=thematicHandler;',context);const h=context.handler(db);return {tables,calls,get rewards(){return rewards},get cost(){return cost},async req(b){const response=await h(new Request('https://test/thematic-learning',{method:'POST',body:JSON.stringify({t:'token',deckVersion:7,...b})}));return {status:response.status,d:await response.json()};}};}
test('412 unique chapters compile exactly one teaching step and eleven valid questions each',()=>{assert.equal(DATA.themes.length,46);assert(DATA.themes.every(t=>[1,6].includes(t.topics.length)));assert.equal(DATA.chapters.length,412);assert.equal(DATA.chapters.filter(c=>c.themeReview?.length===6).length,32);let count=0,images=0;for(const [i,c] of DATA.chapters.entries()){assert.equal(c.routeNumber,i+1);const deck=CORE.deck(c,DATA.chapters.find(x=>x.id===c.previousId));assert.equal(deck.length,12);assert.equal(deck[0].kind,'teach');assert.equal(deck.filter(t=>t.kind!=='teach').length,11);assert.equal(DATA.chapters.filter(x=>x.themeId===c.themeId).length,DATA.themes.find(t=>t.id===c.themeId).topics.length*2);for(const t of deck){if(t.kind==='choice'){assert(t.options.length>=2);assert(t.options.includes(t.answer));assert.equal(new Set(t.options).size,t.options.length);}const answer=t.kind==='teach'?true:t.kind==='match'?t.pairs:t.kind==='review'?t.cards.map(c=>c.tr):t.answer;assert(CORE.grade(t,answer).correct);if(t.kind!=='teach')count++;if(t.picture||t.images)images++;}}assert.equal(count,4532);assert(images>=50);assert.equal(fs.readFileSync('ingilizce/learning-core.js','utf8'),fs.readFileSync('supabase/functions/thematic-learning/learning-core.js','utf8'));assert.deepEqual(DATA,require('../supabase/functions/thematic-learning/curriculum.json'));});
test('expired and inactive accounts fail before enrollment or progress changes',async()=>{const f=fixture();f.tables.portal_sessions[0].expires_at='2000-01-01';assert.equal((await f.req({action:'status'})).status,401);assert.equal(f.tables.dm_thematic_enrollment.length,0);f.tables.portal_sessions[0].expires_at='2099-01-01';f.tables.students[0].status='pending';assert.equal((await f.req({action:'status'})).status,403);assert.equal(f.tables.dm_thematic_enrollment.length,0);});
test('sequential unlocks, resume, stale retries, server grading and one-shot reward survive a full section',async()=>{const f=fixture();assert.equal((await f.req({action:'open',chapter:1002})).status,403);let r=(await f.req({action:'open',chapter:1000})).d;const deck=CORE.deck(DATA.chapters[0]);r=(await f.req({action:'advance',chapter:1000,cursor:r.cursor,version:r.version,answer:true})).d;assert.equal(r.cursor,1);let wrong=await f.req({action:'advance',chapter:1000,cursor:r.cursor,version:r.version,answer:deck[1].options.find(x=>x!==deck[1].answer),xp:9999,student_id:'other'});assert.equal(wrong.d.cursor,1);assert.equal(wrong.d.accepted,false);r=wrong.d;const saved=(await f.req({action:'open',chapter:1000})).d;assert.equal(saved.version,r.version);assert.equal(saved.cursor,1);for(let i=1;i<12;i++){const t=deck[i],old={cursor:r.cursor,version:r.version};r=(await f.req({action:'advance',chapter:1000,...old,answer:t.kind==='match'?t.pairs:t.kind==='review'?t.cards.map(c=>c.tr):t.answer})).d;assert.equal(r.cursor,i+1);if(i===2){const dup=(await f.req({action:'advance',chapter:1000,...old,answer:t.answer})).d;assert(dup.stale);}}assert(r.finished);assert.equal(f.rewards,1);assert.equal(f.cost,11);assert(f.calls.every(c=>c.owner_key==='s:00000000-0000-4000-8000-000000000001'&&c.step_count===12&&c.question_count===11));assert.equal((await f.req({action:'open',chapter:1001})).status,200);r=(await f.req({action:'open',chapter:1000})).d;assert(r.replay);for(let i=0;i<12;i++){const t=deck[i];r=(await f.req({action:'advance',chapter:1000,cursor:r.cursor,version:r.version,answer:t.kind==='teach'?true:t.kind==='match'?t.pairs:t.kind==='review'?t.cards.map(c=>c.tr):t.answer})).d;}assert.equal(f.rewards,1);});
test('legacy completion inheritance is snapshotted once and cannot mint replay rewards',async()=>{const f=fixture(),owner='s:00000000-0000-4000-8000-000000000001';f.tables.papi_story_progress.push({actor_key:owner,chapter:0,completed:true,cursor:9},{actor_key:owner,chapter:1,completed:true,cursor:9});let r=(await f.req({action:'status'})).d;assert.equal(r.inherited,2);assert.equal(r.progress.filter(x=>x.inherited).length,2);f.tables.papi_story_progress.push({actor_key:owner,chapter:2,completed:true,cursor:9});assert.equal((await f.req({action:'status'})).d.inherited,2);assert.equal((await f.req({action:'open',chapter:1002})).status,200);const x=(await f.req({action:'open',chapter:1000})).d;assert(x.replay);assert(f.tables.papi_story_progress.find(x=>x.chapter===1000).reward_claimed);assert.equal((await f.req({action:'open',chapter:1004})).status,403);});
test('forged correct answers and repeated match pairs are rejected',()=>{const a=CORE.deck(DATA.chapters[0]);assert.equal(CORE.grade(a[1],{answer:a[1].answer}).valid,false);assert.equal(CORE.grade(a[1],'forged').valid,false);const m=a.find(t=>t.kind==='match');assert.equal(CORE.grade(m,[m.pairs[0],m.pairs[0],m.pairs[0]]).correct,false);});

test('final review has two choices for each learned expression and accepts wrong choices without retry',()=>{for(const chapter of DATA.chapters){const task=CORE.deck(chapter).at(-1);assert.equal(task.kind,'review');assert.equal(task.cards.length,chapter.cards.length);for(const card of task.cards){assert.equal(card.options.length,2);assert.equal(new Set(card.options).size,2);assert(card.options.includes(card.tr));}assert(CORE.grade(task,task.cards.map(c=>c.options.find(o=>o!==c.tr))).correct);assert(!CORE.grade(task,[]).valid);assert(!CORE.grade(task,task.cards.map(()=> 'forged')).valid);}});
test('old completed chapters replay without a second reward and in-progress v5 resumes with final review',async()=>{const f=fixture();let r=(await f.req({action:'open',chapter:1000,deckVersion:5})).d;const row=f.tables.papi_story_progress[0];row.cursor=9;row.version++;r=(await f.req({action:'open',chapter:1000})).d;assert.equal(r.cursor,9);assert.equal(r.deckVersion,5);assert.equal((await f.req({action:'advance',chapter:1000,cursor:r.cursor,version:r.version,answer:'x',deckVersion:5})).status,400);row.deck_version=5;row.cursor=10;row.completed=true;row.reward_claimed=true;row.version++;r=(await f.req({action:'open',chapter:1000})).d;assert.equal(r.cursor,0);assert(r.replay);assert.equal(r.deckVersion,7);assert(row.reward_claimed);assert.equal(f.rewards,0);});

test('letter tasks preserve the phrase, hide exactly 3–4 letters and never use short targets',()=>{for(const c of DATA.chapters){const t=CORE.deck(c).find(t=>t.kind==='letters');assert(t);const count=(t.en.match(/[a-z]/gi)||[]).length;assert(count>=6);assert.equal(t.missing.length,count>=13?4:3);assert.equal(new Set(t.missing).size,t.missing.length);assert(t.missing.every(i=>/[a-z]/i.test(t.en[i])));assert(count-t.missing.length>=3);assert(CORE.grade(t,t.en).correct);assert(!CORE.grade(t,'wrong letters').correct);const tokens=[...t.tokens];for(const i of t.missing){const at=tokens.indexOf(t.en[i]);assert(at>=0);tokens.splice(at,1);}}});
test('v5 and v6 decks keep their cursor meanings during gradual client upgrade',async()=>{const f=fixture();let r=(await f.req({action:'open',chapter:1000,deckVersion:6})).d;assert.equal(r.deckVersion,6);assert.equal(CORE.deck(DATA.chapters[0],null,5).length,10);const old=CORE.deck(DATA.chapters[0],null,6);assert.equal(old.length,11);assert.equal(old[10].kind,'review');const row=f.tables.papi_story_progress[0];row.cursor=10;row.version++;r=(await f.req({action:'open',chapter:1000})).d;assert.equal(r.cursor,10);assert.equal(r.deckVersion,6);assert.equal(CORE.deck(DATA.chapters[0])[10].kind,'letters');assert.equal((await f.req({action:'advance',chapter:1000,cursor:10,version:r.version,deckVersion:6,answer:[]})).status,400);});
test('wallet balances come from the authenticated account and preserve energy above cap',async()=>{const f=fixture(),s=f.tables.students[0];Object.assign(s,{energy:24,energy_max:30,energy_updated_at:new Date().toISOString()});f.tables.extra_data=[{student_id:s.id,key_name:'yo',value:{altin:849,totalXp:999}},{student_id:'other',key_name:'yo',value:{altin:999999}}];let r=(await f.req({action:'open',chapter:1000,student_id:'other',gold:999999})).d;assert.equal(r.wallet.energy,24);assert.equal(r.wallet.gold,849);assert.equal(r.wallet.energyMax,30);assert.equal(r.wallet.combo,0);s.energy=40;r=(await f.req({action:'open',chapter:1000})).d;assert.equal(r.wallet.energy,40);});
test('wrong final review advances but cannot complete a five-answer combo',async()=>{const f=fixture();await f.req({action:'open',chapter:1000});const row=f.tables.papi_story_progress[0];row.cursor=11;row.route_combo=4;const t=CORE.deck(DATA.chapters[0]).at(-1),answer=t.cards.map(c=>c.options.find(o=>o!==c.tr));const r=(await f.req({action:'advance',chapter:1000,cursor:11,version:row.version,answer,combo_correct:true})).d;assert(r.accepted);assert(r.finished);assert.equal(r.combo,0);assert.equal(r.comboGain,0);assert.equal(f.calls.at(-1).combo_correct,false);assert.equal(f.rewards,1);});

test('older v6 clients also cannot gain a combo from a wrong review',async()=>{const f=fixture();await f.req({action:'open',chapter:1000,deckVersion:6});const row=f.tables.papi_story_progress[0];row.cursor=10;row.route_combo=4;const t=CORE.deck(DATA.chapters[0],null,6).at(-1);const r=(await f.req({action:'advance',chapter:1000,deckVersion:6,cursor:10,version:row.version,answer:t.cards.map(c=>c.options.find(o=>o!==c.tr))})).d;assert(r.finished);assert.equal(r.combo,0);assert.equal(f.calls.at(-1).combo_correct,false);});

test('server-only ledger flag switches the atomic RPC without trusting client scores',async()=>{
 const f=fixture();
 let p=(await f.req({action:'open',chapter:1000})).d;
 p=(await f.req({action:'advance',chapter:1000,cursor:p.cursor,version:p.version,answer:true})).d;
 const task=CORE.deck(DATA.chapters[0])[1],bad=task.options.find(o=>o!==task.answer);
 p=(await f.req({action:'advance',chapter:1000,cursor:p.cursor,version:p.version,answer:bad,firstCorrect:11,recovered:true})).d;
 assert.equal(p.cursor,1);
 assert.equal(f.calls.length,2);
 assert.equal(f.calls[1].combo_correct,false);
 assert.equal(f.calls[1].question_count,11);
 assert(!('firstCorrect' in f.calls[1]));
 assert(!('recovered' in f.calls[1]));
});

test('emergency rollback flag retains the legacy transactional RPC',async()=>{
 const f=fixture({legacy:true});
 let r=(await f.req({action:'open',chapter:1000})).d;
 r=(await f.req({action:'advance',chapter:1000,cursor:r.cursor,version:r.version,answer:true})).d;
 assert.equal(r.cursor,1);
 assert.equal(f.calls.length,1);
});

test('opening a partially answered older deck never changes its question version',async()=>{
 const f=fixture(),owner='s:00000000-0000-4000-8000-000000000001';
 f.tables.papi_story_progress.push({actor_key:owner,chapter:1000,cursor:2,completed:false,version:4,deck_version:6,questions_seen:1,charged_cursor:1,mistakes:0,route_combo:0,replay:false,last_reward:{}});
 const result=await f.req({action:'open',chapter:1000});
 assert.equal(result.status,200);
 assert.equal(result.d.deckVersion,6);
 assert.equal(result.d.cursor,2);
 assert.equal(f.tables.papi_story_progress[0].version,4);
 const incompatible=await f.req({action:'advance',chapter:1000,cursor:2,version:4,answer:'anything'});
 assert.equal(incompatible.status,409);
});

test('version 8 opens as fourteen stage course after server migration',async()=>{const f=fixture();const result=await f.req({action:'open',chapter:1000,deckVersion:8});assert.equal(result.status,200);assert.equal(result.d.deckVersion,8);assert.equal(result.d.cursor,0);assert.equal(f.rewards,0);assert.equal(f.cost,0);});
test('class 1–8 students need the starting test for every learning-route step, even chapters opened before the rule',async()=>{const f=fixture(),owner='s:00000000-0000-4000-8000-000000000001';f.tables.students[0].class_no=7;f.tables.extra_data=[];f.tables.papi_story_progress.push({actor_key:owner,chapter:1000,cursor:3,completed:false,version:2,deck_version:7});let r=await f.req({action:'open',chapter:1000});assert.equal(r.status,403);assert.equal(r.d.needsTest,true);r=await f.req({action:'advance',chapter:1000,cursor:3,version:2,answer:true});assert.equal(r.status,403);assert.equal(f.tables.papi_story_progress[0].cursor,3,'progress kept');const test={student_id:'00000000-0000-4000-8000-000000000001',key_name:'placement_start_v1',value:{version:'starting-point-20261018-v1',total:24,level:'A2',completedAt:'2026-10-20T12:00:00Z'}};f.tables.extra_data.push(test);r=await f.req({action:'open',chapter:1000});assert.equal(r.status,403,'a test from before the rule does not count');test.value.completedAt='2026-10-20T13:00:00Z';r=await f.req({action:'open',chapter:1000});assert.equal(r.status,200);assert.equal(r.d.cursor,3,'resumes where it stopped');});

test('intermediate wrong clicks reset only the authenticated current combo, without advancing or charging',async()=>{const f=fixture();let r=(await f.req({action:'open',chapter:1000})).d;const row=f.tables.papi_story_progress[0];row.cursor=4;row.route_combo=4;const before={cursor:row.cursor,version:row.version,cost:f.cost};r=(await f.req({action:'comboReset',chapter:1000,cursor:row.cursor,version:row.version,student_id:'other'})).d;assert.equal(r.combo,0);assert.equal(r.cursor,before.cursor);assert.equal(r.version,before.version);assert.equal(f.cost,before.cost);row.route_combo=3;r=(await f.req({action:'comboReset',chapter:1000,cursor:row.cursor-1,version:row.version})).d;assert(r.stale);assert.equal(row.route_combo,3);assert.equal(f.rewards,0);});

test('explicit start is persisted for the authenticated learner at any chapter without awarding skipped stops',async()=>{
 const f=fixture(),chapter=DATA.chapters.find(c=>c.cefr==='B2'&&c.part===2)||DATA.chapters.at(-3);
 f.tables.students[0].class_no=7;
 assert.equal((await f.req({action:'open',chapter:chapter.id})).status,403);
 const selection=await f.req({action:'startHere',chapter:chapter.id,student_id:'someone-else',xp:9999});
 assert.equal(selection.status,200);assert.equal(selection.d.startChapter,chapter.id);
 assert.equal(f.tables.dm_thematic_enrollment.length,1);
 assert.equal(f.tables.dm_thematic_enrollment[0].actor_key,'s:'+f.tables.students[0].id);
 assert.equal(f.tables.dm_thematic_enrollment[0].start_chapter,chapter.id);
 assert.equal(f.tables.papi_story_progress.length,0);assert.equal(f.rewards,0);assert.equal(f.cost,0);
 const status=(await f.req({action:'status'})).d;
 assert.equal(status.startChapter,chapter.id);assert.equal(status.currentChapter,chapter.id);
 assert.equal(status.access.learningRoute,'open');assert.equal(status.progress.length,0);
 assert.equal((await f.req({action:'open',chapter:chapter.id})).status,200);
 assert.equal(f.tables.students[0].class_no,7);
});
test('a chosen late chapter unlocks the next in order, survives status reloads and never jumps back to an earlier gap',async()=>{
 const f=fixture(),index=200,chapter=DATA.chapters[index];
 await f.req({action:'startHere',chapter:chapter.id});
 assert.equal((await f.req({action:'open',chapter:DATA.chapters[index+2].id})).status,403);
 let r=(await f.req({action:'open',chapter:chapter.id})).d;
 const deck=CORE.deck(chapter,DATA.chapters[index-1]);
 for(const task of deck){const answer=task.kind==='teach'?true:task.kind==='match'?task.pairs:task.kind==='review'?task.cards.map(c=>c.tr):task.answer;r=(await f.req({action:'advance',chapter:chapter.id,cursor:r.cursor,version:r.version,answer})).d;}
 assert(r.finished);assert.equal(f.rewards,1);
 const status=(await f.req({action:'status'})).d;assert.equal(status.startChapter,chapter.id);assert.equal(status.currentChapter,DATA.chapters[index+1].id);
 assert.equal(status.progress.some(p=>p.chapter===1000),false);
 assert.equal((await f.req({action:'open',chapter:DATA.chapters[index+1].id})).status,200);
});
test('chosen routes cross CEFR boundaries in order and can choose an earlier start without erasing progress',async()=>{
 const f=fixture(),index=DATA.chapters.findIndex(c=>c.cefr==='B1')-1,chapter=DATA.chapters[index];
 await f.req({action:'startHere',chapter:chapter.id});await f.req({action:'open',chapter:chapter.id});
 const row=f.tables.papi_story_progress[0];row.completed=true;row.cursor=12;row.reward_claimed=true;
 assert.equal((await f.req({action:'status'})).d.currentChapter,DATA.chapters[index+1].id);
 assert.equal((await f.req({action:'open',chapter:DATA.chapters[index+1].id})).status,200);
 await f.req({action:'startHere',chapter:DATA.chapters[5].id});
 assert.equal((await f.req({action:'status'})).d.currentChapter,DATA.chapters[5].id);
 assert.equal(f.tables.papi_story_progress.find(x=>x.chapter===chapter.id).completed,true);
 assert.equal(f.rewards,0);assert.equal(f.cost,0);
});
test('invalid, frozen, expired and classroom identities cannot save a learning start',async()=>{
 for(const change of [f=>f.tables.students[0].frozen_at='2026-11-14',f=>f.tables.portal_sessions[0].expires_at='2000-01-01',f=>f.tables.portal_sessions[0].teacher_portal_access_id='classroom']){
  const f=fixture();change(f);assert.notEqual((await f.req({action:'startHere',chapter:1200})).status,200);assert.equal(f.tables.dm_thematic_enrollment.length,0);
 }
 const f=fixture();assert.equal((await f.req({action:'startHere',chapter:999999})).status,400);
 assert.equal(f.tables.dm_thematic_enrollment[0]?.start_chapter,undefined);
});

test('unified route activates only the authenticated enrollment, adds an existing card to a new deck and preserves old sessions',async()=>{
 const f=fixture(),mix={unifiedRoute:true,routeMixVersion:1,deckVersion:8,routeVisualQuestions:2,routeDistinctTargets:true};
 const old=await f.req({action:'open',chapter:1000,deckVersion:7});assert.equal(old.status,200);
 const status=await f.req({action:'status',...mix});assert.equal(status.status,200);assert.equal(status.d.routeMixVersion,1);assert.equal(status.d.routeOrder.length,1835);
 const resumed=await f.req({action:'open',chapter:1000,...mix});assert.equal(resumed.status,200);assert.equal(resumed.d.mixedCard,undefined);
 const row=f.tables.papi_story_progress[0];row.completed=true;row.reward_claimed=true;row.cursor=14;
 const mixed=await f.req({action:'open',chapter:1001,...mix});assert.equal(mixed.status,200);assert.equal(mixed.d.routeMixVersion,1);
 const mixedCard=require('../supabase/functions/thematic-learning/unified-route-content.json').thematicExtra['1001'];assert.deepEqual(mixed.d.mixedCard,mixedCard);
 assert.equal((await f.req({action:'open',chapter:1001,deckVersion:8})).status,409);
 const deck=require('../ingilizce/thematic-v8-candidate.js').build({...DATA.chapters.find(c=>c.id===1001),mixedCard},DATA.chapters.find(c=>c.id===1000),3,DATA.chapters);
 let current=mixed.d;for(const task of deck){const answer=task.kind==='teach'?true:task.kind==='match'?task.pairs:task.kind==='review'?task.cards.map(c=>c.tr):task.answer;const response=await f.req({action:'advance',chapter:1001,cursor:current.cursor,version:current.version,answer,...mix});assert.equal(response.status,200);assert.equal(response.d.accepted,true);current=response.d;}
 assert.equal(current.completed,true);assert.equal(f.rewards,1);
 const replay=await f.req({action:'open',chapter:1001,...mix});assert.deepEqual(replay.d.mixedCard,mixedCard);assert.equal(replay.d.replay,true);
});

test('unified frontier unlocks missed past lessons without marking them complete or granting rewards',async()=>{
 const order=require('../supabase/functions/thematic-learning/unified-route-content.json').order;
 const prior=order.findIndex((id,i)=>i>180&&id>=210000&&order[i-1]<2000);
 const f=fixture({progress:{done:[order[prior],1000]}}),mix={unifiedRoute:true,routeMixVersion:1,routeFrontierVersion:1,deckVersion:8,routeVisualQuestions:2,routeDistinctTargets:true};
 const status=await f.req({action:'status',...mix});assert.equal(status.status,200);assert.equal(status.d.routeFrontier,prior+2);
 assert.equal(status.d.progress.length,0);assert.equal(f.rewards,0);
 const old=await f.req({action:'open',chapter:order[prior-1],...mix});assert.equal(old.status,200);assert.equal(old.d.completed,false);
 const future=order.slice(prior+2).find(n=>n<2000);
 assert.equal((await f.req({action:'open',chapter:future,...mix})).status,403);
 assert.equal(f.rewards,0);
});
