const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const read=name=>require('node:fs').readFileSync('ingilizce/'+name,'utf8');
function registration(t){
 const dom=new JSDOM('<body></body>',{url:'https://app.dijimedu.com/ingilizce/?kod=TEST123&sinifaKatil=1',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;
 t.after(()=>w.close());
 const calls=[];
 w.dmDiscoveryContext={session:w.sessionStorage,raw:w.localStorage,request:async body=>{calls.push(body);return {token:'test-token',status:'success'}}};
 w.eval(read('first-discovery.js'));
 return {w,calls};
}
for(const remove of [false,true])test('Student registration '+(remove?'respects removed invite':'sends and consumes the invite'),async t=>{
 const {w,calls}=registration(t);
 await new Promise(r=>w.addEventListener('load',r,{once:true}));
 const q=s=>w.document.querySelector(s);
 assert.equal(w.document.querySelectorAll('[data-action=remove-teacher-invite]').length,1);
 if(remove)q('[data-action=remove-teacher-invite]').click();
 for(const [key,value] of Object.entries({ageBand:'teen',username:'Sample123',educationStage:'middle',grade:'5',email:'demo@example.org'})){
  const el=q('[data-field='+key+']');
  el.value=value;
  el.dispatchEvent(new w.Event('change',{bubbles:true}));
 }
 q('#fdPassword').value='sample-only';
 q('[data-field=consent]').checked=true;
 q('[data-action=submit]').click();
 await new Promise(r=>setImmediate(r));
 assert.equal(calls[0].islem,'kayitOl');
 assert.equal(calls[0].ogretmenKodu,remove?'':'TEST123');
 assert.equal(w.sessionStorage.getItem('dm_zk_teacher_invite'),null);
 assert.equal(w.location.search,'');
});
