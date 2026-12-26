const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(lvl=15,virtualResponse=null,leagueRequest=null){let html='',listener,requests=[];const events={};const root={querySelectorAll:()=>[],dispatchEvent(){},classList:{contains:()=>true},querySelector:()=>({set outerHTML(s){html=s},focus(){}}),addEventListener:(_,f)=>{listener=f}};
 const names=['Ada','Bora','Cem','Deniz'];const weekly=names.map((name,i)=>({name,rank:i+1,xp:[900,800,700,600][i],league:'super',membership_tier:['premium_pro','pro','free','premium_pro'][i]}));const alltime=names.map((name,i)=>({name,rank:4-i,xp:[6000,7000,8000,9000][i],league:'efsaneler'})).sort((a,b)=>a.rank-b.rank);
 const context={window:{dmProgression:{level:()=>typeof lvl==='function'?lvl():lvl},ogrenciMaskotSec:()=> '🦜',maSekmeSec(){},yoToast(){},addEventListener(){}},document:{body:{},getElementById:id=>id==='tab-meduakis'?root:null,querySelectorAll:()=>[],addEventListener:(type,fn)=>{events[type]=fn},hidden:false,dispatchEvent(){}},MutationObserver:class{observe(){}},Event,localStorage:{getItem:()=> 'token'},apiURL:'https://api.test',aktifOgrenciAdi:'Bora',maSekme:'lig',maProfilId:null,setInterval(){},setTimeout,clearTimeout,AbortController,queueMicrotask,console,fetch:async(url,o)=>{const args=JSON.parse(o.body);requests.push(args);if(url.includes('/rpc/dm_virtual_league_entries'))return virtualResponse?await virtualResponse:{ok:true,json:async()=>[{bot_id:1,name:'Papi Şimşek',league:'super',is_virtual:true,xp:1000}]};return leagueRequest?leagueRequest(o):{ok:true,json:async()=>({ok:true,kapsam:args.kapsam,liste:args.kapsam==='alltime'?alltime:weekly})}}};vm.createContext(context);vm.runInContext(fs.readFileSync('ingilizce/member-avatar.js','utf8'),context);vm.runInContext(fs.readFileSync('ingilizce/league-ui.js','utf8'),context);
 return {context,requests,weekly,events,html:()=>html,render:()=>context.window.maLigHtml(),click(data){listener({target:{closest:()=>({dataset:data,closest:sel=>data.closestOpen&&sel==='.dm-open-ranking'?{}:null,hasAttribute:key=>Object.hasOwn(data,key.replace('data-','').replace(/-([a-z])/g,(_,c)=>c.toUpperCase()))})}})}};}
const tick=()=>new Promise(setImmediate);
test('weekly gap is XP to overtake; lifetime podium uses a separate server scope',async()=>{
 const f=fixture();f.context.window.dmLeagueUI.setPeriod('weekly');f.render();await tick();assert.match(f.html(),/101 XP/);assert.match(f.html(),/dm-lig-podium-cards/);assert.match(f.html(),/Haftalık yarışma XP/);
 f.click({ligMode:'alltime'});await tick();assert.match(f.html(),/Efsaneler Ligi/);assert.match(f.html(),/dm-lig-podium-large/);assert.match(f.html(),/7\.000 XP/);assert.doesNotMatch(f.html(),/Lig kuralları ve haftalık ödüller/);assert.equal(f.requests.at(-1).kapsam,'alltime');
});
test('level 14 never requests all-time rankings',async()=>{
 const f=fixture(14);f.render();await tick();f.click({ligMode:'alltime'});await tick();assert(!f.requests.some(x=>x.kapsam==='alltime'));assert.doesNotMatch(f.html(),/dm-lig-podium-large/);assert.match(f.render(),/15\. seviye/);
});

test('weekly bots use Papi art and visible disclosure without changing actual player rank',async()=>{
 const f=fixture();f.context.window.dmLeagueUI.setPeriod('weekly');f.render();await tick();
 const preview=f.context.window.dmLeagueUI.weeklyPreview();
 assert.equal(preview.me.rank,2);
 assert.equal(preview.me.displayRank,2);
 assert.equal(preview.top.map(p=>p.name).join(','),'Ada,Bora,Cem');
 assert.equal(preview.top.some(p=>p.is_virtual),false);
 assert.equal(preview.me.is_virtual,undefined);
 assert.match(f.html(),/Sanal Rakip/);
 assert.match(f.html(),/parkur-badges\/v2\/school-03.webp/);
});

test('virtual rivals do not displace qualified real players above 200 XP',async()=>{
 const f=fixture();f.context.window.dmLeagueUI.setPeriod('weekly');f.render();await tick();
 const preview=f.context.window.dmLeagueUI.weeklyPreview();
 assert.equal(preview.top.map(p=>p.name).join(','),'Ada,Bora,Cem');
 assert.equal(preview.me.rank,2);
 assert.equal(preview.me.displayRank,2);
 assert.match(f.html(),/Sanal Rakip/);
});

test('each weekly league reserves the first eight active spots for real players',async()=>{
 for(const [index,league] of ['yerel','super','sampiyon'].entries()){
  const rival={bot_id:index+1,name:'Papi Rakip',league,is_virtual:true,xp:1000};
  const f=fixture(15,{ok:true,json:async()=>[rival]});
  const ui=f.context.window.dmLeagueUI;ui.setPeriod('weekly');
  const players=Array.from({length:9},(_,i)=>({name:i===0?'Bora':'Oyuncu '+(i+1),rank:i+1,xp:90-i*10,league}));
  const idle={name:'XP Yok',rank:10,xp:0,league};
  f.weekly.splice(0,f.weekly.length,...players.slice(0,7),idle);
  await ui.refresh();
  assert.equal(ui.weeklyPreview().rows[0].is_virtual,true,league);
  for(const count of [8,9]){
   f.weekly.splice(0,f.weekly.length,...players.slice(0,count),idle);
   await ui.refresh();
   const rows=ui.weeklyPreview().rows;
   assert.deepEqual(Array.from(rows.slice(0,8),p=>p.name),players.slice(0,8).map(p=>p.name),league);
   assert.equal(rows[8].is_virtual,true,league);
   assert.equal(rows[8].displayRank,9,league);
   assert.doesNotMatch(ui.render(true),/Papi Rakip/,league);
   assert.match(ui.render(true),/Tümünü Gör/,league);
   assert.match(ui.render(),/Papi Rakip/,league);
  }
 }
});
test('virtual league rivals use ten different parkur badge characters',()=>{
 const f=fixture();
 const cards=Array.from({length:10},(_,i)=>f.context.window.dmLeagueUI.virtualAvatar({id:'virtual-'+(i+1),name:'Papi '+(i+1)}));
 assert.equal(new Set(cards).size,10);
 assert(cards.every(html=>html.includes('parkur-badges/v2/')));
 assert(cards.every(html=>html.includes('background-size:')&&html.includes('background-position:')));
 assert(cards.every(html=>html.includes('class="dm-virtual-papi-img"')));
 const badgeCells=cards.map(html=>html.match(/background-image:url\(([^)]+)\);background-size:([^;]+);background-position:([^"]+)/)?.[0]);
 assert(badgeCells.every(Boolean));
 assert.equal(new Set(badgeCells).size,10);
 assert.match(cards[9],/school-03.webp/); // Fırtına displays exactly one cell
});

test('ten virtual Papis have five stable Pro and five Premium Pro cosmetic tiers',()=>{const f=fixture(),ui=f.context.window.dmLeagueUI;const bots=Array.from({length:10},(_,i)=>({id:'virtual-'+(i+1),name:'Papi '+(i+1),is_virtual:true}));assert.equal(bots.filter(b=>ui.virtualTier(b)==='pro').length,5);assert.equal(bots.filter(b=>ui.virtualTier(b)==='premium_pro').length,5);assert.equal(ui.virtualTier({id:'unknown'}),'free');for(const b of bots){for(const kind of ['league','friends','modal']){const html=ui.virtualMemberAvatar(b,64,kind);assert.match(html,new RegExp('data-dm-avatar-plan="'+ui.virtualTier(b)+'"'));assert.match(html,/dm-virtual-papi-img/);}}});


test('weekly ranking is published while practice rivals are still pending and duplicate loads are deduplicated',async()=>{
 let resolveRivals;
 const rivals=new Promise(resolve=>{resolveRivals=resolve});
 const f=fixture(15,rivals),ui=f.context.window.dmLeagueUI;
 const loading=ui.refreshWeekly();
 await tick();
 assert.equal(ui.weeklyPreview().loaded,true);
 assert.equal(ui.weeklyPreview().top.map(p=>p.name).join(','),'Ada,Bora,Cem');
 assert.doesNotMatch(f.html(),/Sıralama yükleniyor/);
 await ui.refreshWeekly();
 assert.equal(f.requests.filter(r=>r.islem==='seviyeLigListesi').length,1);
 resolveRivals({ok:false});
 await loading;
 assert.equal(ui.weeklyPreview().loaded,true);
 assert.equal(ui.weeklyPreview().me.name,'Bora');
});

test('a delayed rival response cannot restore the previous account ranking',async()=>{
 let resolveRivals;
 const rivals=new Promise(resolve=>{resolveRivals=resolve});
 const f=fixture(15,rivals),ui=f.context.window.dmLeagueUI;
 const loading=ui.refreshWeekly();
 await tick();
 f.context.aktifOgrenciAdi='Other';
 assert.equal(ui.weeklyPreview().loaded,false);
 resolveRivals({ok:true,json:async()=>[]});
 await loading;
 assert.equal(ui.weeklyPreview().loaded,false);
 assert.equal(ui.weeklyPreview().top.length,0);
});

test('Friends home starts weekly ranking before its other pending requests, including during the home cache period',async()=>{
 const source=fs.readFileSync('ingilizce/friends-ui.js','utf8');
 const loadSource=source.slice(source.indexOf('  async function loadHome('),source.indexOf("  root.addEventListener('dm:weekly-league'"));
 let release,weeklyRequests=0;
 const waiting=new Promise(resolve=>{release=resolve});
 const context={
  window:{dmLeagueUI:{refreshWeekly:()=>{weeklyRequests++}},maTumGetir:()=>waiting,maOlaylariYukle:()=>waiting,dmProgression:{refresh:()=>waiting}},
  resetAccount(){},permitted:code=>code==='lig',account:'Bora',epoch:0,busy:false,lastLoad:0,who:()=> 'Bora',followed:[],renderHome(){},loadQuota(){},Promise,Date
 };
 vm.createContext(context);vm.runInContext(loadSource,context);
 const loading=context.loadHome();
 await tick();
 assert.equal(weeklyRequests,1);
 assert.equal(context.busy,true);
 release();await loading;
 const before=weeklyRequests;
 await context.loadHome();
 assert.equal(weeklyRequests,before+1);
});

test('full membership labels stay alongside names and outside ranking portraits',async()=>{
 const f=fixture();
 f.context.window.dmLeagueUI.setPeriod('weekly');
 await f.context.window.dmLeagueUI.refreshWeekly();
 const html=f.context.window.dmLeagueUI.render(true);
 assert.match(html,/<span class="dm-open-name">Ada<\/span><span class="dm-avatar-label"[^>]*>PREMIUM PRO<\/span>/);
 assert.match(html,/<b>Deniz<\/b><span class="dm-avatar-label"[^>]*>PREMIUM PRO<\/span>/);
 assert.match(html,/<span class="dm-open-name">Bora<\/span><span class="dm-avatar-label"[^>]*>PRO<\/span>/);
 assert.doesNotMatch(html,/PRO\+|dm-member-badge/);
});


test('embedded all-time ranking shows the level requirement and links to weekly ranking',async()=>{
 const f=fixture(14),ui=f.context.window.dmLeagueUI;
 const html=ui.embedded();
 assert.match(html,/15\. seviyede açılır/);
 assert.match(html,/Haftalık sıralamayı gör/);
 assert.doesNotMatch(html,/Sıralama yükleniyor/);
 f.click({ligMode:'weekly'});await tick();
 assert.equal(f.requests.filter(r=>r.islem==='seviyeLigListesi').at(-1).kapsam,'weekly');
});

test('an open league starts loading when the account level arrives',async()=>{
 let level=1;
 const f=fixture(()=>level),ui=f.context.window.dmLeagueUI;
 ui.embedded();await tick();
 assert.equal(f.requests.length,0);
 level=15;f.events['dm:progression-status']();
 await tick();
 assert.equal(f.requests.at(-1).kapsam,'alltime');
 assert.match(ui.render(true),/9\.000 XP/);
});

test('a stalled league request clears loading and a retry can succeed',async()=>{
 let attempt=0,expire;
 const f=fixture(15,null,({signal})=>{
  if(++attempt>1)return {ok:true,json:async()=>({ok:true,kapsam:'alltime',liste:[{name:'Ada',rank:1,xp:9000}]})};
  return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
 });
 f.context.setTimeout=(fn,delay)=>{assert.equal(delay,15000);expire=fn;};
 const ui=f.context.window.dmLeagueUI;
 const pending=ui.refresh();
 assert.match(ui.render(true),/Sıralama yükleniyor/);
 expire();await pending;
 assert.match(ui.render(true),/Yeniden dene/);
 await ui.refresh();
 assert.match(ui.render(true),/9\.000 XP/);
});

test('all-time and weekly leagues show all users without a top-30 cap',async()=>{
 const alltime35=Array.from({length:35},(_,i)=>({name:'Efsane '+(i+1),rank:i+1,xp:10000-i*10,league:'efsaneler'}));
 const weekly35=Array.from({length:35},(_,i)=>({name:'Yerel '+(i+1),rank:i+1,xp:700-i*5,league:'yerel'}));
 weekly35.push({name:'Pasif Oyuncu',rank:36,xp:0,league:'yerel'});
 const f=fixture(15,{ok:true,json:async()=>[]},(o)=>{
  const args=JSON.parse(o.body);
  return {ok:true,json:async()=>({ok:true,kapsam:args.kapsam,liste:args.kapsam==='alltime'?alltime35:weekly35})};
 });
 const ui=f.context.window.dmLeagueUI;
 ui.setPeriod('alltime');
 await ui.refresh();
 f.click({ligMore:'',closestOpen:true});
 assert.match(ui.render(true),/Efsane 35/);
 assert.doesNotMatch(ui.render(true),/dm-lig-top30-note|En iyi 30/);

 ui.setPeriod('weekly');
 await ui.refresh();
 assert.match(ui.render(false),/Yerel 35/);
 assert.match(ui.render(false),/Pasif Oyuncu/);
 assert.doesNotMatch(ui.render(false),/dm-lig-top30-note|En iyi 30/);
 f.click({ligMore:'',closestOpen:true});
 assert.match(ui.render(true),/Yerel 35/);
 assert.match(ui.render(true),/Pasif Oyuncu/);
 assert.doesNotMatch(ui.render(true),/dm-lig-top30-note|En iyi 30/);
});
