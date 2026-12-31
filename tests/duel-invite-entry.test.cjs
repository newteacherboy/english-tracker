'use strict';
// The profile card opens a mode chooser before sending a targeted invitation.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const card=read('ingilizce/user-card.js'),live=read('ingilizce/live-duel.js'),friends=read('ingilizce/friends-ui.js'),league=read('ingilizce/league-ui.js'),medupro=read('ingilizce/medupro.js');
const sql=read('supabase/migrations/20261118060000_duel_targeted_invite.sql');
test('profile card offers both targeted live invitation types',()=>{
 const race=read('ingilizce/live-word-race.js');
 assert.match(card,/action==='duel'\)\{close\(false\);return window\.dmWordRace\?\.chooseTarget\?\.\(id\);\}/);
 // The existing eight-orb chooser replaced the retired two-button markup.
 // Exercise the real chooser and verify that no invite is sent until a mode is selected.
 const vm=require('node:vm');
 const part=race.slice(race.indexOf('const CHALLENGE_GAMES = ['),race.indexOf('let chooser = null;'));
 assert(part.includes('function chooseTarget(target)'));
 const expected={
  duel:['duel','efe'],race:['race','challenge',null,null,'efe'],
  sapan:['sapan','efe'],'sentence-race':['duel','efe','race'],
  snow:['duel','efe','snow'],fish:['duel','efe','fish'],
  gallop:['duel','efe','gallop'],kafa:['duel','efe','kafa']
 };
 for(const [mode,wanted] of Object.entries(expected)){
  const calls=[],actions={children:[],append(x){this.children.push(x);}};
  const element=()=>({children:[],dataset:{},append(...nodes){this.children.push(...nodes);},setAttribute(){},addEventListener(){}});
  const env={current:null,duel:{busy:()=>false},token:()=> 'test-token',
   layer:()=>({active:true}),panel:()=>actions,active:s=>s.active,close:s=>{s.active=false;},
   document:{createElement:element},button:(a,label,fn)=>a.append({label,onclick:fn}),
   start:(...args)=>calls.push(['race',...args]),
   window:{dmLiveDuel:{invite:(name,options)=>calls.push(options?['duel',name,options.mode]:['duel',name])},dmSapanDuel:{busy:()=>false,invite:name=>calls.push(['sapan',name])}}};
  vm.runInNewContext(part+"\nchooseTarget('efe');",env);
  const opts=actions.children[0].children;
  assert.deepEqual(Array.from(opts,o=>o.dataset.mode),Object.keys(expected));
  assert.deepEqual(calls,[],'Opening chooser must not send an invite');
  const selected=opts.find(o=>o.dataset.mode===mode);
  selected.onclick();selected.onclick();
  assert.deepEqual(calls,[wanted],'Exactly one correctly routed invitation');
 }
 // The newly added ranking player card also uses the established chooser.
 assert.match(friends,/window\.dmWordRace\.chooseTarget\(name\)/);
 assert.match(live,/window\.dmLiveDuel = \{startLive, startPapi, invite, status, paywall\}/);
 assert.match(live,/rpc\('dm_duel_live_invite', \{p_target: target, p_mode: mode\}/);
 assert.match(live,/to: d\.target \|\| target/);
 assert.match(live,/if \(p\.to && norm\(p\.to\) !== norm\(who\(\)\)\) return;/);
});
test('unanswered invite offers Papi only when the player chooses it',()=>{
 assert.match(live,/data-papi>Papi ile Oyna</);
 assert.match(live,/rpc\('dm_duel_live_to_papi'/);
 assert.match(sql,/if d\.target_id is not null then\s+return dm_private\.duel_view\(d,s\.id\)\|\|jsonb_build_object\('expired',true\)/);
 assert.match(sql,/x\.target_id is null and x\.host_id<>s\.id/);
 assert.match(sql,/d\.target_id<>s\.id then\s+return jsonb_build_object\('ok',false,'taken',true,'message','Bu davet sana gönderilmedi\.'\)/);
});
test('Meydan Oku, Düellolarım and classic duel calls are gone',()=>{
 assert(!friends.includes('Meydan Oku'));
 assert(!friends.includes('my-duels'));
 assert(!friends.includes("'duellolarim'"));
 assert(!medupro.includes('dmRealDuelAc'));
 assert(!medupro.includes("api('duelloSonucKaydet'"));
 assert(!medupro.includes('dmArenaAc'));
 assert(!league.includes('dmRealDuelAc'));
 assert(league.includes("window.dmLiveDuel?.startLive?.()"));
 assert(!read('ingilizce/app-js/i15-duellolargetir.js').includes('fetch('));
 assert(!read('ingilizce/app-js/i09-1-alt-menu-arkadaslar-dunya-.js').includes('islem=duellolarim'));
});
test('random habit and league popups are no longer loaded',()=>{
 const html=read('ingilizce/index.html');
 assert(!html.includes('papi-habit.js'));
 assert(!fs.existsSync('ingilizce/papi-habit.js'));
 assert(!fs.existsSync('ingilizce/league-momentum.js'));
});
test('teacher Sınıfta Oyna online games stay',()=>{
 assert.match(read('ingilizce/app-js/i14-sar.js'),/\['ucus','🪽','Kelime Uçuşu'/);
 assert.match(read('ingilizce/activity-ui.js'),/window\.dmInviteAc=async function\(game\)/);
 assert.match(medupro,/window\.dmMatchAc=async function\(id\)/);
});
test('student category cards use design A (big picture cards)',()=>{
 const ui=read('ingilizce/activity-ui.js'),css=read('ingilizce/games-cat-a.css');
 assert.match(ui,/host\.classList\.toggle\('gg-cat-a',!teacher\)/);
 assert.match(ui,/categorySubs=\{solo:'Kelime oyunları',break:'Kısa eğlence'\}/);
 assert.match(css,/@layer bilgiIslands\{/);
 assert(read('ingilizce/index.html').includes('games-cat-a.css'));
});
