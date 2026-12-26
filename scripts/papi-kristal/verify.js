import {waveCount,formation,strength,interval,tips} from './waves.js'
import {CatmullRomCurve3} from 'three/src/extras/curves/CatmullRomCurve3.js';import {Vector3} from 'three/src/math/Vector3.js';const T={CatmullRomCurve3,Vector3}
const V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),sin=Math.sin,cos=Math.cos,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=(x,z)=>({x,z})
const types=['Okçu','Ateş','Buz','Şimşek','Mancınık','Büyücü'],descs=['Seri atış','Alan hasarı','Yavaşlatır','Zincir saldırısı','Uzak alan hasarı','Geri iter'],cost=[60,95,70,120,135,105],colors=[0x71c341,0xfd5327,0x62edff,0xffcc1c,0xa98461,0xb65eff],range=[3.95,3.55,3.6,4,5.6,3.9],dmg=[9,21,8,17,37,15],delay=[.44,1.22,.75,1,1.95,.99]
const words='castle:kale,shield:kalkan,fire:ateş,ice:buz,forest:orman,bridge:köprü,river:nehir,arrow:ok,stone:taş,wolf:kurt,dragon:ejderha,bat:yarasa,gold:altın,sky:gökyüzü,snow:kar,tree:ağaç,light:ışık,bird:kuş,flower:çiçek,water:su,desert:çöl,forest path:orman yolu,enemy:düşman,friend:arkadaş,king:kral,queen:kraliçe,tower:kule,treasure:hazine,lightning:yıldırım,storm:fırtına,danger:tehlike,protect:korumak,attack:saldırmak,freeze:dondurmak,choose:seçmek,escape:kaçmak,climb:tırmanmak,fly:uçmak,win:kazanmak,build:inşa etmek,hidden:gizli,powerful:güçlü,heavy:ağır,quick:hızlı,weak:zayıf,brave:cesur,ancient:antik,bright:parlak,magical:büyülü,deep:derin'.split(',').map(s=>s.split(':'))

export function verifyRun(n,seed,controls){
 if(!Number.isInteger(n)||n<1||n>50||!Number.isInteger(seed)||seed<1||!Array.isArray(controls)||controls.length>1500)return null
 let count=0,ticks=0,chests=0,won=false,side=n%2?1:-1
 let root,land,hero,bird,castleGem,trees,river,stage,world,paths,pads,units,shots,items,particles,wave,waves,spawn,waiting,life,cash,charge,rate=1,boost,freeze,heroTime,storm,selected,pick,mode,progress=0,anim=0,time=0,unitId=0,dim,marker,topY,shield,quizN=0,chestGiven

 stage=n;world=Math.floor((n-1)/10);wave=0;waves=waveCount;life=10;cash=180+world*20;charge=boost=freeze=storm=heroTime=0;units=[];shots=[];items=[];particles=[];rate=1;selected=pick=null;mode='prep';quizN=0
 const bend=.76*sin(stage*2.17),drift=.65*cos(stage*1.56)
 const f=(x,z)=>V(side*(x+(z<-5?bend:z<2?drift:0)),0,z+(Math.abs(z+.34)<.1?bend*.5:0)),h=(n%5-2)*.38
 const pts=[f(-4.65,-11),f(-4.65,-7.1),f(-3.45,-5.9+h),f(3.5,-5.9+h),f(4.68,-4.8+h),f(4.68,-1.45),f(3.4,-.34),f(-3.5,-.34),f(-4.7,1),f(-4.7,3.66-h),f(-3.55,4.98-h),f(-.7,4.98-h),f(.5,6.1),f(.5,8.36)]
 paths=[new T.CatmullRomCurve3(pts,false,'catmullrom',.29)]
 if(world>=1)paths.push(new T.CatmullRomCurve3([f(11,-3.1),f(6.3,-3.1),f(4.68,-2.58),...pts.slice(5)],false,'catmullrom',.29))
 if(world>=3)paths.push(new T.CatmullRomCurve3([f(-11,2.7),f(-6,2.7),...pts.slice(9)],false,'catmullrom',.29))
 pads=[[-4.45,-3.12+h*.4],[-.8,-3.1+h*.5],[2.3,-3.05+h*.4],[-2.24,2.26-h*.4],[1.17,2.38-h*.4],[4.78,2.44],[-2.87,7.79],[4.47,6.98]].map(([u,z])=>({x:side*u,z,kind:null}))
 hero={position:pos(side*3.42,5.65)}
 const noop=()=>{},fx=noop,toast=noop,ui=noop,update=noop,burst=noop,zap=noop,retire=noop
 function enemy(kind,lane){
 let path=paths[lane],fly=kind===3||kind===5
  let hp=strength(stage,wave,kind,lane)
 const u={id:unitId++,path,len:path.getLength(),s:0,kind,hp,max:hp,speed:[1.65,2.78,1.13,2.02,1.42,1.05][kind]*(1+.002*stage),slow:0,fly,heal:2,...pos(path.points[0].x,path.points[0].z)}
 units.push(u)
}

 function chest(){chests=Math.min(3,chests+1)}
 function result(win){mode='over';won=win}
 function hit(u,d){
 if(u.hp<=0)return
 u.hp-=d*(u.slow>0?1.45:1)
 if(u.hp<=0){
 cash+=u.kind===5?45:5;burst(u,0xffdd47,5);retire(u.g);fx(390,.07,180,.012);update()
 }else{}
}
function fire(a,u,i,lv){
 let power=(dmg[i]||12)*(1+(lv-1)*.82),c=colors[i]||0xffda47
 if(i===3){
 let v=u;zap(a,u,0x89ffff);hit(v,power)
 let done=[v];for(let j=0;j<2;j++){let b=units.find(x=>!done.includes(x)&&x.hp>0&&dist(v,x)<2.8);if(!b)break;done.push(b);zap(v,b,0x89ffff);hit(b,power*.65);v=b}return
 }
 let o=null
 shots.push({o,a,u,i,t:0,power,c,duration:dist(a,u)/(i===4?8:17)})
 fx(i===4?130:285,.06,80,.008)
}
function tick(dt){
 if(mode!=='run')return
 time+=dt;spawn-=dt;boost-=dt;freeze-=dt;storm-=dt;heroTime-=dt
 if(waiting&&spawn<=0){const pack=formation(stage,wave),index=pack.length-waiting,kind=Number(pack[index])
 enemy(kind,kind===5?0:(index+stage+wave)%paths.length);waiting--;spawn=interval(stage,wave)
 if(!chestGiven&&index===2){chestGiven=true;chest()}}
 for(let u of units){
 if(u.hp<=0)continue
 u.s+=dt*u.speed*(freeze>0?0:u.slow>0?(u.kind===5?.78:.39):1);u.slow-=dt
 if(u.s>=u.len){life=Math.max(0,life-(u.kind===5?10:u.kind===2?2:1));u.hp=0;retire(u.g);fx(155,.34,45);update();if(!life)return result(false);continue}
 let p=u.path.getPointAt(u.s/u.len),dir=u.path.getTangentAt(u.s/u.len)
 u.x=p.x;u.z=p.z;
 if(u.kind===4&&freeze<=0&&(u.heal-=dt)<=0){u.heal=2.5;for(let v of units)if(v.hp>0&&dist(v,u)<2.7){v.hp=Math.min(v.max,v.hp+v.max*.1);burst(v,0x66ffad,2)}}
 }
 units=units.filter(v=>v.hp>0).sort((a,b)=>(a.len-a.s)-(b.len-b.s))
 for(let a of pads){
 let i=a.kind;if(i==null)continue
 a.cd-=dt*(boost>0?2:1);if(a.cd>0)continue
 let u=units.find(v=>v.hp>0&&(!v.fly||i!==4)&&dist(a,v)<range[i]+.33*(a.lv-1))
 if(u){fire(a,u,i,a.lv);a.cd=delay[i];}
 }
 let victim=units.find(u=>u.hp>0),dest=victim?{x:clamp(victim.x+1.42,-5.5,5.5),z:victim.z+1.13}:{x:3,z:5}
 let h=hero.position;h.x+=(dest.x-h.x)*Math.min(1,dt*1.55);h.z+=(dest.z-h.z)*Math.min(1,dt*1.55)
 if(victim&&heroTime<=0&&dist(h,victim)<4){fire({...pos(h.x,h.z)},victim,6,1);heroTime=.85}
 for(let j=shots.length-1;j>=0;j--){
 let s=shots[j],{a,o,u,i,power}=s;s.t+=dt/Math.max(.08,s.duration);let t=Math.min(1,s.t)
 if(t===1){shots.splice(j,1);if(i===2)u.slow=1.75;if(i===5)u.s=Math.max(0,u.s-(u.kind===5?.22:1.12))
 if(i===1||i===4){for(let v of units)if((i!==4||!v.fly)&&dist(u,v)<(i===4?2.35:1.65))hit(v,power);burst(u,s.c,5)}else hit(u,u.kind===2&&i===0?power*.3:i===5&&(u.kind===2||u.kind===5)?power*2.1:power)}
 }
 if(!waiting&&!units.length&&!shots.length){
 if(wave===waves)return result(true)
 mode='prep';cash+=35;toast('Dalga tamam! +35 savaş altını');fx(480,.26,870);ui()
 }
}

 while(ticks<18000){
  while(count<controls.length&&controls[count]?.[0]===ticks){
   const row=controls[count++]
   if(!Array.isArray(row)||row.length>4)return null
   let [,op,k,i]=row,a=Number.isInteger(k)&&k>=0&&k<8?pads[k]:null
   if(op==='wave'&&mode==='prep'&&pads.some(p=>p.kind!=null)){
    wave++;waiting=formation(stage,wave).length;spawn=0;chestGiven=false;mode='run'
   }else if(op==='build'&&a&&a.kind==null&&Number.isInteger(i)&&i>=0&&i<6&&cash>=cost[i]){
    cash-=cost[i];Object.assign(a,{kind:i,lv:1,paid:cost[i],cd:.1})
   }else if(op==='sell'&&a&&a.kind!=null){
    cash+=Math.floor(a.paid*.72);a.kind=null
   }else if(op==='up'&&a&&a.kind!=null&&a.lv<3){
    let price=Math.ceil(cost[a.kind]*a.lv*.72);if(cash<price)return null
    a.paid+=price;cash-=price;a.lv++
   }else if(op==='bolt'&&charge===100&&units.length){
    charge=0;storm=2;fx(1000,.8,40);for(let u of units){zap({x:u.x-1,z:u.z,y:12},u,0xfff499);hit(u,155+stage*4)}update()
   }else if(op==='quiz'&&chests>0){
    chests--
    const idx=(n*3+quizN++*7)%Math.min(50,20+world*8)
    if(k!==words[idx][+(quizN%2!==0)]){if(i!==-1)return null;continue}
    if(i===3&&life<10)life=Math.min(10,life+3)
    else if(i===wave%3&&life<10)return null
    else if(i===0){for(let u of units)hit(u,45+stage*2)}
    else if(i===1)freeze=6
    else if(i===2)boost=12
    else return null
    charge=Math.min(100,charge+50)
   }else return null
  }
  if(mode!=='run')return null
  ticks++;tick(1/30)
  if(mode==='over')return count===controls.length?{seed,ticks,life,won}:null
 }
 return null
}

