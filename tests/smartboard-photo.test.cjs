const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('ingilizce/tahta/remote.js','utf8');
test('smartboard remote parses and exports existing entry points',()=>{
 const context={window:{}};vm.runInNewContext(source,context);
 assert.equal(typeof context.window.dmBoardRemote.phone,'function');
 assert.equal(typeof context.window.dmBoardRemote.board,'function');
});
test('photos are limited, use RTC and wait for board confirmation',()=>{
 assert.match(source,/createDataChannel\('dm-photo'/);
 assert.match(source,/const LIMIT=1024\*1024, CHUNK=12000/);
 assert.match(source,/dc\.send\(bytes\.slice/);
 assert.match(source,/await ack/);
 assert.match(source,/URL\.revokeObjectURL/);
 assert.match(source,/photo\.end\(\)/);
 assert.doesNotMatch(source,/storage\/v1|uploadPhoto|data:image\//);
});
test('both remote entry points use the photo release',()=>{
 for(const path of ['ingilizce/tahta/index.html','ingilizce/teacher-portal.js']){
  const code=fs.readFileSync(path,'utf8');
  assert.match(code,/remote\.js\?v=5/);assert.match(code,/remote\.css\?v=4/);
 }
});

test('HTTPS fallback is bounded and uses existing poll metadata',()=>{
 assert.match(source,/dm_board_photo_relay/);
 assert.match(source,/await sendDirect\(blob\)/);
 assert.match(source,/await sendRelay\(blob,panel\)/);
 assert.match(source,/photo\.signal\(s\.photoSignal,s\.photoRelay\)/);
 assert.match(source,/relayRpc\('shown',\{id\}\)/);
 assert.match(source,/409600/);
});

test('legacy iOS cannot invoke native camera or gallery picker',()=>{
 const start=source.indexOf('  function legacyIosPhotoPicker('),end=source.indexOf('  function photoLink(',start);
 const detect=vm.runInNewContext(source.slice(start,end)+';legacyIosPhotoPicker');
 const nav={userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'};
 assert.equal(detect({dmNativeRuntime:true},nav),true);
 assert.equal(detect({dmNativeRuntime:true,dmPhotoPickerSupported:true},nav),false);
 assert.equal(detect({}, {...nav,userAgent:nav.userAgent+' Safari/604.1'}),false);
 assert.equal(detect({dmNativeRuntime:true},{userAgent:'Android'}),false);
 assert.match(source,/if\(legacyPicker\)\{notice\(/);
 const permissions=fs.readFileSync('ios-app/izinler.sh','utf8');
 assert.match(permissions,/yaz NSCameraUsageDescription string/);
 assert.match(permissions,/yaz NSPhotoLibraryUsageDescription string/);
});
