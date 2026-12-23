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
test('no selected avatar shows a valid common Papi portrait, not a placeholder or random character',()=>{
 const win=setup(()=> '');
 for(const name of ['Zehrabayrak','URAS129','', 'other', '<script>']){
  const html=win.karakterSvg(name,128);
  assert.match(html,/^<img /);
  assert.match(html,/width="128"/);
  assert.match(html,/src="avatar-assets\/papi\/free-1.webp"/);
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('◉'));
 }
 assert.ok(fs.existsSync(path.join(root,'avatar-assets/papi/free-1.webp')));
});
test('existing selected character wins over fallback and profile is passed unchanged',()=>{
 const profile={karakter:{cins:'k',s:{}}};
 const win=setup((name,size,p)=>{assert.equal(name,'test');assert.equal(size,44);assert.equal(p,profile);return '<svg>chosen</svg>'});
 assert.equal(win.karakterSvg('test',44,profile),'<svg>chosen</svg>');
 assert.match(read('legend-avatar.js'),/dm_legend_portraits/);
});
test('legacy animal fallback has been removed from every former caller',()=>{
 for(const file of ['app-js/i01-raporlarimac.js','app-js/i04-meduakisac.js','friends-ui.js','league-ui.js','league-champion.js','weekly-ui.js','portal-bootstrap.js','index.html']){
  assert.ok(!read(file).includes('ogrenciMaskotSec'),file);
 }
});
