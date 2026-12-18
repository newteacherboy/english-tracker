'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const code=fs.readFileSync('ingilizce/classroom-touch-guard.js','utf8');
function install(teacher=false,frame=false){
 const listeners=new Map(),styles=[];
 const document={
  currentScript:{hasAttribute:name=>frame&&name==='data-classroom-game'},
  createElement:()=>({textContent:''}),
  head:{append:style=>styles.push(style.textContent)},
  addEventListener:(type,fn,capture)=>{assert.equal(capture,true);listeners.set(type,fn)}
 };
 vm.runInNewContext(code,{window:{dmTeacherPortalMode:teacher},document});
 function dispatch(type,{game=false,editable=false,card=false,detail=0}={}){
  let cancelled=false,stopped=false;
  const event={detail,target:{closest:selector=>selector==='.gg-classroom-card'?card:selector.startsWith('input,')?editable:game||card},preventDefault(){cancelled=true},stopImmediatePropagation(){stopped=true}};
  listeners.get(type)?.(event);
  return {cancelled,stopped};
 }
 return {dispatch,styles};
}
const blocked={cancelled:true,stopped:true},allowed={cancelled:false,stopped:false};
test('teacher game blocks double clicks and selection without blocking normal play',()=>{
 const {dispatch,styles}=install(true);
 for(const event of ['dblclick','selectstart']){
  assert.deepEqual(dispatch(event,{game:true}),blocked);
  assert.deepEqual(dispatch(event,{game:true,editable:true}),allowed);
  assert.deepEqual(dispatch(event),allowed);
 }
 assert.deepEqual(dispatch('click',{game:true,detail:1}),allowed);
 assert.deepEqual(dispatch('click',{game:true,detail:2}),allowed);
 assert.deepEqual(dispatch('click',{card:true,detail:1}),allowed);
 assert.deepEqual(dispatch('click',{card:true,detail:2}),blocked);
 assert.match(styles[0],/touch-action:manipulation/);
 assert.match(styles[0],/user-select:none/);
 assert.match(styles[0],/user-select:auto/);
 assert.doesNotMatch(styles[0],/touch-action:manipulation\s*!important/);
});
test('classroom iframe protected from first document load, preserving input fields',()=>{
 const {dispatch}=install(false,true);
 assert.deepEqual(dispatch('dblclick'),blocked);
 assert.deepEqual(dispatch('selectstart'),blocked);
 assert.deepEqual(dispatch('dblclick',{editable:true}),allowed);
 assert.deepEqual(dispatch('click',{detail:2}),allowed);
});
test('student mode is untouched',()=>{
 const {dispatch,styles}=install();
 assert.equal(styles.length,0);
 assert.deepEqual(dispatch('dblclick',{game:true}),allowed);
});
