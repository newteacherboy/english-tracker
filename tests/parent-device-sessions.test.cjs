const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM,VirtualConsole}=require('jsdom');
const read=name=>fs.readFileSync('ingilizce/'+name,'utf8'),flush=()=>new Promise(r=>setTimeout(r,50));
test('previous parent sessions join the existing account list without overwriting the personal token',async()=>{
 const dom=new JSDOM('',{url:'https://app.test/ingilizce/',runScripts:'outside-only'}),w=dom.window;try{
 w.localStorage.setItem('ing_token','personal-token');w.localStorage.setItem('ing_aktifOgrenci','Öğrenci');w.apiURL='/api';w.fetch=async()=>({ok:true,json:async()=>({ok:true})});
 w.eval(read('parent-device-sessions.js'));w.dmSavedParents.remember({name:'Veli',email:'veli@example.invalid'},'parent-session-token');w.eval(read('saved-sessions.js'));
 assert(w.dmSavedSessions.list().some(s=>s.role==='veli'&&s.name==='Veli'));assert.equal(w.localStorage.getItem('ing_token'),'personal-token');
 await w.dmSavedSessions.remove(w.dmSavedSessions.list().find(s=>s.role==='veli'));assert(!w.dmSavedParents.list().length);assert.equal(w.localStorage.getItem('ing_token'),'personal-token');
 }finally{w.close();}
});
test('legacy parent sessions appear once; expired removal forgets only that parent session',async()=>{
 const dom=new JSDOM('',{url:'https://app.test/ingilizce/',runScripts:'outside-only'}),w=dom.window;try{
 w.localStorage.setItem('dm_parent_session_v1','legacy-parent-session');w.localStorage.setItem('ing_token','keep-student');w.fetch=async()=>({status:401,ok:false,json:async()=>({ok:false})});w.eval(read('parent-device-sessions.js'));
 assert.equal(w.dmSavedParents.list().length,1);await w.dmSavedParents.remove(w.dmSavedParents.list()[0]);assert.equal(w.localStorage.getItem('dm_parent_session_v1'),null);assert.equal(w.localStorage.getItem('ing_token'),'keep-student');
 }finally{w.close();}
});
test('profile strips sit above Account and Support; teacher strip requires an approved linked teacher',async()=>{
 const dom=new JSDOM('<div id="rtProfileBackdrop"><button class="rt-close">X</button><button class="au-account-entry">Hesap ve Destek</button></div>',{url:'https://app.test/ingilizce/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;try{
 w.localStorage.setItem('ing_token','personal');let teacher=false;w.dmTeacherSwitch={available:()=>teacher,open(){}};w.eval(read('parent-student-bridge.js'));await flush();
 assert(w.document.querySelector('[data-role-strip="parent"]'));assert(!w.document.querySelector('[data-role-strip="teacher"]'));teacher=true;w.document.dispatchEvent(new w.Event('dm:teacher-switch-ready'));await flush();
 const strips=w.document.querySelector('.dm-profile-role-strips');assert.equal(strips.nextElementSibling.className,'au-account-entry');assert.equal(strips.children[0].dataset.roleStrip,'teacher');assert.equal(strips.children[1].dataset.roleStrip,'parent');w.dmParentBridge.destroy();
 }finally{w.close();}
});
test('the student can copy and submit the current parent code in a separate profile dialog',async()=>{
 const dom=new JSDOM('<nav id="bottomNavMobile"><button data-ekran="tab-profile-menu">Profil</button></nav><main id="tab-dunya" class="active"></main>',{url:'https://app.test/ingilizce/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()}),w=dom.window;
 try{
  const calls=[],copied=[];
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async value=>{copied.push(value);}}});
  w.localStorage.setItem('ing_token','student-token');
  w.fetch=async(_url,request)=>{
   const body=JSON.parse(request.body);calls.push(body);
   if(body.islem==='parentCodeLogin')return {ok:true,json:async()=>({ok:true,token:'parent-token'})};
   return {ok:true,json:async()=>({ok:true,code:body.renew?'3456ABCDEFGH':'2345ABCDEFGH'})};
  };
  w.eval(read('bottom-nav.js'));w.eval(read('parent-student-bridge.js'));w.dmProfileMenuAc();
  const trigger=w.document.querySelector('[data-profile="parentSwitch"]');
  assert(!w.document.querySelector('#dmProfileParentCode'));
  trigger.click();await flush();
  let panel=w.document.getElementById(trigger.getAttribute('aria-controls'));
  assert.equal(panel.tagName,'DIALOG');assert(panel.open);
  assert.equal(panel.parentElement.id,'rtProfileBackdrop');
  assert.equal(trigger.getAttribute('aria-expanded'),'true');
  panel.querySelector('[data-close-parent]').click();
  assert(!panel.isConnected);assert.equal(w.document.activeElement,trigger);
  trigger.click();await flush();
  panel=w.document.getElementById(trigger.getAttribute('aria-controls'));
  assert.equal(panel.querySelector('output').textContent,'2345-ABCD-EFGH');
  const form=panel.querySelector('[data-parent-login]'),input=form.elements.code,login=form.querySelector('[data-open-parent]'),renew=panel.querySelector('[data-new-code]');
  const type=value=>{input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));};
  assert(login.disabled);login.click();assert.equal(calls.length,2);
  panel.querySelector('[data-copy]').click();await flush();assert.deepEqual(copied,['2345-ABCD-EFGH']);
  type('2345-abcd');assert(login.disabled);
  type('2345 – abcd – efgh');assert(!login.disabled);
  assert.equal(renew.textContent,'Kodu Yenile');renew.click();await flush();
  assert.equal(panel.querySelector('output').textContent,'3456-ABCD-EFGH');
  assert(login.disabled);type('2345-ABCD-EFGH');assert(login.disabled);
  type('3456 – abcd – efgh');assert(!login.disabled);login.click();await flush();
  assert.deepEqual(calls,[{islem:'parentStudentAccessCode',t:'student-token',renew:false},{islem:'parentStudentAccessCode',t:'student-token',renew:false},{islem:'parentStudentAccessCode',t:'student-token',renew:true},{islem:'parentCodeLogin',code:'3456ABCDEFGH'}]);
  assert.equal(w.localStorage.getItem('dm_parent_session_v1'),'parent-token');
  assert.equal(w.localStorage.getItem('ing_token'),'student-token');
  panel.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert(!panel.isConnected);assert.equal(trigger.getAttribute('aria-expanded'),'false');
 }finally{w.dmParentBridge?.destroy();w.close();}
});
test('parent child registration opens even with a personal session and cancel safely returns to parent',async()=>{
 const dom=new JSDOM('<div id="login-container"><form id="loginForm"></form></div>',{url:'https://app.test/ingilizce/?kayit=1&veliCocuk=1',runScripts:'outside-only'}),w=dom.window;try{
 let target='';w.HTMLElement.prototype.scrollIntoView=()=>{};w.localStorage.setItem('ing_token','keep-student');w.localStorage.setItem('dm_parent_session_v1','parent-token');w.sessionStorage.setItem('dm_parent_child_signup',JSON.stringify({email:'p@example.invalid',at:Date.now()}));
 w.dmDiscoveryContext={raw:w.localStorage,session:w.sessionStorage,member:true,welcome:false,guest:false,navigate:url=>target=url,request:async()=>({})};w.eval(read('first-discovery.js'));await flush();
 assert.equal(w.dmFirstDiscovery.screen(),'register');w.document.querySelector('[data-action="parent-cancel"]').click();assert.equal(target,'veli-paneli.html');assert.equal(w.localStorage.getItem('ing_token'),'keep-student');assert.equal(w.localStorage.getItem('dm_parent_session_v1'),'parent-token');
 }finally{w.close();}
});
test('welcome renders the actual intro mascot and taps change its existing mood',async()=>{
 const dom=new JSDOM('<div id="login-container"><form id="loginForm"></form></div>',{url:'https://app.test/ingilizce/',runScripts:'outside-only'}),w=dom.window;try{
 let markupCalls=0;const moods=[];w.HTMLElement.prototype.scrollIntoView=()=>{};w.dmPapiSplash={characterMarkup:()=>'<svg class="dm-papi-character-svg"><path/></svg>'};w.DMPapi={html:()=>{markupCalls++;return '<svg class="dmp"></svg>';},react:(_el,m)=>moods.push(m)};w.dmDiscoveryContext={raw:w.localStorage,session:w.sessionStorage,member:false,welcome:true,guest:false,request:async()=>({})};w.eval(read('first-discovery.js'));await flush();
 const papi=w.document.querySelector('[data-action="papi-react"]');assert(papi.querySelector('svg.dmp'));assert.equal(markupCalls,1);papi.click();papi.click();assert.deepEqual(moods,['sevinc','saskin']);assert.equal(papi.querySelector('[role="status"]').textContent,'Vay canına!');
 }finally{w.close();}
});
