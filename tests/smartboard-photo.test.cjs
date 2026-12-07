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
  assert.match(code,/remote\.js\?v=9/);assert.match(code,/remote\.css\?v=6/);
 }
});
test('camera-only native changes are reverted',()=>{
 assert.doesNotMatch(fs.readFileSync('ios-app/izinler.sh','utf8'),/NSCameraUsageDescription|NSPhotoLibraryUsageDescription/);
 assert.doesNotMatch(fs.readFileSync('ios-app/native/MainViewController.swift','utf8'),/dmPhotoPickerSupported/);
});

test('an active board opens its remote without a pairing code or a saved remote ID', () => {
 const script = fs.readFileSync('ingilizce/tahta/phone-pair.js', 'utf8');
 const id = '12345678-1234-4abc-8def-123456789012';
 const teacherToken = 'teacher-session-' + 'x'.repeat(32);
 const root = {innerHTML: ''};
 for (const {session, local, mode, token, returnUrl} of [
  {session: {dm_tp_session: JSON.stringify({teacherToken})}, local: {}, mode: true,
   token: teacherToken, returnUrl: '../?ogretmen=1'},
  {session: {}, local: {dm_last_account_v1: JSON.stringify({kind: 'teacher', token: teacherToken})},
   mode: true, token: teacherToken, returnUrl: '../?ogretmen=1'},
  {session: {}, local: {ing_token: 'personal-session-' + 'x'.repeat(32)}, mode: false,
   token: 'personal-session-' + 'x'.repeat(32), returnUrl: '../'},
 ]) {
  let remote;
  vm.runInNewContext(script, {
   URLSearchParams, location: {search: '?kumanda=' + id + (mode ? '&ogretmen=1' : '')},
   document: {getElementById: () => root}, navigator: {userAgent: 'iPhone'},
   window: {dmBoardRemote: {phone: (...args) => { remote = args; }}},
   sessionStorage: {getItem: key => session[key]}, localStorage: {getItem: key => local[key]},
   fetch: () => assert.fail('Reopening does not inspect or approve a pairing code'),
  });
  assert.equal(remote[0], root);
  assert.equal(remote[1], id);
  assert.equal(remote[2], token);
  assert.equal(remote[4], returnUrl);
 }
});

test('the remote stops polling in the background and resumes its existing board when visible', async () => {
 const timers = new Set();
 let renders=0;
 const root = {querySelectorAll: () => { renders++; return []; }};
 const badge = {removeAttribute() {}};
 const document = Object.assign(new EventTarget(), {
  hidden: false, body: {classList: {add() {}, remove() {}}},
  querySelector: selector => selector === '.pp-back' ? badge : {},
 });
 const window = new EventTarget();
 const requests = [];
 let response = {seq: 8, seen: 8, recent: true, target: {screen: 'game', game: 'word', page: 4}};
 vm.runInNewContext(source, {
  document, window, AbortSignal, sessionStorage: {setItem() {}, getItem() {}},
  setTimeout: fn => { timers.add(fn); return fn; }, clearTimeout: fn => timers.delete(fn),
  fetch: async (_url, options) => {
   requests.push(JSON.parse(options.body));
   return {ok: true, json: async () => response};
  },
 });
 window.dmBoardRemote.phone(root, 'existing-pair', 'current-teacher-token', () => {});
 const flush = () => new Promise(resolve => setImmediate(resolve));
 await flush();
 assert.match(root.innerHTML, /Soru 4 \/ 10/);
 assert.equal(badge.textContent, '● Bağlı');
 assert.equal(timers.size, 1);
 const initialRenders=renders;
 response = {...response, heartbeat:Date.now()};
 const tick=timers.values().next().value;
 timers.delete(tick);
 await tick();
 assert.equal(renders,initialRenders,'an unchanged state must not touch the controls');
 assert.equal(timers.size,1);

 document.hidden = true;
 document.dispatchEvent(new Event('visibilitychange'));
 assert.equal(timers.size, 0);
 response = {...response, seq: 9, seen: 9, target: {...response.target, page: 5}};
 document.hidden = false;
 document.dispatchEvent(new Event('visibilitychange'));
 document.dispatchEvent(new Event('visibilitychange'));
 await flush();
 assert.match(root.innerHTML, /Soru 5 \/ 10/);
 assert.deepEqual(requests.map(item => [item.pair_id, item.operation]), [
  ['existing-pair', 'read'], ['existing-pair', 'read'], ['existing-pair', 'read'],
 ]);
 assert.equal(timers.size, 1);

 response = {ended: true};
 document.dispatchEvent(new Event('visibilitychange'));
 await flush();
 assert.match(root.textContent, /oturumu sona erdi/);
 assert.equal(timers.size, 0);
});
