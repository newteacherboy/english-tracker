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

export function createPitch({player,rival,ball,level,seed,effects={}}){
 const random=randomFor(seed);
 const tone=(...args)=>effects.tone?.(...args);
 const announce=(...args)=>effects.announce?.(...args);
 const goal=index=>effects.goal?.(index);
function kickoff(direction){
 squeezeTime=0;
 effects.touch?.(null,false);
 Object.assign(player,{x:285,y:floor,vx:0,vy:0,shot:0});
 Object.assign(rival,{x:675,y:floor,vx:0,vy:0,shot:0});
 Object.assign(ball,{x:480,y:249,vx:direction*110,vy:-35,spin:0});
}
function checkGoal(index){
 const defender=index===0?rival:player;
 if(!defender.guard){goal(index);return;}
 defender.guard=false;ball.x=index===0?right-radius:left+radius;
 ball.vx=(index===0?-1:1)*Math.max(220,Math.abs(ball.vx));ball.vy=-180;
 announce('save',true);tone(460,.18,.12,720);
}
function motion(p,dir,jump,shot,dt,time,lift=false){
 p.vx+=(dir*(time>p.sprintUntil?350:265)-p.vx)*Math.min(dt*13,1);
 p.x=clamp(p.x+p.vx*dt,left+13,right-13);
 if(jump&&p.y===floor){p.vy=time>p.jumpUntil?-605:-525;if(p===player)tone(270,.11,.055,510);}
 p.vy+=1370*dt;p.y=Math.min(floor,p.y+p.vy*dt);if(p.y===floor)p.vy=0;
 p.shot=Math.max(0,p.shot-dt);if((shot||lift)&&p.shot===0){p.shot=.27;p.liftShot=lift;}
}
function contact(p){
 const dx=ball.x-p.x, dy=ball.y-(p.y-53);
 const kick=p.shot>.12&&Math.abs(dx)<49&&ball.y>p.y-43&&ball.y<p.y+12;
 if(kick){effects.touch?.(p,false);p.shot=.12;
 const lifted=p.lob||p.liftShot;
 ball.vx=p.side*(p.blast&&!p.lob?660:lifted?320:510)+p.vx*.25;
 ball.vy=lifted?-470:-155;
 if(p.lob)p.lob=false;else if(p.blast)p.blast=false;tone(125,.13,.16,49);announce('shot');return;}
 const distance=Math.hypot(dx,dy);
 if(distance>42)return;
 const nx=distance>.01?dx/distance:p.side, ny=distance>.01?dy/distance:0;
 ball.x=p.x+nx*42;ball.y=p.y-53+ny*42;
 const inward=(ball.vx-p.vx)*nx+(ball.vy-p.vy)*ny;
 if(inward>=0)return;
 const goalThreat=(p===player?ball.vx< -130&&p.x<220:ball.vx>130&&p.x>740)&&ball.y>bar;
 effects.touch?.(p,p.y<floor-10);
 ball.vx-=inward*1.48*nx;ball.vy-=inward*1.48*ny;
 const aerial=p.y<floor-10;
 ball.vx+=p.side*(aerial?(p.header?300:145):55);
 if(aerial&&p.header){ball.vy=Math.min(ball.vy,-150);p.header=false;}tone(145,.1,.11,68);
 if(goalThreat&&(p===player?ball.vx>0:ball.vx<0))announce('save');
 else if(p.y<floor-10)announce('aerial');
}
let squeezeTime=0;
function releaseTrappedBall(dt){
 const midpoint=(player.x+rival.x)/2;
 const between=ball.x>=Math.min(player.x,rival.x)-10&&ball.x<=Math.max(player.x,rival.x)+10;
 const nearPlayers=Math.abs(ball.y-(player.y-46))<44&&Math.abs(ball.y-(rival.y-46))<44;
 if(Math.abs(player.x-rival.x)<84&&between&&nearPlayers&&Math.abs(ball.vy)<235){
  squeezeTime+=dt;
  if(squeezeTime>.25){
   ball.x=midpoint;ball.y=Math.min(ball.y,player.y-92,rival.y-92);
   ball.vx=(random()<.5?-1:1)*(95+random()*135);
   ball.vy=-250-random()*100;
   squeezeTime=0;tone(175,.1,.07,300);
  }
 }else squeezeTime=0;
}

 function step(controls,time){
  const dt=stepSeconds;
 motion(player,Number(!!(controls&2))-Number(!!(controls&1)),controls&4,controls&8,dt,time,controls&16);
  const target=clamp(ball.x+ball.vx*(level*.05)+25,218,818);
  motion(rival,Math.abs(target-rival.x)<17?0:Math.sign(target-rival.x)*(.51+level*.087),
   Math.abs(ball.x-rival.x)<44+level*5&&ball.y<326&&ball.y>205&&ball.vy>0,
   Math.abs(ball.x-rival.x)<33+level*3&&ball.y>floor-38,dt,time);
 ball.vy+=710*dt;ball.vx=clamp(ball.vx,-720,720);
 ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.spin+=ball.vx*dt/28;
 releaseTrappedBall(dt);contact(player);contact(rival);
 if(ball.y>floor-radius){ball.y=floor-radius;if(ball.vy>95){ball.vy*=-.69;tone(84,.09,.05,44);}else ball.vy=0;ball.vx*=Math.pow(.45,dt);}
 if(ball.y<103){ball.y=103;ball.vy=Math.abs(ball.vy)*.73;}
 for(const edge of [left,right]){
  const dx=ball.x-edge,dy=ball.y-bar,dist=Math.hypot(dx,dy);
  if(dist>0&&dist<radius+7){const nx=dx/dist,ny=dy/dist;ball.x=edge+nx*22;ball.y=bar+ny*22;
   const dot=ball.vx*nx+ball.vy*ny;if(dot<0){ball.vx-=1.86*dot*nx;ball.vy-=1.86*dot*ny;tone(560,.18,.13,210);announce('bar');}
  }
 }
 if(ball.y>bar+radius){if(ball.x<left-radius)checkGoal(1);else if(ball.x>right+radius)checkGoal(0);}
 else if(ball.x<left||ball.x>right){ball.x=clamp(ball.x,left,right);ball.vx*=-.77;}

 }
 return {kickoff,step};
}

export function applyPower(player,power,time) {
 if(power==='sprint'||power==='jump') player[power+'Until']=time-6;
 else if(powerKeys.includes(power)) player[power]=true;
}

export function matchSeed(run) {
 return parseInt(run.slice(0,8),16)>>>0;
}

export function replayKafa(level,run,{controls,jokers}){
 if(typeof controls!=='string'||controls.length!==matchSteps
   ||!Array.isArray(jokers)||jokers.length!==quizSteps.length) return null;
 const player={side:1},rival={side:-1},ball={},scores=[0,0];
 const seed=matchSeed(run), quizDeck=matchQuiz(seed);
 const pitch=createPitch({player,rival,ball,level,seed,effects:{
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
