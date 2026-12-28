const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const portal=fs.readFileSync('ingilizce/teacher-portal.js','utf8');
const gate=fs.readFileSync('ingilizce/teacher-email-gate.js','utf8');
const guide=fs.readFileSync('ingilizce/email-guide.js','utf8');
const surface=fs.readFileSync('ingilizce/notice-surface.js','utf8');
test('mandatory verification is shared by both teacher session types',()=>{
 assert.match(portal,/key:'personal:'\+token/);
 assert.match(portal,/read:\(\)=>api\('memberStatus',\{\},token\)/);
 assert.match(portal,/resend:\(\)=>api\('memberEmailResend',\{\},token\)/);
 assert.match(portal,/key:'teacher:'\+token/);
 assert.match(portal,/read:\(\)=>api\('teacherPortalEmailStatus',\{\},token\)/);
 assert.match(portal,/resend:\(\)=>api\('teacherPortalEmailResend',\{\},token\)/);
 assert.doesNotMatch(portal,/dm_teacher_email_remind_v1|data-teg-later|data-verify-later/);
 assert.match(gate,/addEventListener\('cancel',e=>e.preventDefault\(\)\)/);
 assert.match(gate,/data.emailVerified\)===true/);
});
test('manual email guide opts out of automatic notice queue, signup remains eligible',()=>{assert.match(guide,/if\(source!=='signup'\)screen\.dataset\.emailGuideManual='1'/);assert.match(surface,/#dmEmailGuide:not\(\[data-email-guide-manual\]\)/);assert.match(guide,/data-eg-check[^>]*>/);assert.match(guide,/\[data-eg-check\].*addEventListener\('click',check\)/);});

test('server verdict controls gate; resend and focus use the current account only',async()=>{
 const vm=require('node:vm');
 const listeners={},events=new Map();
 const node=()=>({hidden:false,dataset:{},disabled:false,textContent:'',focus(){}});
 let currentDialog=null;
 const document={visibilityState:'visible',activeElement:null,addEventListener(name,fn){listeners[name]=fn;},
  body:{append(d){d.isConnected=true;currentDialog=d;}},
  createElement(){const nodes=new Map();return {isConnected:false,open:false,setAttribute(){},addEventListener(n,f){events.set(n,f);},showModal(){this.open=true;},remove(){this.isConnected=false;this.open=false;currentDialog=null;},querySelector(q){if(!nodes.has(q))nodes.set(q,node());return nodes.get(q);},querySelectorAll(){return [this.querySelector('[data-teg-resend]'),this.querySelector('[data-teg-check]')];}};}};
 const window={addEventListener(name,fn){listeners[name]=fn;}};
 vm.runInNewContext(gate,{window,document,setInterval:()=>1,clearInterval(){}});
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 let verified=false,current=true,reads=0,resends=0,done=0;
 const ctx={key:'teacher:1',isCurrent:()=>current,read:async()=>{reads++;return {emailVerified:verified,email:'teacher@example.test'};},resend:async()=>{resends++;return {verified:false,mesaj:'Gönderildi'};},onVerified:()=>done++};
 window.dmTeacherEmailGate.start(ctx);await tick();assert.equal(currentDialog.open,true);
 let prevented=false;events.get('cancel')({preventDefault(){prevented=true;}});assert.equal(prevented,true);
 currentDialog.querySelector('[data-teg-resend]').onclick();await tick();assert.equal(resends,1);assert.equal(currentDialog.open,true);
 currentDialog.querySelector('[data-teg-check]').onclick();await tick();assert.equal(currentDialog.open,true);
 verified=true;listeners.focus();await tick();assert.equal(currentDialog,null);assert.equal(done,1);
 window.dmTeacherEmailGate.start(ctx);await tick();assert.equal(currentDialog,null);assert.equal(done,1);
 verified=false;window.dmTeacherEmailGate.start({...ctx,key:'teacher:2'});await tick();assert.equal(currentDialog.open,true);
 current=false;listeners.focus();await tick();assert.equal(currentDialog,null);assert(reads>=4);
});