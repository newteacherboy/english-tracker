const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test'),{JSDOM}=require(process.env.DIJI_JSDOM||'jsdom');
const source=fs.readFileSync('ingilizce/premium-skill-games.js','utf8');
const turn=()=>new Promise(r=>setImmediate(r));
function fixture(handler){
 const dom=new JSDOM('<button id="origin">Oyna</button>',{url:'https://fixture.test',runScripts:'outside-only'}),w=dom.window,d=w.document,calls=[];
 w.eval("var aktifOgrenciAdi='Ada',apiURL='/diji-api';");w.localStorage.setItem('ing_token','fixture-token-long-enough');w.HTMLElement.prototype.getBoundingClientRect=function(){return {left:0,top:0,width:100,height:100}};
 w.setInterval=()=>0;w.dmKelimeGoluArt={ballMarkup:()=>'<svg/>',keeperMarkup:()=>'<svg/>'};w.fetch=async(url,options)=>{const b=JSON.parse(options.body);calls.push(b);return {ok:true,json:async()=>handler(b)}};w.eval(fs.readFileSync('ingilizce/word-goal-teams.js','utf8'));w.dmTeam={premiumTicket:async()=> 'team-ticket'};w.eval(source);
 return {w,d,calls,close:()=>{w.dmPremiumSkillGames.close();dom.window.close()}};
}
function connectScene(f){
 const frame=f.d.querySelector('.psg-3d-scene');
 assert(frame);
 assert.match(frame.getAttribute('src'),/word-goal-3d\/index\.html.*sahne=1/);
 assert.equal(f.d.querySelector('.psg-pitch'),null);
 const messages=[];
 frame.contentWindow.postMessage=data=>messages.push(data);
 const emit=(type,extra={})=>f.w.dispatchEvent(new f.w.MessageEvent('message',{
  origin:f.w.location.origin,source:frame.contentWindow,data:{channel:'dm-word-goal-scene',type,...extra}
 }));
 emit('ready');
 return {messages,emit};
}
const rounds=Array.from({length:4},(_,i)=>({en:'word'+i,options:['a','b','c','d'],answer:i}));
test('zero quota can resume a server-owned run, without grade/unit selectors',async()=>{
 const id='00000000-0000-4000-8000-000000000001';const f=fixture(b=>b.op==='status'?{ok:true,remaining:0,level:1,activeRunId:id}:{ok:true,runId:id,playedLevel:1,rounds,energy:20,energyMax:25});
 await f.w.dmPremiumSkillGames.open('word-goal',{team:true});f.d.querySelector('[data-team=besiktas]').click();assert.match(f.d.body.textContent,/Kaldığın oyuna devam et/);assert.equal(f.d.querySelectorAll('select').length,0);
 f.d.querySelector('.psg-actions button').click();await turn();assert.equal(f.calls[1].runId,id);assert.deepEqual(Array.from(connectScene(f).messages.find(d=>d.type==='question').options),['a','b']);f.close();
});
test('wrong goal shot moves keeper toward selected corner and pause blocks answers',async()=>{
 const f=fixture(b=>b.op==='status'?{ok:true,remaining:1,level:1}:{ok:true,runId:b.runId,playedLevel:1,rounds,energy:20,energyMax:25});
 await f.w.dmPremiumSkillGames.open('word-goal',{team:true});
 f.d.querySelector('.psg-actions button').click();assert.match(f.d.querySelector('[data-status]').textContent,/takımını seç/);
 f.d.querySelector('[data-team="goztepe"]').click();
 f.d.querySelector('.psg-actions button').click();await turn();
 const scene=connectScene(f);
 assert.equal(scene.messages.find(d=>d.type==='question').teamId,'goztepe');
 f.d.querySelector('[data-pause]').click();scene.emit('pick',{pick:1});assert(!scene.messages.some(d=>d.type==='shot'));
 f.d.querySelector('[data-resume]').click();scene.emit('pick',{pick:1});
 const shot=scene.messages.find(d=>d.type==='shot');
 assert.equal(shot.pick,1);assert.equal(shot.correct,false);
 const entry=JSON.parse(f.w.localStorage.getItem('dm-premium-skill:word-goal:Ada'));assert.deepEqual(entry.picks,[1]);assert.equal(entry.teamId,'goztepe');
 f.w.dmPremiumSkillGames.close();
 f.w.localStorage.removeItem('dm-premium-skill:word-goal:Ada');
 await f.w.dmPremiumSkillGames.open('word-goal',{team:true});
 assert.match(f.d.querySelector('.wg-team-picker summary').textContent,/Göztepe/);
 f.d.querySelector('[data-team="turkiye"]').click();
 await f.w.dmPremiumSkillGames.open('word-goal',{team:true});
 assert.match(f.d.querySelector('.wg-team-picker summary').textContent,/Türkiye A Millî Takımı/);
 f.w.aktifOgrenciAdi='Other';
 await f.w.dmPremiumSkillGames.open('word-goal',{team:true});
 assert.equal(f.d.querySelector('.wg-team-picker summary').textContent,'Takım seç');f.close();
});
test('uncertain start preserves ID and account change cannot reveal a stale response',async()=>{
 let starts=0,release;const f=fixture(b=>b.op==='status'?{ok:true,remaining:1,level:1}:++starts===1?{ok:false,mesaj:'Try again'}:new Promise(r=>release=()=>r({ok:true,runId:b.runId,playedLevel:1,rounds})));
 await f.w.dmPremiumSkillGames.open('word-goal',{team:true});f.d.querySelector('[data-team=besiktas]').click();f.d.querySelector('.psg-actions button').click();await turn();f.d.querySelector('.psg-actions button').click();await turn();
 assert.equal(f.calls[1].runId,f.calls[2].runId);f.w.aktifOgrenciAdi='Other';f.w.dmPremiumSkillGames.close();release();await turn();assert(!f.d.getElementById('premiumSkillGame'));f.close();
});
test('team goal intro shows Papi, all flagged teams and persisted level progress',async()=>{
 const f=fixture(()=>({ok:true,remaining:1,level:83}));await f.w.dmPremiumSkillGames.open('word-goal',{team:true});
 assert.equal(f.d.querySelector('.psg-intro-papi').getAttribute('src'),'profile-assets/papi-selam.png');
 assert.equal(f.d.querySelector('.psg-course progress').value,82);assert.match(f.d.querySelector('.psg-course').textContent,/Seviye 83/);assert.match(f.d.querySelector('.psg-course').textContent,/A1/);
 assert(f.d.querySelector('.psg-intro-goal'));assert.equal(f.d.querySelector('.psg-course [aria-current="step"] b').textContent,'83');
 assert.equal(f.d.querySelectorAll('[data-team] img[src^="data:image/svg+xml,"]').length,19);f.close();
});
test('saved success and failure use the common Papi result without claiming rewards again',async()=>{
 for(const passed of [true,false]){
  let presented,rewardClaims=0;const credits=[];const f=fixture(b=>b.op==='status'?{ok:true,remaining:1,level:3}:{ok:true,runId:b.runId,playedLevel:3,level:passed?4:3,teamPoints:10,result:{playedLevel:3,level:passed?4:3,correct:passed?12:8,wrong:passed?0:4,total:12,passed,stars:passed?3:1,xp:passed?24:10,gold:passed?6:2}});
  const buttons=f.d.createElement('div');buttons.innerHTML='<div id="genelSonucOverlay"><div class="gso-maskot"></div><button id="gsoDevamBtn"></button><button id="gsoTekrarBtn"></button></div>';f.d.body.append(buttons);
  f.w.dmTeam.credited=points=>credits.push(points);
  f.w.genelSonucEkraniGoster=()=>rewardClaims++;f.w.dmSonucA={showSaved:o=>presented=o};
  await f.w.dmPremiumSkillGames.open('word-goal',{team:true});f.d.querySelector('[data-team=besiktas]').click();f.d.querySelector('.psg-actions button').click();await turn();
  assert.equal(f.d.querySelector('.psg-result-3d').getAttribute('src'),passed?'papi-reward-v2.png':'papi-help-v2.png');assert(presented);assert.equal(presented.parkurGecti,passed);assert.equal(presented.savedReward.xp,passed?24:10);assert.equal(rewardClaims,0);assert(!f.d.getElementById('premiumSkillGame'));assert.equal(f.calls.length,2);
  assert.deepEqual(credits,[10]);
  assert.match(presented.resultNote,/Takımına \+10 puan/);
  assert.match(presented.resultNote,passed ? /Seviye 4 açıldı/ : /en az 9 doğru/);assert.equal(f.d.getElementById('gsoDevamBtn').textContent,passed?'SONRAKİ SEVİYE':'TEKRAR DENE');
  presented.devamFn();await turn();assert(f.d.querySelector('.psg-intro'));assert.equal(f.calls.at(-1).op,'status');f.close();
 }
});

test('Oyunlar uses the standalone 3D game and preserves team preference',async()=>{
 const f=fixture(()=>({ok:true,remaining:1}));
 try{
  f.w.eval(fs.readFileSync('ingilizce/kelime-golu.js','utf8'));
  await f.w.kelimeGoluAc();
  let frame=f.d.querySelector('#dmWordGoal3D iframe');
  assert.match(frame.getAttribute('src'),/word-goal-3d\/index\.html/);
  assert(!new URL(frame.src).searchParams.has('sahne'));
  assert.equal(f.d.querySelector('#premiumSkillGame'),null);
  assert.equal(f.calls.length,0);
  const emit=(type,teamId)=>f.w.dispatchEvent(new f.w.MessageEvent('message',{
   origin:f.w.location.origin,source:frame.contentWindow,data:{channel:'dm-word-goal-3d',type,teamId}
  }));
  emit('team-selected','fenerbahce');
  assert.equal(f.w.dmWordGoalTeams.savedTeam('Ada').id,'fenerbahce');
  f.w.dmPremiumSkillGames.close();
  await f.w.dmPremiumSkillGames.open('word-goal');
  frame=f.d.querySelector('#dmWordGoal3D iframe');
  const messages=[];
  frame.contentWindow.postMessage=data=>messages.push(data);
  emit('ready');
  assert.equal(messages.find(data=>data.type==='team-preference').teamId,'fenerbahce');
  emit('team-restored','besiktas');
  assert.equal(f.w.dmWordGoalTeams.savedTeam('Ada').id,'fenerbahce');
  emit('team-selected','besiktas');
  assert.equal(f.w.dmWordGoalTeams.savedTeam('Ada').id,'besiktas');
 }finally{f.close();}
});

test('Takımım keeps its intro, two targets and team ticket',async()=>{
 const f=fixture(b=>b.op==='status'?{ok:true,remaining:1,level:5}:{ok:true,runId:b.runId,playedLevel:5,rounds:[rounds[3],...rounds]});
 try{
  await f.w.dmPremiumSkillGames.open('word-goal',{team:true});
  assert.match(f.d.querySelector('.psg-course').textContent,/Seviye 5/);
  f.d.querySelector('[data-team="fenerbahce"]').click();
  f.d.querySelector('.psg-actions button').click();await turn();
  const scene=connectScene(f);
  assert.deepEqual(Array.from(scene.messages.find(d=>d.type==='question').options),['a','d']);
  scene.emit('pick',{pick:3});
  assert(!scene.messages.some(d=>d.type==='shot'));
  scene.emit('pick',{pick:1});
  const shot=scene.messages.find(d=>d.type==='shot');
  assert.equal(shot.pick,1);
  assert.equal(shot.correct,true);
  assert.deepEqual(JSON.parse(f.w.localStorage.getItem('dm-premium-skill:word-goal:Ada')).picks,[3]);
  assert.equal(f.calls[1].teamTicket,'team-ticket');
 }finally{f.close();}
});
