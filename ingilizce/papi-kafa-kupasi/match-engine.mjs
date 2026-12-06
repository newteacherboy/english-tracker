export const STEP = 1 / 120;
export const MAX_STEPS = 10000;
export const arenaSize = Object.freeze({ floor:405, left:90, right:870, bar:298, radius:15 });
const {floor,left,right,bar,radius}=arenaSize;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

const quizBank=[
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
export const powers={
 sprint:['Hızlan','6 saniye daha hızlı koş.'],
 jump:['Yüksek sıçra','6 saniye daha yükseğe zıpla.'],
 blast:['Sert şut','Bir sonraki şut daha sert gider.'],
 lob:['Aşırtma','Bir sonraki şut yükseğe kalkar.'],
 header:['Güçlü kafa','Bir sonraki kafa vuruşu hızlanır.'],
 guard:['Kale kalkanı','Kalene giden bir topu geri çevirir.']
};
const quizTimes=[28,14];

function randomFrom(seed){
 let value=(seed>>>0)||1;
 return ()=>{
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return (value>>>0) / 4294967296;
 };
}
function shuffle(values,random){
 const deck=[...values];
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 return deck;
}
export function createMatch(seed,level,emit=()=>{}){
 const random=randomFrom(seed),deck=shuffle(quizBank,random),jokerDeck=shuffle(Object.keys(powers),random);
 const player={side:1},rival={side:-1},ball={};
 const match={player,rival,ball,steps:0,time:40,scores:[0,0],quiz:null,ended:false,lastTouch:null,lastHead:-Infinity};
 let squeezeTime=0,pause=0,questionIndex=0,remaining=4800;
 for(const p of [player,rival])p.sprintUntil=p.jumpUntil=Infinity;

 function kickoff(direction){
  match.lastHead=-Infinity;match.lastTouch=null;squeezeTime=0;
  Object.assign(player,{x:285,y:floor,vx:0,vy:0,shot:0});
  Object.assign(rival,{x:675,y:floor,vx:0,vy:0,shot:0});
  Object.assign(ball,{x:480,y:249,vx:direction*110,vy:-35,spin:0});
 }
 function checkGoal(index){
  const defender=index===0?rival:player;
  if(defender.guard){
   defender.guard=false;ball.x=index===0?right-radius:left+radius;
   ball.vx=(index===0?-1:1)*Math.max(220,Math.abs(ball.vx));ball.vy=-180;
   emit('action','save');emit('tone',460,.18,.12,720);
   return;
  }
  match.scores[index]++;pause=156;emit('goal',index);
 }
 function step(mask){
  if(match.ended||match.quiz)return;
  match.steps++;
  if(pause){
   if(!--pause){
    kickoff((match.scores[0]+match.scores[1])%2?-1:1);
    emit('resume');
   }
   return;
  }
  match.time=--remaining/120;
  if(!remaining){match.ended=true;return;}
  if(questionIndex<quizTimes.length&&remaining===quizTimes[questionIndex]*120){
   const [word,answer,...wrong]=deck[questionIndex];
   match.quiz={index:questionIndex,word,answer,options:shuffle([answer,...wrong],random),jokers:jokerDeck.slice(questionIndex*2,questionIndex*2+2)};
   return;
  }
  play(mask,STEP);
 }
 function resolveQuiz(pick,joker){
  const question=match.quiz;
  if(!question||!Number.isInteger(pick)||pick<0||pick>=question.options.length)return false;
  const correct=question.options[pick]===question.answer;
  if(correct){
   if(joker!==0&&joker!==1)return false;
   const key=question.jokers[joker];
   if(key==='sprint'||key==='jump')player[key+'Until']=match.time-6;
   else player[key]=true;
  }else if(joker!==-1)return false;
  questionIndex++;match.quiz=null;
  return true;
 }

 function motion(p,dir,jump,shot,dt,lift=false){
  p.vx+=(dir*(match.time>p.sprintUntil?350:265)-p.vx)*Math.min(dt*13,1);
  p.x=clamp(p.x+p.vx*dt,left+13,right-13);
  if(jump&&p.y===floor){p.vy=match.time>p.jumpUntil?-605:-525;if(p===player)emit("tone",270,.11,.055,510);}
  p.vy+=1370*dt;p.y=Math.min(floor,p.y+p.vy*dt);if(p.y===floor)p.vy=0;
  p.shot=Math.max(0,p.shot-dt);if((shot||lift)&&p.shot===0){p.shot=.27;p.liftShot=lift;}
 }
 function contact(p){
  const dx=ball.x-p.x, dy=ball.y-(p.y-53);
  const kick=p.shot>.12&&Math.abs(dx)<49&&ball.y>p.y-43&&ball.y<p.y+12;
  if(kick){match.lastTouch=p;match.lastHead=-Infinity;p.shot=.12;
  const lifted=p.lob||p.liftShot;
  ball.vx=p.side*(p.blast&&!p.lob?660:lifted?320:510)+p.vx*.25;
  ball.vy=lifted?-470:-155;
  if(p.lob)p.lob=false;else if(p.blast)p.blast=false;emit("tone",125,.13,.16,49);emit("action","shot");return;}
  const distance=Math.hypot(dx,dy);
  if(distance>42)return;
  const nx=distance>.01?dx/distance:p.side, ny=distance>.01?dy/distance:0;
  ball.x=p.x+nx*42;ball.y=p.y-53+ny*42;
  const inward=(ball.vx-p.vx)*nx+(ball.vy-p.vy)*ny;
  if(inward>=0)return;
  const goalThreat=(p===player?ball.vx< -130&&p.x<220:ball.vx>130&&p.x>740)&&ball.y>bar;
  match.lastTouch=p;match.lastHead=p.y<floor-10?match.steps * STEP:-Infinity;
  ball.vx-=inward*1.48*nx;ball.vy-=inward*1.48*ny;
  const aerial=p.y<floor-10;
  ball.vx+=p.side*(aerial?(p.header?300:145):55);
  if(aerial&&p.header){ball.vy=Math.min(ball.vy,-150);p.header=false;}emit("tone",145,.1,.11,68);
  if(goalThreat&&(p===player?ball.vx>0:ball.vx<0))emit("action","save");
  else if(p.y<floor-10)emit("action","aerial");
 }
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
    squeezeTime=0;emit("tone",175,.1,.07,300);
   }
  }else squeezeTime=0;
 }
 function play(mask,dt){
  motion(player,Number(!!(mask&2))-Number(!!(mask&1)),mask&4,mask&8,dt,mask&16);
   const target=clamp(ball.x+ball.vx*(level*.05)+25,218,818);
   motion(rival,Math.abs(target-rival.x)<17?0:Math.sign(target-rival.x)*(.51+level*.087),
    Math.abs(ball.x-rival.x)<44+level*5&&ball.y<326&&ball.y>205&&ball.vy>0,
    Math.abs(ball.x-rival.x)<33+level*3&&ball.y>floor-38,dt);
  ball.vy+=710*dt;ball.vx=clamp(ball.vx,-720,720);
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.spin+=ball.vx*dt/28;
  releaseTrappedBall(dt);contact(player);contact(rival);
  if(ball.y>floor-radius){ball.y=floor-radius;if(ball.vy>95){ball.vy*=-.69;emit("tone",84,.09,.05,44);}else ball.vy=0;ball.vx*=Math.pow(.45,dt);}
  if(ball.y<103){ball.y=103;ball.vy=Math.abs(ball.vy)*.73;}
  for(const edge of [left,right]){
   const dx=ball.x-edge,dy=ball.y-bar,dist=Math.hypot(dx,dy);
   if(dist>0&&dist<radius+7){const nx=dx/dist,ny=dy/dist;ball.x=edge+nx*22;ball.y=bar+ny*22;
    const dot=ball.vx*nx+ball.vy*ny;if(dot<0){ball.vx-=1.86*dot*nx;ball.vy-=1.86*dot*ny;emit("tone",560,.18,.13,210);emit("action","bar");}
   }
  }
  if(ball.y>bar+radius){if(ball.x<left-radius)checkGoal(1);else if(ball.x>right+radius)checkGoal(0);}
  else if(ball.x<left||ball.x>right){ball.x=clamp(ball.x,left,right);ball.vx*=-.77;}
 }
 kickoff(1);
 return Object.assign(match,{step,resolveQuiz});
}

export function replayMatch(seed,level,inputs,answers){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isInteger(level)||level<1||level>5)return null;
 if(!Array.isArray(inputs)||inputs.length>MAX_STEPS||!Array.isArray(answers)||answers.length!==quizTimes.length)return null;
 let last=-1;
 for(const item of inputs){
  if(!Array.isArray(item)||item.length!==2)return null;
  const [step,mask]=item;
  if(!Number.isInteger(step)||step<=last||step>=MAX_STEPS||!Number.isInteger(mask)||mask<0||mask>31)return null;
  last=step;
 }
 const match=createMatch(seed,level);
 let cursor=0,quiz=0,mask=0;
 while(!match.ended&&match.steps<MAX_STEPS){
  if(match.quiz){
   const choice=answers[quiz++];
   if(!Array.isArray(choice)||choice.length!==2||!match.resolveQuiz(...choice))return null;
  }
  if(inputs[cursor]?.[0]===match.steps)mask=inputs[cursor++][1];
  match.step(mask);
 }
 return match.ended&&cursor===inputs.length&&quiz===answers.length?match.scores:null;
}
