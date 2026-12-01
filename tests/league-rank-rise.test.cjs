const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const tick=()=>new Promise(setImmediate);
async function fixture({reduced=false,animation=true,sourceTop=500}={}){
 const dom=new JSDOM('<body><div id="tab-meduakis" class="active"></div></body>',{url:'https://app.test/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,root=w.document.getElementById('tab-meduakis'),moves=[],raf=[],timers=new Map();let timerId=0;
 let rank=8,requests=0;w.aktifOgrenciAdi='Player';w.maSekme='lig';w.maProfilId=null;w.apiURL='https://api.test';w.dmProgression={level:()=>15};w.matchMedia=()=>({matches:reduced});w.setInterval=()=>0;w.requestAnimationFrame=fn=>{raf.push(fn);return raf.length};w.setTimeout=(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId};w.clearTimeout=id=>timers.delete(id);
 w.HTMLElement.prototype.getBoundingClientRect=function(){const top=this.dataset.ligPerson==='Player'?sourceTop:600;return {top,left:12,width:360,height:60,right:372,bottom:top+60};};
 if(animation)w.HTMLElement.prototype.animate=function(frames,options){moves.push({frames,options});return {cancel(){}}};
 w.fetch=async url=>{requests++;return {ok:true,json:async()=>url.includes('/rpc/')?[]:{ok:true,kapsam:'weekly',liste:Array.from({length:8},(_,i)=>({name:i+1===rank?'Player':'P'+(i+1),rank:i+1,xp:1000-i*20,league:'super'}))}};};
 w.eval(fs.readFileSync('ingilizce/league-ui.js','utf8'));root.innerHTML=w.maLigHtml();await tick();
 const frames=async()=>{while(raf.length)raf.shift()(0);await tick();};await frames();
 return {w,dom,root,moves,frames,timers,get requests(){return requests},setRank:n=>rank=n,async refresh(){await w.dmLeagueUI.refresh();await frames()},close(){root.classList.remove('active');w.document.dispatchEvent(new w.Event('dm:login'));dom.window.close()}};
}
test('rank changes update the listing without a floating card or intercepting profile clicks', async()=>{
 const f=await fixture();
 try{
  f.setRank(6);await f.refresh();
  const player=f.root.querySelector('[data-lig-person="Player"]');
  assert.equal(player.querySelector('.dm-lig-rank').textContent,'6');
  assert.equal(f.moves.length,0);
  assert.equal(f.w.document.querySelector('#dmLeagueRiseBadge,#dmLeagueRiseFloat,.dm-league-rise-highlight'),null);
  let opened;f.w.maAkisKisiAc=name=>{opened=name;};
  player.click();assert.equal(opened,'Player');
  f.setRank(7);await f.refresh();
  assert.equal(f.root.querySelector('[data-lig-person="Player"] .dm-lig-rank').textContent,'7');
 }finally{f.close();}
});
test('a cached rank change stays quiet on reopening the league',async()=>{
 const f=await fixture();
 try{
  f.w.maSekme='hub';f.setRank(5);await f.refresh();
  f.w.maSekme='lig';f.root.innerHTML=f.w.maLigHtml();await f.frames();
  assert.equal(f.root.querySelector('[data-lig-person="Player"] .dm-lig-rank').textContent,'5');
  assert.equal(f.moves.length,0);
 }finally{f.close();}
});
