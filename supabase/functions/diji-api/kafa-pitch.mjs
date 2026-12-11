// Fixed-step match simulation shared by the browser and the XP verifier.
export const stepSeconds = 1 / 120;
export const matchSteps = 40 * 120;
export const quizSteps = [12 * 120, 26 * 120];
export const powerKeys = ['sprint','jump','blast','lob','header','guard'];
export const quizBank=[
 ['goal','gol','direk','savunma'],
 ['save','kurtarış','beraberlik','başlama vuruşu'],
 ['header','kafa vuruşu','serbest vuruş','kaleci'],
 ['crossbar','üst direk','yan çizgi','kale ağı'],
 ['kick-off','başlama vuruşu','son düdük','köşe vuruşu'],
 ['equalizer','beraberlik golü','ilk gol','kale vuruşu'],
 ['goalkeeper','kaleci','hakem','forvet'],
 ['net','kale ağı','forma','tribün'],
 ['referee','hakem','taraftar','spiker'],
 ['teammate','takım arkadaşı','rakip','kaptan']
];

const floor=405, left=90, right=870, bar=298, radius=15;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function randomFor(seed) {
 let rng=seed>>>0;
 return ()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
}

export function matchQuiz(seed) {
 const random=randomFor(seed^0x8ca26c16);
 function shuffle(items) {
  const ordered=[...items];
  for(let i=ordered.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [ordered[i],ordered[j]]=[ordered[j],ordered[i]];
  }
  return ordered;
 }
 return {questions:shuffle(quizBank),powers:shuffle(powerKeys)};
}

export const marketPowers = {
 quick:['Hız Patlaması',5,'5. saniyeden itibaren 8 saniye daha hızlı koş.'],
 spring:['Süper Zıplama',10,'5. saniyeden itibaren 8 saniye daha yükseğe zıpla.'],
 chip:['Altın Aşırtma',15,'İlk şutun yüksek bir kavisle gider.'],
 shield:['Kale Kalkanı',22,'Kalene giden ilk golü engeller.'],
 smallGoal:['Kale Küçültme',30,'5. saniyeden itibaren kendi kalen 12 saniye küçülür.'],
 bigGoal:['Kale Büyütme',36,'5. saniyeden itibaren rakip kale 12 saniye büyür.'],
 rocket:['Roket Şut',44,'İlk şutun çok hızlı ve havadan gider.'],
 freeze:['Rakibi Dondur',50,'5. saniyede rakibin hareketi 4 saniye durur.']
};
const marketAt=matchSteps-5*120;
const inMarketWindow=(remaining,duration)=>remaining<=marketAt&&remaining>marketAt-duration*120;

export function createPitch({player,rival,ball,level,seed,marketPower=null,effects={}}){
 const random=randomFor(seed);
 const tone=(...args)=>effects.tone?.(...args);
 let stepIndex=0, rocket=marketPower==='rocket', chip=marketPower==='chip', shield=marketPower==='shield';
 let bars=[bar,bar];
 const goalBars=()=>bars;
 function kickoff(direction){
  Object.assign(player,{x:285,y:floor,vx:0,vy:0,shot:0});
  Object.assign(rival,{x:675,y:floor,vx:0,vy:0,shot:0});
  Object.assign(ball,{x:480,y:249,vx:direction*110,vy:-35,spin:0});
 }
 function checkGoal(index){
  const defender=index===0?rival:player;
  if(!defender.guard&&!(index===1&&shield)){effects.goal?.(index);return;}
  if(defender.guard)defender.guard=false;else shield=false;
  ball.x=index===0?right-radius:left+radius;
  ball.vx=(index===0?-1:1)*Math.max(245,Math.abs(ball.vx));ball.vy=-245;
  tone(460,.18,.12,720);
 }
 function motion(p,dir,jump,shot,dt,time,lift=false,boost=1){
  p.vx+=(dir*(time>(p.sprintUntil??Infinity)?365:282)*boost-p.vx)*Math.min(dt*20,1);
  p.x=clamp(p.x+p.vx*dt,left+14,right-14);
  if(jump&&p.y===floor){p.vy=(time>(p.jumpUntil??Infinity)?-650:-555)*(boost>1.25?1.08:1);if(p===player)tone(270,.11,.055,510);}
  p.vy+=1370*dt;
  p.y=Math.min(floor,p.y+p.vy*dt);
  if(p.y===floor)p.vy=0;
  p.shot=Math.max(0,p.shot-dt);
  if((shot||lift)&&p.shot===0){p.shot=.25;p.liftShot=lift;}
  if(lift&&p.shot>.09)p.liftShot=true;
 }
 function separatePlayers(){
  if(Math.abs(player.y-rival.y)>=57||Math.abs(player.x-rival.x)>=62)return;
  const first=player.x<=rival.x?player:rival, other=first===player?rival:player;
  first.x=clamp((first.x+other.x-62)/2,left+14,right-76);
  other.x=first.x+62;
  if(first.vx>0)first.vx=0;
  if(other.vx<0)other.vx=0;
 }
 function kick(p){
  const facing=p.side*(ball.x-p.x);
  if(p.shot<=.09||facing< -12||facing>62||ball.y<p.y-76||ball.y>p.y+10)return false;
  p.shot=.09;
  const marketRocket=p===player&&rocket;
  const marketChip=p===player&&chip&&!marketRocket;
  const lifted=p.lob||p.liftShot||marketChip;
  ball.x=p.x+p.side*Math.max(41,facing);
  ball.y=Math.min(ball.y,floor-radius-2);
  ball.vx=p.side*(marketRocket?720:lifted?365:p.blast?660:535)+p.vx*.18;
  ball.vy=marketRocket?-255:lifted?-495:-260;
  if(marketRocket)rocket=false;
  else if(marketChip)chip=false;
  else if(p.lob)p.lob=false;
  else if(p.blast)p.blast=false;
  tone(137,.13,.15,51);
  return true;
 }
 function contact(p,offset,minDistance){
  const dx=ball.x-p.x,dy=ball.y-(p.y-offset);
  const distance=Math.hypot(dx,dy);
  if(distance>=minDistance)return;
  const nx=distance>.01?dx/distance:p.side,ny=distance>.01?dy/distance:0;
  ball.x=p.x+nx*minDistance;
  ball.y=p.y-offset+ny*minDistance;
  const inward=(ball.vx-p.vx)*nx+(ball.vy-p.vy)*ny;
  if(inward>=0)return;
  ball.vx-=inward*1.45*nx;
  ball.vy-=inward*1.45*ny;
  if(offset===53&&p.y<floor-10){
   ball.vx+=p.side*(p.header?275:125);
   ball.vy=Math.min(ball.vy,p.header?-265:-155);
   p.header=false;
  }else if(Math.abs(p.vx)>70&&ball.y>=floor-radius-12){
   ball.vy=Math.min(ball.vy,-150);
  }
  if(inward<-90)tone(145,.1,.1,68);
 }
 function releaseTrappedBall(){
  const x1=Math.min(player.x,rival.x),x2=Math.max(player.x,rival.x);
  if(x2-x1>86||ball.x<x1||ball.x>x2||Math.abs(player.y-rival.y)>33||
     ball.y<Math.max(player.y,rival.y)-76||ball.vy<-275)return false;
  ball.x=(x1+x2)/2;
  ball.y=Math.min(ball.y,player.y-83,rival.y-83);
  ball.vx=(random()<.5?-1:1)*(84+random()*100);
  ball.vy=-365;
  tone(175,.1,.07,300);
  return true;
 }
 function step(controls,time){
  const dt=stepSeconds,remaining=matchSteps-stepIndex++;
  const speed=marketPower==='quick'&&inMarketWindow(remaining,8)?1.32:1;
  const highJump=marketPower==='spring'&&inMarketWindow(remaining,8);
  if(highJump&&player.y===floor&&controls&4){
   player.y-=.01;player.vy=-705;tone(270,.11,.055,560);
  }
  motion(player,Number(!!(controls&2))-Number(!!(controls&1)),controls&4,controls&8,dt,time,controls&16,speed);
  const target=clamp(ball.x+ball.vx*(level*.05)+25,218,818);
  const frozen=marketPower==='freeze'&&inMarketWindow(remaining,4);
  if(frozen){rival.vx=0;rival.shot=0;}
  motion(rival,frozen||Math.abs(target-rival.x)<17?0:Math.sign(target-rival.x)*(.51+level*.087),
   !frozen&&Math.abs(ball.x-rival.x)<44+level*5&&ball.y<326&&ball.y>205&&ball.vy>0,
   !frozen&&Math.abs(ball.x-rival.x)<33+level*3&&ball.y>floor-38,dt,time);
  separatePlayers();
  ball.vy+=710*dt;
  ball.vx=clamp(ball.vx,-760,760);
  ball.x+=ball.vx*dt;
  ball.y+=ball.vy*dt;
  ball.spin+=ball.vx*dt/28;
  if(!releaseTrappedBall()){
   if(!kick(player)&&!kick(rival)){
    for(const p of [player,rival]){contact(p,53,42);contact(p,20,34);}
   }
  }
  if(ball.y>floor-radius){
   ball.y=floor-radius;
   if(ball.vy>88){ball.vy*=-.72;tone(84,.09,.05,44);}else ball.vy=0;
   ball.vx*=Math.pow(.45,dt);
  }
  if(ball.y<103){ball.y=103;ball.vy=Math.abs(ball.vy)*.73;}
  bars=[
   marketPower==='smallGoal'&&inMarketWindow(remaining,12)?bar+26:bar,
   marketPower==='bigGoal'&&inMarketWindow(remaining,12)?bar-26:bar
  ];
  for(const [i,edge] of [left,right].entries()){
   const crossbar=bars[i],dx=ball.x-edge,dy=ball.y-crossbar,dist=Math.hypot(dx,dy);
   if(dist>0&&dist<radius+7){
    const nx=dx/dist,ny=dy/dist;
    ball.x=edge+nx*22;ball.y=crossbar+ny*22;
    const dot=ball.vx*nx+ball.vy*ny;
    if(dot<0){ball.vx-=1.86*dot*nx;ball.vy-=1.86*dot*ny;tone(560,.18,.13,210);}
   }
   if(i===0?ball.x>=left:ball.x<=right)continue;
   if(ball.y<=crossbar+radius){ball.x=edge;ball.vx*=-.77;continue;}
   if(i===0?ball.x<left-radius:ball.x>right+radius)checkGoal(1-i);
  }
 }
 return {kickoff,step,goalBars};
}

export function applyPower(player,power,time) {
 if(power==='sprint'||power==='jump') player[power+'Until']=time-6;
 else if(powerKeys.includes(power)) player[power]=true;
}

export function matchSeed(run) {
 return parseInt(run.slice(0,8),16)>>>0;
}

export function replayKafa(level,run,{controls,jokers},marketPower=null){
 if(typeof controls!=='string'||controls.length!==matchSteps
   ||!Array.isArray(jokers)||jokers.length!==quizSteps.length) return null;
 const player={side:1},rival={side:-1},ball={},scores=[0,0];
 const seed=matchSeed(run), quizDeck=matchQuiz(seed);
 const pitch=createPitch({player,rival,ball,level,seed,marketPower,effects:{
  goal(index){
   scores[index]++;
   pitch.kickoff((scores[0]+scores[1])%2 ? -1 : 1);
  }
 }});
 pitch.kickoff(1);
 for(let i=0;i<matchSteps;i++){
  const quiz=quizSteps.indexOf(i),time=(matchSteps-i-1)*stepSeconds;
  if(quiz>=0&&jokers[quiz]!==null){
   const {word,answer,power}=jokers[quiz]??{};
   const [en,tr]=quizDeck.questions[quiz];
   if(en!==word||tr!==answer||!quizDeck.powers.slice(quiz*2,quiz*2+2).includes(power))return null;
   applyPower(player,power,time);
  }
  const value=controls.charCodeAt(i)-65;
  if(value<0||value>31)return null;
  pitch.step(value,time);
 }
 return scores;
}
