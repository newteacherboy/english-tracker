const hpByStage=[50,75,100,130,165],dmg=[12,15,19,23,28],limits=[7,6,5,4,4];
const cards={fire:[2,26],shield:[1,22],heal:[1,25],storm:[3,42],ice:[2,33],sun:[2,38]};
export const bonusIndex=(seed,correct)=>((seed+Math.imul(correct,2654435761))>>>0)%3;
// Actions: [card id, answer's index in original four options], or ['pass'].
// All indexed questions have correct answer in position zero; replay verifies rather than accepts claimed score.
export function verifyRun(stage,seed,controls){
 if(!Number.isInteger(stage)||stage<1||stage>5||!Number.isInteger(seed)||seed<1||seed>2147483646||!Array.isArray(controls)||!controls.length||controls.length>200)return null;
 let hp=100,enemy=hpByStage[stage-1],mana=3,shield=0,turn=1,correct=0,wrong=0;
 const permitted=['fire','shield','heal',stage>=4?'sun':stage>=2?'ice':'storm'];
 function attack(){let d=dmg[stage-1]+(turn%3===0?7:0),b=Math.min(shield,d);shield-=b;hp=Math.max(0,hp-d+b);if(hp>0){turn++;mana=4}}
 for(const a of controls){
  if(!Array.isArray(a)||hp<=0||enemy<=0)return null;
  if(a.length===1&&a[0]==='pass'){attack();continue}
  if(a.length!==2||!permitted.includes(a[0])||!Number.isInteger(a[1])||a[1]<0||a[1]>3)return null;
  const [cost,power]=cards[a[0]];if(cost>mana)return null;
  if(a[1]!==0){wrong++;attack();continue}
  correct++;mana-=cost;
  switch(a[0]){case 'shield':shield+=power;break;case 'heal':hp=Math.min(100,hp+power);break;default:enemy=Math.max(0,enemy-power);if(a[0]==='ice')shield+=6;if(a[0]==='sun')hp=Math.min(100,hp+8)}
  if(enemy<=0)continue;
  if(correct%3===0){let n=bonusIndex(seed,correct);if(n===0)mana=Math.min(4,mana+2);if(n===1)hp=Math.min(100,hp+20);if(n===2)shield+=15}
  if(mana===0)attack();
 }
 if(enemy>0&&hp>0)return null;
 return {seed,hp,wrong,won:enemy<=0,ticks:Math.max(120,controls.length*40)};
}
