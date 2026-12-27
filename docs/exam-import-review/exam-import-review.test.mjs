import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
import {verifySelectedFile} from './exam-import-review.mjs';
const raw=JSON.stringify({program:'standard',revision:'synthetic',groups:[{}, {}, {}]});
const manifest={program:'standard',revision:'synthetic',count:3,sha256:createHash('sha256').update(raw).digest('hex')};
const file=new Blob([raw]);
test('synthetic correct package',async()=>assert.equal(await verifySelectedFile(file,manifest,{digest:webcrypto.subtle}),raw));
test('altered bytes denied',async()=>assert.rejects(verifySelectedFile(new Blob([raw+' ']),manifest,{digest:webcrypto.subtle}),/eşleşmiyor/));
test('wrong scope denied',async()=>assert.rejects(verifySelectedFile(file,{...manifest,program:'cyd'},{digest:webcrypto.subtle}),/uyuşmuyor/));
test('wrong count denied',async()=>assert.rejects(verifySelectedFile(file,{...manifest,count:9},{digest:webcrypto.subtle}),/uyuşmuyor/));
test('missing file, oversize and missing crypto denied',async()=>{for(const [f,digest] of [[null,webcrypto.subtle],[{size:8000001},webcrypto.subtle],[file,null]])await assert.rejects(verifySelectedFile(f,manifest,{digest}));});

import {mountExamImportReview} from './exam-import-review.mjs';
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.textContent='';this.disabled=false;this.files=[];}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 setAttribute(k,v){this.attributes[k]=v;}
}
function descendants(root,tag){return [...(root.tag===tag?[root]:[]),...root.children.flatMap(x=>descendants(x,tag))];}
function withMockDOM(fn){
 return async()=>{
  const previous=globalThis.document;
  globalThis.document={createElement:tag=>new Element(tag)};
  try{await fn();}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 };
}
const preview=()=>({ok:true,programs:[{...manifest,received:false}]});
function setup({owner=()=>true,send=async()=>({ok:true,staged:true})}={}){
 const root=new Element('root');const calls=[];
 const mount=()=>mountExamImportReview(root,{isOwner:owner,request:async(op,program,body)=>{calls.push({op,program,body});return op==='status'?preview():send();}});
 return {root,calls,mount};
}
test('UI: no file transfer until explicit second action',withMockDOM(async()=>{
 const {root,calls,mount}=setup(); await mount();
 const [input]=descendants(root,'input'),[button]=descendants(root,'button');
 input.files=[file];input.onchange();await button.onclick();assert.equal(calls.length,1);
 assert.equal(button.textContent,'Özel incelemeye gönder');
 await button.onclick();assert.equal(calls.length,2);assert.equal(calls[1].body,raw);
 assert.equal(button.textContent,'İnceleme için alındı');assert.ok(button.disabled);
}));
test('UI: changed file resets confirmation',withMockDOM(async()=>{
 const {root,calls,mount}=setup(); await mount();
 const [input]=descendants(root,'input'),[button]=descendants(root,'button');
 input.files=[file];input.onchange();await button.onclick();
 input.files=[new Blob([raw+' '])];input.onchange();await button.onclick();assert.equal(calls.length,1);
 assert.equal(button.textContent,'Dosyayı doğrula');
}));
test('UI: revoked owner cannot submit verified file',withMockDOM(async()=>{
 let active=true;const {root,calls,mount}=setup({owner:()=>active});await mount();
 const [input]=descendants(root,'input'),[button]=descendants(root,'button');
 input.files=[file];input.onchange();await button.onclick();active=false;await button.onclick();
 assert.equal(calls.length,1);
}));
test('UI: rejected server stage remains unconfirmed; retry requires new verification',withMockDOM(async()=>{
 const {root,calls,mount}=setup({send:async()=>({ok:false,error:'closed'})});await mount();
 const [input]=descendants(root,'input'),[button]=descendants(root,'button');
 input.files=[file];input.onchange();await button.onclick();await button.onclick();
 assert.equal(calls.length,2);assert.equal(button.textContent,'Dosyayı doğrula');
 await button.onclick();assert.equal(calls.length,2);
}));
test('UI: disposal prevents verified file upload',withMockDOM(async()=>{
 const {root,calls,mount}=setup();const dispose=await mount();
 const [input]=descendants(root,'input'),[button]=descendants(root,'button');
 input.files=[file];input.onchange();await button.onclick();dispose();await button.onclick();
 assert.equal(calls.length,1);assert.equal(root.children.length,0);
}));
