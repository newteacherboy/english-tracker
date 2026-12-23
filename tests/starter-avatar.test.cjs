const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../ingilizce');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const source=read('app-js/i01-raporlarimac.js');
const start=source.indexOf('function dmStarterAvatarId(');
const end=source.indexOf('window.dmStarterAvatar = dmStarterAvatar;',start)+'window.dmStarterAvatar = dmStarterAvatar;'.length;
const wrapper=read('app-js/i08-rgb.js');
const wrapperStart=wrapper.indexOf('const basePortrait=window.karakterSvg;');
const wrapperEnd=wrapper.indexOf('/* ================= EKSTRA JOKER',wrapperStart);
function setup(base){
 const win={karakterSvg:base};
 new Function('window',source.slice(start,end)+'\n'+wrapper.slice(wrapperStart,wrapperEnd))(win);
 return win;
}
test('no selected avatar shows a stable girl/boy illustration, not a placeholder or Papi',()=>{
 const win=setup(()=> '');
 for(const name of ['Zehrabayrak','URAS129','', 'other', '<script>']){
  const html=win.karakterSvg(name,128);
  assert.match(html,/^<img /);
  assert.match(html,/width="128"/);
  assert.match(html,/src="avatar-assets\/head-(boy|girl)-v3.webp"/);
  assert.equal(html,win.karakterSvg(name,128));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('◉'));
 }
 for(const id of ['boy','girl'])assert.ok(fs.existsSync(path.join(root,'avatar-assets/head-'+id+'-v3.webp')));
 const counts={boy:0,girl:0};for(let i=0;i<1000;i++){const html=win.karakterSvg('student-'+i,48);counts[html.match(/head-(boy|girl)-v3/)[1]]++}assert.ok(counts.boy>450&&counts.girl>450);
});
test('existing selected character wins over fallback and profile is passed unchanged',()=>{
 const profile={karakter:{cins:'k',s:{}}};
 const win=setup((name,size,p)=>{assert.equal(name,'test');assert.equal(size,44);assert.equal(p,profile);return '<svg>chosen</svg>'});
 assert.equal(win.karakterSvg('test',44,profile),'<svg>chosen</svg>');
 assert.match(read('legend-avatar.js'),/dm_profile_portraits/);
});
test('legacy animal fallback has been removed from every former caller',()=>{
 for(const file of ['app-js/i01-raporlarimac.js','app-js/i04-meduakisac.js','friends-ui.js','league-ui.js','league-champion.js','weekly-ui.js','portal-bootstrap.js','index.html']){
  assert.ok(!read(file).includes('ogrenciMaskotSec'),file);
 }
});

test('explicit profile character selection uses the server and preserves returned inventory',async()=>{
 const state={karakter:{cins:'e',sahip:['shirt']},altin:9};
 const calls=[];let owner='student',token='token-fixture';
 const localStorage={getItem:()=>token,setItem(){}};
 const document={addEventListener(){},dispatchEvent(){}};
 const win={dmMemberSaveReady:async()=>true,supabaseClient:{rpc:async(name,args)=>{calls.push([name,args]);return {data:{...state,karakter:{...state.karakter,cins:args.p_gender}}}}}};
 new Function('window','document','localStorage','yo','aktifOgrenciAdi',read('papi-profile.js'))(win,document,localStorage,state,owner);
 assert.equal(await win.dmPapiProfile.selectCharacter('k'),true);
 assert.deepEqual(state.karakter,{cins:'k',sahip:['shirt']});
 assert.equal(calls[0][0],'dm_profile_character_select');
 assert.equal(state.altin,9);
 await assert.rejects(win.dmPapiProfile.selectCharacter('bad'));
 await assert.rejects(win.dmPapiProfile.selectCharacter('e','other'));
 assert.equal(calls.length,1);
});
