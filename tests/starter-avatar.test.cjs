const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../ingilizce');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const source=read('app-js/i01-raporlarimac.js');
const start=source.indexOf('function dmStarterAvatarId(');
const end=source.indexOf('window.dmStarterAvatar = dmStarterAvatar;',start)+'window.dmStarterAvatar = dmStarterAvatar;'.length;
const {dmStarterAvatarId,dmStarterAvatar}=new Function('window',source.slice(start,end)+';return {dmStarterAvatarId,dmStarterAvatar};')({});
test('stable and mixed starter portraits for accounts without chosen avatars',()=>{
 const counts={};
 for(let i=0;i<8000;i++){
   const name='student-'+i,id=dmStarterAvatarId(name);
   assert.equal(dmStarterAvatarId('  STUDENT-'+i+'  '),id);
   counts[id]=(counts[id]||0)+1;
   const html=dmStarterAvatar(name,44);
   const src=html.match(/src="([^"]+)"/)[1];
   assert.ok(fs.existsSync(path.join(root,src)),src);
   assert.match(html,/^<img /);
   assert.match(html,/width="44"/);
 }
 assert.equal(Object.keys(counts).length,8);
 assert.ok(Object.values(counts).every(n=>n>850&&n<1150));
 assert.equal(dmStarterAvatarId(''), 'free-1');
 assert.ok(!dmStarterAvatar('<script>alert(1)</script>').includes('<script>'));
});
test('chosen Papi and wardrobe/collection character still take priority',()=>{
 const wrapper=read('app-js/i08-rgb.js');
 assert.ok(wrapper.indexOf("if (portrait.startsWith('<img class=\"dm-papi-avatar\"')) return portrait;")<wrapper.indexOf('return portrait || (window.dmStarterAvatar?.(isim, px)'));
 assert.match(wrapper,/if \(k\) return krkSVG\(k, px\)/);
 const renderer=read('app-js/i06-renk-yardimcilari.js');
 assert.match(renderer,/if \(papiPortrait\) return papiPortrait;/);
});
test('legacy animal avatar fallback has been removed from every former caller',()=>{
 for(const file of ['app-js/i01-raporlarimac.js','app-js/i04-meduakisac.js','friends-ui.js','league-ui.js','league-champion.js','weekly-ui.js','portal-bootstrap.js','index.html']){
   assert.ok(!read(file).includes('ogrenciMaskotSec'),file);
 }
});
