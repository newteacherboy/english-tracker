import test from 'node:test';
import assert from 'node:assert/strict';
import {deliverRichFile,pdfDownloadMethod} from '../ingilizce/exam-rich-ui.mjs';
const pdf=new Blob(['%PDF-1.4'],{type:'application/pdf'}),name='DijiMedu-5-S1-A-Ogrenci.pdf';
function fixture(){const log=[],link={style:{},click(){log.push(['click',this.href,this.target,this.download]);},remove(){log.push(['remove'])}};return {log,link,host:{URL:{createObjectURL(b){assert.equal(b,pdf);return 'blob:parent-test'},revokeObjectURL(u){log.push(['revoke',u])}},document:{createElement(t){assert.equal(t,'a');return link},body:{append(n){assert.equal(n,link);log.push(['append'])}}},File,navigator:{canShare:()=>true,share(data){log.push(['share',data.files[0].name]);return Promise.resolve()}}}};}
test('explicit download uses host document and never navigates exam iframe',()=>{const {host,log}=fixture();let cleanup;deliverRichFile(host,pdf,name,'download',(f,ms)=>{cleanup=f;assert.equal(ms,300000)});assert.deepEqual(log,[['append'],['click','blob:parent-test','_blank',name],['remove']]);cleanup();assert.deepEqual(log.at(-1),['revoke','blob:parent-test']);});
test('separate PDF preview keeps a new window target and no download attribute',()=>{const {host,log}=fixture();deliverRichFile(host,pdf,name,'open',()=>{});assert.deepEqual(log[1],['click','blob:parent-test','_blank',undefined]);});
test('file share is invoked synchronously without navigating or generating a URL',async()=>{const {host,log}=fixture();const task=deliverRichFile(host,pdf,name,'share',()=>{});assert.deepEqual(log,[['share',name]]);await task;});
test('invalid name or method and unsupported sharing fail closed',()=>{const {host,log}=fixture();assert.throws(()=>deliverRichFile(host,pdf,'https://bad.test/foo.pdf'));assert.throws(()=>deliverRichFile(host,pdf,name,'navigate'));host.navigator.canShare=()=>false;assert.throws(()=>deliverRichFile(host,pdf,name,'share'));assert.deepEqual(log,[]);});

test('preview warms both formats; one click delivers current file synchronously, share and selection changes stay isolated',async()=>{
 const {mountRichPilot}=await import('../ingilizce/exam-rich-ui.mjs');
 const codes=Array.from({length:5},(_,i)=>'ENG.5.1.R'+(i+1)),distribution=Object.fromEntries(codes.map(c=>[c,1]));
 const bank={term:1,exam:2,status:'editorial-draft',scenarios:{5:{1:distribution}},groups:codes.flatMap((code,i)=>['A','B'].map(version=>({id:i+version,grade:5,code,version,level:'Orta',points:20,title:'Synthetic',kind:'read',source:{type:'text',text:'Fixture '+version},items:Array.from({length:4},()=>({prompt:'Question '+version,answer:'Answer '+version,points:5}))})))};
 const catalog={5:Object.fromEntries(codes.map(c=>[c,['',[0,0,0,0,0,1]]]))};
 // Each difficulty is genuinely separate, and grade 6 deliberately has only medium.
 const medium=bank.groups.slice();
 for(const level of ['Kolay','Zor'])bank.groups.push(...medium.map(g=>({...g,id:g.id+'-'+level,level,source:{type:'text',text:'Different '+level+' '+g.version}})));
 const distribution6=Object.fromEntries(codes.map(c=>[c.replace('.5.','.6.'),1]));
 bank.scenarios[6]={1:distribution6};bank.groups.push(...medium.map(g=>({...g,id:g.id+'-6',grade:6,code:g.code.replace('.5.','.6.')})));
 catalog[6]=Object.fromEntries(Object.keys(distribution6).map(c=>[c,['',[0,0,0,0,0,1]]]));
 const log=[],elements=new Map(),el=s=>{
  if(!elements.has(s))elements.set(s,{value:s==='.version'?'A':s==='.kind'?'student':'',style:{},hidden:false,disabled:false,options:[],replaceChildren(...opts){this.options=opts;this.value=opts[0]?.value??'';},removeAttribute(){},setAttribute(){},querySelectorAll(){return [];}});
  return elements.get(s);
 };
 const root={querySelector:s=>s==='.remote-program'||s==='.remote-load'?null:el(s),querySelectorAll:()=>[],replaceChildren(){}};
 const original={window:globalThis.window,document:globalThis.document,Option:globalThis.Option,setTimeout:globalThis.setTimeout};
 const host={File,navigator:{canShare:()=>true,share(d){log.push(['share',d.files[0].name]);return Promise.resolve();}},URL:{createObjectURL(blob){assert(blob.size);return 'blob:test'},revokeObjectURL(){}},document:{createElement(){return {style:{},click(){log.push(['download',this.download,this.target]);},remove(){}}},body:{append(){}}}};
 globalThis.window={parent:host};globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};
 globalThis.document={createElement:()=>({toDataURL:()=> 'data:image/jpeg;base64,/9j/2Q==',getContext:()=>({measureText:s=>({width:s.length*6}),fillText(){},scale(){},fillRect(){},strokeRect(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},drawImage(){}})})};
 globalThis.setTimeout=(fn,ms,...args)=>{const h=original.setTimeout(fn,ms,...args);if(ms>=300000)h.unref();return h;};
 let active=true,dispose;
 const waitReady=async()=>{for(let i=0;i<100;i++){if(!el('.pdf').disabled&&!el('.word').disabled)return;await new Promise(r=>original.setTimeout(r,20));}assert.fail('Formats did not become ready');};
 try{
  dispose=mountRichPilot(root,{isAuthorized:()=>active,catalog,identity:()=>({}),initialBank:bank});
  assert(el('.pdf').disabled);assert.equal(el('.rich-preview-box').hidden,true);assert.equal(el('.show-preview').disabled,false);assert.equal(el('.rich-summary').hidden,false);assert.equal(el('.summary-points').textContent,'100/100');el('.show-preview').onclick();assert.equal(el('.rich-question-stage').hidden,false);assert(el('.pdf').disabled);el('.continue-preview').onclick();assert.equal(el('.rich-preview-box').hidden,false);await waitReady();assert.equal(el('.summary-points').textContent,'100/100');
  const firstSet=el('.set-number').textContent.match(/Set (\d+)/)[1],firstName='DijiMedu-5-S1-A-Set'+firstSet+'-Ogrenci';assert(!root.innerHTML.includes('rich-ready'));const p=el('.pdf').onclick();assert.deepEqual(log.at(-1),['download',firstName+'.pdf','_blank']);await p;
  const w=el('.word').onclick();assert.deepEqual(log.at(-1),['download',firstName+'.docx','_blank']);await w;
  const sh=el('.pdf-share').onclick();assert.deepEqual(log.at(-1),['share',firstName+'.pdf']);await sh;
  host.navigator.userAgent='iPhone';const mobile=el('.pdf').onclick();assert.deepEqual(log.at(-1),['share',firstName+'.pdf']);await mobile;host.navigator.userAgent='Desktop';el('.new-set').onclick();assert.notEqual(el('.set-number').textContent.match(/Set (\d+)/)[1],firstSet);await waitReady();el('.edit-settings').onclick();assert(el('.rich-preview-box').hidden);assert(el('.pdf').disabled);el('.version').value='B';el('.version').onchange();el('.show-preview').onclick();assert.equal(el('.rich-question-stage').hidden,false);assert(el('.pdf').disabled);el('.continue-preview').onclick();el('.kind').value='key';el('.kind').onchange();
  assert(el('.pdf').disabled);await waitReady();const b=el('.pdf').onclick();assert.deepEqual(log.at(-1),['download','DijiMedu-5-S1-B-Set'+el('.set-number').textContent.match(/Set (\d+)/)[1]+'-Anahtar.pdf','_blank']);await b;
  assert(!root.innerHTML.includes('Yönetici · Özel pilot paketi'));assert(!root.innerHTML.includes('type="file"'));
  el('.edit-settings').onclick();el('.kind').value='student';el('.kind').onchange();
  assert(el('.level').options.every(o=>!o.disabled));
  for(const level of ['Kolay','Zor']){
   el('.level').value=level;el('.level').onchange();assert.equal(el('.show-preview').disabled,false);
   el('.show-preview').onclick();assert.equal(el('.rich-question-stage').hidden,false);assert(el('.pdf').disabled);el('.continue-preview').onclick();await waitReady();assert(el('.preview').srcdoc.includes('Different '+level));assert(el('.set-number').textContent.includes(level));
   await el('.pdf').onclick();assert(log.at(-1)[1].includes('-'+level+'-'));el('.edit-settings').onclick();
  }
  el('.grade').value='6';el('.grade').onchange();assert.equal(el('.level').value,'Orta');assert.equal(el('.level').options.find(o=>o.value==='Kolay').disabled,true);assert.equal(el('.level').options.find(o=>o.value==='Zor').disabled,true);
  // Even an injected unsupported level cannot produce a document.
  el('.level').value='Zor';el('.level').onchange();assert.equal(el('.show-preview').disabled,true);
  const before=log.length;active=false;await el('.word').onclick();assert.equal(log.length,before);
 }finally{dispose?.();Object.assign(globalThis,original);}
});

test('mobile PDF download opens native file share when available, desktop downloads directly',()=>{
 const {host}=fixture();host.navigator.userAgent='iPhone';assert.equal(pdfDownloadMethod(host,pdf,name),'share');
 host.navigator.userAgent='Mac Safari';host.navigator.platform='MacIntel';host.navigator.maxTouchPoints=5;assert.equal(pdfDownloadMethod(host,pdf,name),'share');
 host.navigator.maxTouchPoints=0;assert.equal(pdfDownloadMethod(host,pdf,name),'download');
 host.navigator.userAgent='Android';host.navigator.canShare=()=>false;assert.equal(pdfDownloadMethod(host,pdf,name),'download');
});


