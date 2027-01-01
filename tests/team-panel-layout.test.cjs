const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function fixture(captain=true,hasActivity=true){
 let opened=null;
 const state={ok:true,team:{name:'Takım <A>',crest:3,captain:'captain'},me:captain?'captain':'member',members:[{id:'captain',name:'Ada',points:120},{id:'member',name:'Bora',points:35}],points:155,tasks:{premium:1,duel:2,people:1},requests:[],outgoing:captain?[{id:'outgoing',person:'Cem',kind:'invite'}]:[],latest:hasActivity?{name:'Ada'}:null};
 const window={supabaseClient:{rpc:async(method)=>({data:method==='dm_team_rewards'?{ok:true,awards:[],bonusEnergy:hasActivity?3:0}:state})}};
 const document={addEventListener(){},querySelector(){return null},querySelectorAll(){return []},body:{append(panel){opened=panel}},createElement(){
  const handlers={};return {innerHTML:'',className:'',setAttribute(){},addEventListener(name,fn){handlers[name]=fn},showModal(){},close(){handlers.close?.()},querySelector(){return null},remove(){}};
 }};
 vm.runInNewContext(fs.readFileSync('ingilizce/team-competition.js','utf8'),{window,document,localStorage:{getItem:()=> 'test-token'},setInterval(){},setTimeout(){},Date,console});
 return {api:window.dmTeam,panel:()=>opened};
}
test('team activity, crest selector and captain settings preserve real data and actions',async()=>{
 const f=fixture();await f.api.load(true);
 assert.match(f.api.html(),/t64-icon-people[^<]*aria-hidden="true"><\/i><\/span><span class="t64-grow"><b>Birlikte Oyna/);
 await f.api.act({dataset:{teamAction:'activity-open'}});
 assert.match(f.panel().className,/dm-team-activity-sheet/);assert.match(f.panel().innerHTML,/Ada/);assert.match(f.panel().innerHTML,/\+10 puan/);assert.match(f.panel().innerHTML,/Takım enerjisi/);
 f.api.settings();const settings=f.panel().innerHTML;
 assert.match(settings,/Takım &lt;A&gt;/);assert.match(settings,/120 puan/);assert.match(settings,/35 puan/);
 for(const action of ['edit','invite','withdraw','leave','delete'])assert.match(settings,new RegExp('data-team-action="'+action+'"'));
 await f.api.act({dataset:{teamAction:'edit'}});
 assert.match(f.panel().className,/dm-team-crest-sheet/);
 assert.equal((f.panel().innerHTML.match(/name="crest"/g)||[]).length,20);
 assert.match(f.panel().innerHTML,/value="3" checked/);
 assert.match(f.panel().innerHTML,/data-form="edit"/);
});
test('member settings omit captain-only actions and empty activity does not invent events',async()=>{
 const f=fixture(false,false);await f.api.load(true);f.api.settings();
 assert.doesNotMatch(f.panel().innerHTML,/data-team-action="(?:delete|edit|invite)"/);
 assert.match(f.panel().innerHTML,/data-team-action="leave"/);
 await f.api.act({dataset:{teamAction:'activity-open'}});
 assert.match(f.panel().innerHTML,/Henüz takım hareketi yok/);
 assert.doesNotMatch(f.panel().innerHTML,/\+10 puan|Takım enerjisi/);
});
