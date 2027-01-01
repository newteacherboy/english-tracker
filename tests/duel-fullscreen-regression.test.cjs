const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..','ingilizce',file),'utf8');
test('duel gameplay CSS is available before the first match, regardless of legacy home CSS',()=>{
 const html=read('index.html');
 const css=read('live-duel.css');
 assert.match(html,/<link rel="stylesheet" href="live-duel\.css\?v=[^"]+">/);
 assert.match(html,/<link rel="stylesheet" href="papi-sapan-firtinasi\.css\?v=[^"]+">/);
 assert.match(css,/\.dm-race-layer\.ld-layer\.dm-race-playing\s*\{[^}]*position:fixed;[^}]*height:100dvh;/);
 assert.match(css,/\.dm-race-layer\.ld-layer\.dm-race-playing > iframe\s*\{[^}]*flex:1 1 0;[^}]*width:100%;height:100%;[^}]*border:0;/);
 assert.match(css,/\.ld-kafa iframe\s*\{[^}]*width:100%;height:100%;max-width:none;border:0/);
 assert.match(css,/dm-race-playing\.dm-race-ios\s*\{[^}]*--race-inset-top:62px;[^}]*--race-inset-bottom:34px;/);
 assert.match(css,/--race-inset-side:44px/);
 assert.match(css,/\.dm-duel-chooser\{\s*position:fixed/);
 assert.match(read('live-word-race.js'),/classList\.add\('dm-race-playing'\)/);
 assert.match(read('sw.js'),/live-duel\\\.\(\?:js\|css\)/);
});
test('all eight duel mode launch paths retain their fullscreen containers',()=>{
 const live=read('live-duel.js'), css=read('live-duel.css'), nav=read('bottom-nav.js');
 for(const id of ['live','race','sapan','sentence-race','snow','fish','gallop','kafa'])assert.ok(nav.includes("id:'"+id+"'"),id);
 for(const token of ["openLayer('ld-battle'","openLayer('ld-battle ld-race-battle'","'ld-battle ld-snow'","' ld-fish'","' ld-gallop'","'ld-battle ld-kafa'"])assert.ok(live.includes(token),token);
 for(const selector of ['.ld-battle{','.ld-layer.ld-snow {','.ld-fish .ld-snow-field','.ld-layer.ld-gallop {','.ld-layer.ld-kafa {'])assert.ok(css.includes(selector),selector);
 assert.match(read('sapan-duel.js'),/dm-sapan-wait/);
 assert.match(read('papi-sapan-firtinasi.css'),/#dmSapanFirtinasiOverlay\s*\{\s*position: fixed;\s*inset: 0;/);
});
