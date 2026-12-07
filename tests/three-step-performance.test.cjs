'use strict';
require('./_index-source.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('ingilizce/index.html','utf8');
test('both extracted stylesheets load in the same relative order',()=>{
 const secondary=html.indexOf('portal-secondary-extracted.css?v=20261015-1');
 const world=html.indexOf('portal-world-extracted.css?v=20261015-1');
 assert.ok(secondary>0 && world>secondary);
 for(const [name,min,needle] of [
  ['portal-secondary-extracted.css',27000,'shakeAnimation'],
  ['portal-world-extracted.css',24000,'bc-ka']]){
  const css=fs.readFileSync('ingilizce/'+name,'utf8');
  assert.ok(css.length>min,name+' unexpectedly small');
  assert.ok(css.includes(needle),name+' missing expected CSS');
 }
});
test('returning to Games after initial activation does not reload or repaint the catalog',async()=>{
 const vm=require('node:vm'),scripts=[];
 let active=false,activate,refreshes=0;
 const tab={classList:{contains:()=>active}};
 const window={dmGamesUI:{refresh(){refreshes++;}}};
 const document={
  getElementById:()=>tab,head:{append(script){scripts.push(script);}},
  createElement:()=>({}),dispatchEvent(){}
 };
 const observer=class {
  constructor(callback){activate=callback;}
  observe(){}
 };
 vm.runInNewContext(fs.readFileSync('ingilizce/lazy-games.js','utf8'),{window,document,Event,MutationObserver:observer});
 assert.equal(scripts.length,0);
 active=true;activate();
 assert.equal(scripts.length,3);
 for(const script of scripts)script.onload();
 await window.dmLazyGames.ready();
 assert.equal(refreshes,1);
 active=false;activate();
 active=true;activate();
 await window.dmLazyGames.ready();
 assert.equal(refreshes,1);
 assert.equal(scripts.length,3);
});
