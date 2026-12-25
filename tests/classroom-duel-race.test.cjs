const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function fixture(){
 class Element{
  constructor(){this.children=[];this.hidden=false;this.disabled=false;this.dataset={};this.attrs={};this.classes=new Set();this.style={setProperty:(k,v)=>this[k]=v};this.classList={add:(...ks)=>ks.forEach(k=>this.classes.add(k)),remove:(...ks)=>ks.forEach(k=>this.classes.delete(k)),toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k)};}
  append(...els){this.children.push(...els)} replaceChildren(...els){this.children=els} querySelector(k){return this[k]??=new Element()} addEventListener(){} setAttribute(k,v){this.attrs[k]=v} focus(){} getBoundingClientRect(){return {left:0,top:0,width:1000,height:500}} }
 const ids=new Map(),get=id=>ids.get(id)||ids.set(id,new Element()).get(id);
 const sides=[new Element(),new Element()],boards=[new Element(),new Element()];
 boards.forEach(b=>b.append(new Element(),new Element()));
 const doc={getElementById:get,createElement:()=>new Element(),querySelectorAll:s=>s==='.side'?sides:boards,querySelector:get,body:new Element(),addEventListener(){}};
 let now=0;const callbacks=new Map();let task=0;
 const ctx=vm.createContext({document:doc,window:{parent:null,setTimeout:()=>1,clearTimeout(){},AudioContext:null},performance:{now:()=>now},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:fn=>{callbacks.set(++task,fn);return task},clearTimeout:id=>callbacks.delete(id),localStorage:{getItem:()=>null},location:{href:'https://test.invalid'},console});
 ctx.window.parent=ctx.window;
 let source=fs.readFileSync('ingilizce/papi-balon-duellosu/game.js','utf8').replace(/\bloadBank\(\);\s*$/,'');
 vm.runInContext(source,ctx);
 const run=code=>vm.runInContext(code,ctx);
 run('registerWords(Array.from({length:18},(_,i)=>({sinif:4,unite:1+i%2,ingilizce:"word"+i,turkce:"anlam"+i})));grade.value="4";chooseGrade();mode=4;beginMatch()');
 return {run,get,setNow:v=>now=v};
}
test('four players answer independently, opposing balloon grows and first 30 ends race',()=>{
 const f=fixture(),run=f.run;
 assert.equal(run('slots.length'),4);
 run('answer(slots[0],slots[0].view.correct);answer(slots[2],slots[2].view.correct)');
 assert.equal(run('answered.join(",")'),'1,1');
 assert.equal(run('slots[1].locked||slots[3].locked'),false);
 run('answered=[29,1];answer(slots[1],slots[1].view.correct)');
 assert.equal(run('phase'),'finished');
 assert.ok(f.get('track1').classes.has('burst'));assert.ok(!f.get('track0').classes.has('burst'));
 assert.equal(f.get('effects').children.length,77);
});
test('timeout pops lower score; equal scores do not pop',()=>{
 for(const [scores,expected] of [[[3,7],0],[[5,5],null]]){
  const f=fixture(),run=f.run;run('answered=['+scores.join(',')+']');
  f.setNow(60001);run('answer(slots[0],slots[0].view.correct)');
  assert.equal(run('phase'),'finished');for(let i=0;i<2;i++)assert.equal(f.get('track'+i).classes.has('burst'),i===expected);
 }
});
test('football has all 18 current clubs and multi-unit selection',()=>{
 const html=fs.readFileSync('ingilizce/papi-gol-duellosu/index.html','utf8');
 const teams=vm.runInNewContext(html.match(/const teams=(.*?);/)[1]);
 assert.equal(teams.length,18);assert.equal(new Set(teams.map(t=>t[0])).size,18);
 for(const name of ['Samsunspor','Amedspor','Çorum FK','Erzurumspor','Göztepe','Kocaelispor'])assert.ok(teams.some(t=>t[0]===name));
 assert.match(html,/picked.length\?picked:buttons/);
});
