const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('ingilizce/tahta/remote.js','utf8');
test('smartboard remote retains original game and lesson controls without photo projection',()=>{
 const context={window:{}};vm.runInNewContext(source,context);
 assert.equal(typeof context.window.dmBoardRemote.phone,'function');
 assert.equal(typeof context.window.dmBoardRemote.board,'function');
 assert.match(source,/dm_board_remote/);
 assert.match(source,/openClassroom/);
 assert.match(source,/openLesson/);
 assert.doesNotMatch(source,/dm_board_photo|photoLink|photoRelay|photoSignal|Fotoğraf yansıt|RTCPeerConnection/);
});
test('both remote entry points use the cleaned release',()=>{
 for(const path of ['ingilizce/tahta/index.html','ingilizce/teacher-portal.js']){
  const code=fs.readFileSync(path,'utf8');
  assert.match(code,/remote\.js\?v=6/);assert.match(code,/remote\.css\?v=5/);
 }
});
test('camera-only native changes are reverted',()=>{
 assert.doesNotMatch(fs.readFileSync('ios-app/izinler.sh','utf8'),/NSCameraUsageDescription|NSPhotoLibraryUsageDescription/);
 assert.doesNotMatch(fs.readFileSync('ios-app/native/MainViewController.swift','utf8'),/dmPhotoPickerSupported/);
});
