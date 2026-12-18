import test from 'node:test';
import assert from 'node:assert/strict';
import {answersForBook} from '../ingilizce/teacher-board/board-data.js';
import {additionalKeys,printedTargets} from '../ingilizce/teacher-board/additional-keys.js';
import {mountActivityAnswers} from '../ingilizce/teacher-board/book-media.js';
import fs from 'node:fs';

test('each active supplemental exercise is sourced and distinct within its edition and page',async()=>{
 const seen=new Set();
 for(const [id,rows] of Object.entries(additionalKeys)){
  const [book,p]=id.split('/');
  const old=await answersForBook(book);
  for(const [exercise,x,y,values,source] of rows){
   const key=id+'/'+exercise;
   assert.ok(!seen.has(key),key);
   seen.add(key);
   // Lower-grade guide entries take precedence over supplemental copies in book-media.
   if(old.lowerKeys?.[id]?.some(row=>row[0]===exercise))continue;
   assert.ok(!old.upperKeys?.[id]?.some(row=>row[0]===exercise),key);
   assert.ok(values.length&&values.every(v=>v.split(' · ')[1]?.trim()),key);
   assert.equal(new URL(source).protocol,'https:');
   assert.ok(x>0&&x<1&&y>0&&y<1);
   if(printedTargets[key]){
     assert.equal(printedTargets[key].length,values.length,key);
     assert.ok(printedTargets[key].flat().every(n=>n>0&&n<1));
   }
   if(book==='7m'||book==='8'){
    const catalog=JSON.parse(fs.readFileSync('ingilizce/teacher-board/edition-'+(book==='8'?'8bk':book)+'.json')).catalog;
    const page=catalog.themes.flatMap(t=>t.pages).find(v=>v.number===Number(p));
    assert.ok(page,key);
    assert.ok(!page.areas.length||page.areas.some(({rect:[l,t,w,h]})=>x>=l-.045&&x<=l+w+.01&&y+.006>=t&&y+.006<t+h),key);
   }
  }
 }
 for(const key of Object.keys(printedTargets))assert.ok(seen.has(key));
});

class Element {
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.classes=new Set();
  this.classList={add:k=>this.classes.add(k),toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k)}}
 append(...nodes){this.children.push(...nodes)}
 insertBefore(el){this.append(el)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(){} addEventListener(){} removeEventListener(){} contains(){return false}
 get lastChild(){return this.children.at(-1)}
 set innerHTML(v){this.append(new Element('div'))}
 querySelectorAll(s){return this.children.flatMap(el=>[...(el.tag===s||el.className?.split(' ').includes(s.slice(1))||el.classes?.has(s.slice(1))?[el]:[]),...el.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]}
}

test('Magellan listening, section view, reveal one line per click, undo, reset',async t=>{
 const doc=globalThis.document,fetch=globalThis.fetch;
 t.after(()=>{globalThis.document=doc;globalThis.fetch=fetch});
 globalThis.document={createElement:k=>new Element(k)};
 globalThis.fetch=async()=>({ok:false});
 const shell=new Element('shell');
 shell.append(new Element('.tb-original'),new Element('.tb-workspace'),new Element('.tb-footer'));
 const areas=[[.1,.37],[.47,.2],[.67,.28]].map(([y,h],i)=>({rect:[.05,y,.9,h],label:'Etkinlik '+(i+1)}));
 const page={number:47,areas};
 mountActivityAnswers(shell,{bookKey:'7',answers:await answersForBook('7'),page,area:areas[1],theme:{title:'Biographies',pages:[page]},teacherAnswers:new Map(),layoutPage(){},sound(){}});
 const shown=()=>shell.querySelectorAll('.is-shown');
 const step=shell.querySelector('.g2-step');
 assert.equal(shown().length,0);
 for(const [i,word] of ['Portugal','king','Pacifico'].entries()){
  step.onclick();
  assert.equal(shown().length,i+1);
  assert.ok(shown()[i].textContent.includes(word));
  assert.ok(Math.abs(parseFloat(shown()[i].style.top)-[54,58.4,63][i])<.4);
 }
 assert.equal(step.disabled,true);
 const click=label=>shell.querySelectorAll('button').find(b=>b.textContent===label).onclick();
 click('Geri al');assert.equal(shown().length,2);
 click('Sıfırla');assert.equal(shown().length,0);
});

import {verifiedAnswers,sources} from '../ingilizce/teacher-board/verified-answers.js';

test('edition-specific targets have sources, valid coordinates and unambiguous overrides',async()=>{
 for(const [id,groups] of Object.entries(verifiedAnswers)){
  const data=await answersForBook(id.split('/')[0]);
  const seen=new Set();
  for(const [key,code,source,style,targets] of groups){
   assert.equal(new URL(sources[source]).hostname,'eltarena.com');
   assert.ok(!seen.has(key)&&targets.length,id);
   seen.add(key);
   assert.ok(['blank','underline'].includes(style));
   if(code!=null){
    const rows=[...(data.upperKeys?.[id]||data.lowerKeys?.[id]||[]),...(additionalKeys[id]||[])];
    assert.equal(rows.filter(r=>r[0]===code).length,1,id);
   }else{
    for(const table of [...Object.values(data),additionalKeys]){
     const rows=table[id]||[];
     if(table===data.lowerKeys)assert.ok(!rows.some(row=>row[0]===key.replace(/^[0-9]+/,'')),id);
     else assert.equal(rows.length,0,id);
    }
   }
   for(const [value,x,y,w] of targets){
    assert.ok(value.trim()&&x>=w/2&&x+w/2<=1&&y>0&&y<1&&w>0,id);
   }
  }
 }
});

test('Biographies page targets replace old guides without revealing choices early',async t=>{
 const doc=globalThis.document,fetch=globalThis.fetch;
 t.after(()=>{globalThis.document=doc;globalThis.fetch=fetch});
 globalThis.document={createElement:k=>new Element(k)};
 globalThis.fetch=async()=>({ok:false});
 const answers=await answersForBook('7');
 for(const [number,rect,count] of [[46,[0,.15,1,.5],4],[47,[0,.68,1,.32],3],[52,[0,.59,1,.41],9]]){
  const shell=new Element('shell');
  shell.append(new Element('.tb-original'),new Element('.tb-workspace'),new Element('.tb-footer'));
  const area={rect,label:'Etkinlik'},page={number,areas:[area]};
  mountActivityAnswers(shell,{bookKey:'7',answers,page,area,theme:{title:'Biographies',pages:[page]},teacherAnswers:new Map(),layoutPage(){},sound(){}});
  const step=shell.querySelector('.g2-step');
  assert.equal(shell.querySelectorAll('.is-shown').length,0);
  assert.ok(shell.querySelectorAll('.tb-answer-marker').every(el=>!el.textContent));
  for(let n=1;n<=count;n++){
   step.onclick();
   const shown=shell.querySelectorAll('.is-shown');
   assert.equal(shown.length,n);
   if(number===46)assert.equal(shown[n-1].textContent,['get married','award','move','graduate'][n-1]);
   if(number===47)assert.ok(shown[n-1].classes.has('is-underline'));
   if(number===52)assert.equal(shown[n-1].textContent,String(n+1));
  }
  assert.equal(step.disabled,true);
 }
 assert.deepEqual(verifiedAnswers['7/47'][1][4].map(([v])=>v[0]),['b','a','b']);
});

test('On the Phone uses printed circles and dialogue lines in section and full-page views',async t=>{
 const doc=globalThis.document,fetch=globalThis.fetch;
 t.after(()=>{globalThis.document=doc;globalThis.fetch=fetch});
 globalThis.document={createElement:k=>new Element(k)};
 globalThis.fetch=async()=>({ok:false});
 const answers=await answersForBook('8');
 const catalog=JSON.parse(fs.readFileSync('ingilizce/teacher-board/edition-8bk.json')).catalog;
 for(const [number,count] of [[60,9],[64,6],[78,10]]){
  const theme=catalog.themes.find(t=>t.pages.some(p=>p.number===number));
  const page=theme.pages.find(p=>p.number===number);
  for(const area of [page.areas[0],null]){
   const shell=new Element('shell');
   shell.append(new Element('.tb-original'),new Element('.tb-workspace'),new Element('.tb-footer'),new Element('.tb-paper-space'));
   mountActivityAnswers(shell,{bookKey:'8',answers,page,area,theme,teacherAnswers:new Map(),layoutPage(){},sound(){}});
   const step=shell.querySelector('.g2-step');
   assert.equal(shell.querySelectorAll('.is-shown').length,0);
   for(let i=0;i<count;i++){
    step.onclick();
    const shown=shell.querySelectorAll('.is-shown');
    assert.equal(shown.length,i+1);
    const marker=shown[i],x=parseFloat(marker.style.left),y=parseFloat(marker.style.top);
    if(number===64){
     assert.equal(marker.textContent,'fdecba'[i]);
     assert.ok(Math.abs(x-[26.3,52.3,79.1][i%3])<.3);
     assert.ok(Math.abs(y-(i<3?39.9:55.6))<.3);
    }else if(number===60){
     assert.equal(marker.textContent,String(i+1));
     assert.ok(Math.abs(x-(i%2?38.4:69))<2 && y>30 && y<81);
    }else assert.ok(y>21 && y<45);
   }
   if(area)assert.equal(step.disabled,true);
  }
 }
});
