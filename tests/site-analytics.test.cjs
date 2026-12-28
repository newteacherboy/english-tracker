const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const tracker=fs.readFileSync('site-analytics.js','utf8');
const admin=fs.readFileSync('ingilizce/admin-site-stats.js','utf8');
function fixture(pref,pathname='/',host='app.dijimedu.com',dnt='0'){
 const requests=[],storage=new Map(pref?[['dm_site_metrics_preference_v1',pref]]:[]),session=new Map(),handlers={},localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},sessionStorage={getItem:k=>session.get(k)||null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)};
 const document={readyState:'complete',visibilityState:'visible',querySelectorAll:()=>[],addEventListener:(k,f)=>handlers[k]=f,body:{append(){}},createElement:()=>({setAttribute(){},style:{},querySelector:()=>({}),remove(){}})};
 const window={addEventListener:(k,f)=>handlers[k]=f};
 vm.runInNewContext(tracker,{window,document,location:{hostname:host,pathname},navigator:{doNotTrack:dnt},localStorage,sessionStorage,crypto,Intl,Date,setInterval:()=>1,clearInterval:()=>{},fetch:(_,opts)=>{requests.push(JSON.parse(opts.body));return Promise.resolve({ok:true});}});
 return {requests,window,handlers,session};
}
test('only opted-in public pages send anonymous metrics',()=>{
 const f=fixture('yes');assert.equal(f.requests[0].kind,'view');assert.equal(f.requests[0].path,'/');
 f.window.dmSiteAnalytics.download();assert.equal(f.requests[1].kind,'download');assert.equal(f.requests[0].visit,f.requests[1].visit);assert.deepEqual(Object.keys(f.requests[0]).sort(),['kind','op','path','visit']);
 assert.equal(fixture('no').requests.length,0);assert.equal(fixture('', '/', 'app.dijimedu.com').requests.length,0);assert.equal(fixture('yes','/ingilizce/').requests.length,0);assert.equal(fixture('yes','/','app.dijimedu.com','1').requests.length,0);
});
test('both teacher owner and server report are required',()=>{
 assert.match(admin,/window\.dmTeacherVerifiedAdmin===true/);assert.match(admin,/window\.dmTeacherVerifiedAdminToken===token\(\)/);
 assert.match(admin,/JSON\.stringify\(\{op:'report',t\}\)/);
 const edge=fs.readFileSync('supabase/functions/site-analytics/index.ts','utf8');assert.match(edge,/rpc\("dm_admin_online"/);assert.match(edge,/if\(!gate\?\.ok\)/);
 const sql=fs.readFileSync('deployment/site-analytics-daily.sql','utf8');assert.match(sql,/revoke all on function public\.dm_site_metric_report\(\) from public,anon,authenticated/);
});
test('live Studio menus expose statistics only to the verified owner',()=>{
 const source=fs.readFileSync('ingilizce/teacher-workspace.js','utf8');
 const entry=source.match(/add\(admin,'Site İstatistikleri',\(\)=>\{[\s\S]*?\n \}\);/)[0];
 assert.ok(source.includes('for(const child of [...admin.children])admins.append(child)'));
 assert.ok(source.includes('for(const action of admin.children)action.dataset.ownerOnly'));
 for(const [mode,role,owner,token,expected] of [[true,true,true,'current',1],[true,false,false,'current',0],[true,true,true,'different',0],[false,true,true,'current',0]]){
  let calls=0;
  const window={dmTeacherPortalMode:mode,dmAdminSiteStatsOpen:()=>calls++};
  vm.runInNewContext(entry,{window,admin:{},add:(_,label,open)=>{assert.equal(label,'Site İstatistikleri');open()},dmAdminRoleVerified:role,dmHomeOwner:owner,dmAdminRoleToken:'current',token:()=>token});
  assert.equal(calls,expected);
 }
});
