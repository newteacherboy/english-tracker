import clips from './pronunciation.json'

// Decode the DijiMedu voice set once per iframe, outside the simulation.
export function runnerMix(){
 let ctx,bus,track,loop,voice,loading,active=false,question=null,offset=0,started=0
 const words=new Map()
 function start(){
  if(!active||!track||loop)return
  loop=ctx.createBufferSource()
  loop.buffer=track;loop.loop=true;loop.connect(bus)
  started=ctx.currentTime
  loop.start(0,offset%track.duration)
 }
 function prepare(context){
  if(!context||ctx)return
  ctx=context
  bus=ctx.createGain();bus.gain.value=.22;bus.connect(ctx.destination)
  for(const [word,encoded] of Object.entries(clips)){
   const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
   ctx.decodeAudioData(bytes.buffer).then(buffer=>words.set(word,buffer)).catch(()=>{})
  }
  if(location.protocol!=='about:')load()
 }
 const pending=new Set()
 async function preload(word,url){
  if(!ctx||words.has(word)||pending.has(word))return
  pending.add(word)
  try{
   const response=await fetch(url,{cache:'force-cache'})
   if(!response.ok)return
   const decoded=await ctx.decodeAudioData(await response.arrayBuffer())
   if(words.size>=36)words.delete(words.keys().next().value)
   words.set(word,decoded)
  }catch{}finally{pending.delete(word)}
 }
 function load(){
  if(!ctx||loading||track)return
  loading=fetch('chase.mp3?v=1').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
   .then(b=>ctx.decodeAudioData(b)).then(b=>{track=b;start()}).catch(()=>{}).finally(()=>loading=null)
 }
 function update(enabled,gate){
  if(!ctx)return
  if(enabled!==active){
   active=enabled
   if(active){ctx.resume().catch(()=>{});start()}
   else if(loop){offset+=ctx.currentTime-started;loop.stop();loop.disconnect();loop=null}
  }
  const next=active?gate:null
  if(next===question)return
  question=next
  if(voice){voice.stop();voice.disconnect();voice=null}
  bus.gain.setTargetAtTime(next ? .038 : .22,ctx.currentTime,next ? .02 : .14)
  if(!next)return
  const clip=words.get(next.word[0])
  if(!clip)return
  voice=ctx.createBufferSource();voice.buffer=clip;voice.connect(ctx.destination);voice.start(ctx.currentTime+.045)
 }
 function stop(){update(false,null);offset=0}
 return {prepare,update,stop,load,preload}
}
