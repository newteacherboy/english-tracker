const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=f=>fs.readFileSync('ingilizce/'+f,'utf8');
test('legacy contact deadline does not open a blocking form or disable learning',()=>{
 const listeners={},removed=[],element={inert:true,removeAttribute(){}};
 const window={dmContactFrozen:true,kisiselBilgilerAc:()=>assert.fail('unexpected profile opening')};
 const document={getElementById:id=>({remove:()=>removed.push(id)}),querySelectorAll:()=>[element],addEventListener:(n,f)=>listeners[n]=f};
 vm.runInNewContext(src('contact-policy.js'),{window,document});
 listeners['dm:contact-block']({detail:{donuk:true,eksik:true}});
 assert.equal(window.dmContactFrozen,false);assert.equal(element.inert,false);
 assert(removed.includes('cpBlock'));
});
test('profile offers close controls regardless of former mandatory option',()=>{
 const s=src('kisisel-bilgiler.js');
 assert(!s.includes('secenek.zorunlu'));assert(!s.includes('dmContactFrozen'));
 assert(s.includes('cancel.onclick=()=>kapat()'));assert(s.includes('perde.querySelector(".kb-x").onclick = kapat'));
});
test('email reminders wait one minute initially and one hour after a reminder, across reopen and accounts',()=>{
 const s=src('member-experience.js');const part=s.slice(s.indexOf('const EMAIL_INTERVAL'),s.indexOf('let noticePolicyBusy'));
 let now=100000000,owner='Ada';const saved=new Map();
 const ctx={who:()=>owner,Date:{now:()=>now},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},document:{addEventListener(){}}};
 vm.createContext(ctx);vm.runInContext(part+';this.due=reminderDue;this.mark=markEmailPrompt;this.reset=()=>{reminderOwner="";emailNextAt=0}',ctx);
 assert.equal(ctx.due(),false);now+=60000;assert.equal(ctx.due(),true);ctx.mark();
 ctx.reset();assert.equal(ctx.due(),false);now+=3599000;assert.equal(ctx.due(),false);now+=1000;assert.equal(ctx.due(),true);
 owner='Other';assert.equal(ctx.due(),false);now+=60000;assert.equal(ctx.due(),true);
});
test('reminders check verified status and visible activities before showing',()=>{
 const s=src('member-experience.js');const p=s.slice(s.indexOf('function emailSafe()'),s.indexOf("document.addEventListener('dm:login',()=>{window.dmCommunicationNoticeRules"));
 assert(p.includes('status?.emailVerified'));assert(p.includes('dm-game-playing'));assert(p.includes('dmPapiJourney?.active?.()'));assert(p.includes('.kb-perde'));assert(p.includes('memberReminderClaim'));
 assert(src('email-guide.js').includes('Şimdilik devam et'));
});
