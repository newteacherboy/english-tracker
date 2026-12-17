let ctx,master,wind,rumble,buff,cut,enabled=true,last=0,count=0
export function volume(b){enabled=b;if(master)master.gain.setTargetAtTime(enabled?.64:0,ctx.currentTime,.04)}
export function unlock(){
 try{
 if(!ctx){
 ctx=new (window.AudioContext||window.webkitAudioContext)()
 master=ctx.createGain();master.connect(ctx.destination);volume(enabled)
 buff=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 let out=buff.getChannelData(0)
 for(let i=0;i<out.length;i++)out[i]=Math.random()*2-1
 const noise=(freq)=>{
 let n=ctx.createBufferSource();n.buffer=buff;n.loop=true
 let f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=freq
 let v=ctx.createGain();v.gain.value=0;n.connect(f);f.connect(v);v.connect(master);n.start();return [v,f]
 }
 ;[wind,cut]=noise(1100);[rumble]=noise(138)
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
function note(hz,d=.13,v=.16,delay=0,style='sine',to=0){
 if(!ctx||!enabled)return
 let a=style==='noise'?ctx.createBufferSource():ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
 if(style==='noise')a.buffer=buff
 else{a.type=style;a.frequency.value=hz;if(to)a.frequency.exponentialRampToValueAtTime(to,t+d)}
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 a.connect(g);g.connect(master);a.start(t);a.stop(t+d+.01)
}
let lastCoin=0,streak=0
export function sound(name){
 if(!ctx||!enabled)return
 let chord=(x,k=.089,v=.22)=>x.forEach((n,i)=>note(n,.41,v,k*i))
 switch(name){
 case 'bear':note(126,.65,.21,0,'sawtooth',48);note(83,.94,.18,.17,'triangle',58);break
 case 'fox':chord([660,880,740],.073);break
 case 'pickup':chord([880,1175,1397],.071,.139);break
 case 'trap':note(480,.44,.143,0,'triangle',107);note(300,.38,.11,.06,'sine',80);break
 case 'push':note(518,.29,.166,0,'triangle',93);note(1,.19,.079,.125,'noise');note(988,.32,.152,.27);break
 case 'coin':if(ctx.currentTime-lastCoin>.8)streak=0;lastCoin=ctx.currentTime;let hz=[784,988,1175,1318,1568][streak++%5];note(hz,.203,.139);note(hz*2,.131,.048,.042);break
 case 'jump':note(263,.32,.11,0,'sine',823);note(1,.26,.042,0,'noise');break
 case 'land':note(130,.16,.21,0,'sine',48);note(1,.18,.054,0,'noise');break
 case 'hit':note(174,.48,.28,0,'triangle',43);note(1,.34,.09,0,'noise');note(110,.29,.23,.074,'triangle',48);break
 case 'win':chord([523,659,784,1047,784,1047,1319,1568],.136);break
 case 'fail':chord([392,311,262,196],.18);break
 case 'quiz':chord([587,740,880,1175]);break
 case 'right':chord([784,988,1319,1568]);break
 case 'miss':chord([392,330],.18,.145);break
 case 'check':case 'protect':chord([622,932,1245]);break
 case 'tick':note(698,.21);break
 case 'go':chord([784,1568]);break
 default:note(438,.105,.12,0,'sine',693)
 }
}
export function ambience(s,active){
 if(!wind)return
 let t=ctx.currentTime
 wind.gain.setTargetAtTime(active?.038+.024*Math.abs(s.turn)+s.speed*.001:0,t,.092)
 cut.frequency.setTargetAtTime(active?450+s.speed*53+(s.air?0:1100*Math.abs(s.turn)):350,t,.1)
 rumble.gain.setTargetAtTime(active&&s.l.boss?.31+(1-s.gap)*.7:0,t,.25)
 if(!enabled||!active||t<last)return
 if(s.l.bear){note(90,.13,.133+(1-s.bearGap)*.1,0,'sine',44);note(1,.087,.016,.059,'noise')}
 let seq=[0,4,7,11,7,4,2,7,0,4,9,7,4,7,2,4],n=count++%32,bass=[196,164.81,130.81,146.83][Math.floor(n/8)],speed=s.l.boss?.165:.226
 last=t+speed
 if(n%2===0)note(bass*.5,.36,.113,0,'triangle')
 if(n%4!==3)note(2*bass*2**(seq[n%16]/12),.318,.052,0,'sine')
 if(n%4===0)note(96,.14,.159,0,'sine',46)
 if(n%2===1)note(1,.081,.016,0,'noise')
}
