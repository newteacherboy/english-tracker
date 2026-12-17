import test from 'node:test';
import assert from 'node:assert/strict';
import {bindAnswerTap} from '../ingilizce/teacher-board/board.js';

function board(year2=false){
  const handlers={};
  const step={count:0,click(){this.count++}};
  const stage={addEventListener(type,fn){handlers[type]=fn}};
  const shell={querySelector(selector){
    if(selector.startsWith('.g2-placing'))return this.busy;
    if(selector.startsWith('.tb-answer-layer'))return this.layer;
    if(selector.startsWith(year2?'.g2-actions':'.tb-practice'))return step;
  }};
  bindAnswerTap(stage,shell,()=>!shell.drawing);
  function send(type,timeStamp,props={}){
    handlers[type]({target:{matches:()=>true},pointerId:1,isPrimary:true,button:0,
      clientX:30,clientY:30,timeStamp,...props});
  }
  function tap(t){send('pointerdown',t);send('pointerup',t+50);send('click',t+55)}
  return {send,tap,step,shell};
}
for(const year2 of [true,false])test('one answer per tap, year2='+year2,()=>{
  const {tap,step}=board(year2);
  tap(0);tap(120);tap(450);
  assert.equal(step.count,2);
  step.disabled=true;tap(1000);
  step.disabled=false;step.hidden=true;tap(1500);
  assert.equal(step.count,2);
});
test('skip controls, drawing, placement, scroll, long press and multi-touch',()=>{
  const {send,tap,shell,step}=board();
  shell.drawing=true;tap(0);shell.drawing=false;
  shell.busy=true;tap(500);shell.busy=false;
  shell.layer={style:{pointerEvents:'auto'}};tap(1000);shell.layer=null;
  for(const [event,props] of [['pointermove',{clientX:70}],['scroll'],['pointercancel'],
    ['pointerdown',{isPrimary:false}],['pointerdown',{target:{matches:()=>false}}]]){
    send('pointerdown',1500);send(event,1510,props);send('click',1560);
  }
  send('pointerdown',2000);send('click',3000);
  assert.equal(step.count,0);
  tap(3500);assert.equal(step.count,1);
});
