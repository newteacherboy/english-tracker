import test from 'node:test';
import assert from 'node:assert/strict';
import {matchBlanks,blankTargets} from '../ingilizce/teacher-board/blank-targets.js';
import {upperKeys} from '../ingilizce/teacher-board/keys-upper.js';

test('7/46 orders slightly uneven rows and excludes the next exercise',()=>{
  const [, ,top,values]=upperKeys['7/46'][0];
  const lines=[[.8,.418],[.25,.422],[.7,.62],[.325,.621],[.2,.76]]
    .map(([x,y])=>({x,y,width:.13,dotted:true}));
  const points=matchBlanks(lines,[0,top,1,.6585-top],values);
  assert.deepEqual(points.map(p=>[p.x,p.value]),[
    [.25,'get married'],[.8,'award'],[.325,'move'],[.7,'graduate']
  ]);
  assert.deepEqual(matchBlanks(lines,[0,0,1,1],values),[]);
});
test('scan solid and dotted blanks without changing the page',t=>{
  const w=800,h=1100;
  const data=new Uint8ClampedArray(w*h*4).fill(255);
  for(let x=100;x<230;x++){
    for(const y of [280,580]){
      if(y===280 && x%6>1)continue;
      const p=4*(y*w+x);
      data.fill(0,p,p+3);
    }
  }
  const ctx={drawImage(){},getImageData(){return {data}}};
  const original=globalThis.document;
  t.after(()=>{globalThis.document=original});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const img={naturalWidth:w,naturalHeight:h};
  assert.deepEqual(blankTargets(img).map(p=>[p.row,p.dotted]),[[280,true],[580,false]]);
  ctx.getImageData=()=>{throw Error('Cross-origin image')};
  assert.deepEqual(blankTargets(img),[]);
});
