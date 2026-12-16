import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createAdRemote} from '../android-app/src/ad-remote.js';
const read=p=>readFileSync(new URL('../ingilizce/'+p,import.meta.url),'utf8');

test('teacher, rejected session, changed account and concurrent refresh',async()=>{
 let teacher=true,token='old',calls=0;
 const win={dmAndroidIsTeacher:()=>teacher,dmAndroidStudentName:()=>token,
  localStorage:{getItem:k=>k==='ing_token'?token:null},
  fetch:async()=>{calls++;return token==='old'?{status:401,ok:false}:{status:200,ok:true,json:async()=>({accountAgeHours:5})}}};
 const ads=createAdRemote({win,endpoint:'test'});
 await ads.refresh(true);assert.equal(calls,0);
 teacher=false;await ads.refresh(true);await ads.refresh(true);assert.equal(calls,1);
 token='next';await Promise.all([ads.refresh(true),ads.refresh(true)]);await ads.refresh();
 assert.equal(calls,2);assert.equal(ads.accountAgeHours(),5);
});
test('voice manifest loads once on demand, retries failed loads and honors stop',async()=>{
 const tags=[],window={AudioContext:class {async resume(){}}};
 const ctx={window,URL,setTimeout,clearTimeout,location:{href:'https://example.org/ingilizce/'},
 document:{createElement:()=>({remove(){}}),head:{appendChild:t=>tags.push(t)}}};
 vm.runInNewContext(read('papi-video/player.js'),ctx);
 assert.equal(tags.length,0);
 const voice=window.dmPapiVideoVoice;
 const failed=voice.play(['x']);await new Promise(setImmediate);
 assert.match(tags[0].src,/papi-video\/audio-index\.js/);tags[0].onerror();await assert.rejects(failed);
 const next=[voice.play(['x']),voice.play(['x'])];await new Promise(setImmediate);
 assert.equal(tags.length,2);voice.stop();window.DMPapiVideoAudio={};tags[1].onload();await Promise.all(next);
});
test('Kafa resumes a completed transcript in the same tab without saving credentials',()=>{
 const code=read('live-duel.js');let data=null,sent=null;
 const ctx={window:{},document:{hidden:false},token:()=> 'SECRET',who:()=> 'tester',
 sessionStorage:{getItem:()=>data,setItem:(_,v)=>data=v,removeItem:()=>data=null},inDuel:false,layer:null,
 busyScreen:()=>false,waitForResult:(...args)=>sent=args};
 vm.runInNewContext(code.slice(code.indexOf('const pendingResults ='),code.indexOf('function waitForResult(')),ctx);
 const duel={id:'00000000-0000-4000-8000-000000000001',vsPapi:true};
 ctx.rememberKafa(duel,'Papi',{controls:'AB',jokers:[null,null]});assert(!data.includes('SECRET'));
 ctx.recoverKafa();assert.equal(sent[3].controls,'AB');ctx.forgetKafa(duel.id);assert.equal(data,null);
 ctx.rememberKafa(duel,'Papi',{controls:'CD',jokers:[null,null]});
 ctx.inDuel=false;ctx.who=()=> 'other';ctx.recoverKafa();assert.equal(data,null);assert.equal(sent[3].controls,'AB');
});
