const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
test('Takımım has exactly two ranking periods; cycle is default and all-time works',async()=>{
 const requested=[], host={innerHTML:''};
 const window={supabaseClient:{rpc:async(method,args)=>{
  requested.push([method,args]);return {data:{ok:true,weeklyRows:[{id:'week',name:'Weekly only',points:999}],rows:[{id:'team',name:method==='dm_team_cycle_ranking'?'Cycle team':'All time team',points:123,crest:1}]}};
 }}};
 const document={addEventListener(){},querySelector(){return host},querySelectorAll(){return [host]}};
 vm.runInNewContext(fs.readFileSync('ingilizce/team-competition.js','utf8'),{window,document,localStorage:{getItem:()=> 'test-token'},setInterval(){},setTimeout(){},Date,console});
 const api=window.dmTeam;
 let html=api.rankingHtml();
 assert.equal((html.match(/data-team-action="ranking-tab"/g)||[]).length,2);
 assert.match(html,/data-team-id="cycle" aria-pressed="true"/);
 assert.match(html,/15 Günlük/);assert.match(html,/Tüm Zamanlar/);
 assert.doesNotMatch(html,/data-team-id="weekly"/);
 await api.loadRanking();assert.match(host.innerHTML,/Cycle team/);assert.doesNotMatch(host.innerHTML,/Weekly only/);
 assert.equal(requested[0][0],'dm_team_cycle_ranking');
 await api.act({dataset:{teamAction:'ranking-tab',teamId:'all'}});
 assert.match(host.innerHTML,/All time team/);assert.match(host.innerHTML,/data-team-id="all" aria-pressed="true"/);
 assert.equal(requested[1][0],'dm_team_manage');assert.equal(requested[1][1].p_data.period,'all');
 await api.act({dataset:{teamAction:'ranking-tab',teamId:'cycle'}});
 assert.match(host.innerHTML,/Cycle team/);
});
