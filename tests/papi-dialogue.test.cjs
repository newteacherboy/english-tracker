const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const catalog=require('../supabase/functions/papi-chat/dialogues.json'),client=require('../ingilizce/papi-dialogues.js'),{dialogueAction}=require('../supabase/functions/papi-chat/dialogue.ts');
const norm=s=>s.toLowerCase().replaceAll('’',"'").replace(/[^a-z0-9']+/g,' ').trim();
test('36 unique scenes, nine per CEFR, full sample answers satisfy their published criteria',()=>{assert.deepEqual(client,catalog);assert.equal(new Set(catalog.map(x=>x.id)).size,36);for(const level of ['A1','A2','B1','B2'])assert.equal(catalog.filter(x=>x.sv===level).length,9);for(const d of catalog){assert(d.satirlar.length>=4);for(const q of d.satirlar){const n=norm(q.ornek);assert(n.split(/\s+/).length>=(q.min||1),d.id);assert(q.k.some(k=>(' '+n+' ').includes(' '+norm(k)+' ')),d.id+': '+q.ornek);assert(q.tr);}}});
test('start takes trusted curriculum and preserved old prerequisites, ignoring forged client scripts/rewards',async()=>{let seen;const db={rpc:async(name,args)=>{seen={name,...args};return {data:{ok:true}}}};const id='12345678-1234-4123-8123-123456789012';await dialogueAction(db,'server-actor',{action:'dialogue_start',runId:id,dialogueId:'kafe',script:{id:'forged'},xp:999999});assert.equal(seen.actor,'server-actor');assert.equal(seen.arg.script.id,'kafe');assert(seen.arg.after.includes('aile'));assert(!('xp' in seen.arg));assert.equal(seen.arg.first,false);});
test('invalid/out-of-range payloads do not reach the database',async()=>{let calls=0;const db={rpc:async()=>{calls++;return {data:{ok:true}}}};for(const b of [{action:'dialogue_start',runId:'bad'},{action:'dialogue_start',runId:'12345678-1234-4123-8123-123456789012',dialogueId:'unknown'},{action:'dialogue_answer',runId:'12345678-1234-4123-8123-123456789012',requestId:'bad',step:0,text:'hello'}])assert.equal((await dialogueAction(db,'actor',b)).code,'invalid');assert.equal(calls,0);});
test('alternative examples meet the same matching and length rules as standard answers',()=>{
 const normalize=text=>text.toLowerCase().replaceAll('’',"'").replace(/[^a-z0-9']+/g,' ').trim();
 for(const level of ['A1','A2','B1','B2']){
  const alternatives=catalog.filter(scene=>scene.sv===level).flatMap(scene=>scene.satirlar.flatMap(turn=>(turn.alternatives||[]).map(option=>({turn,option}))));
  assert(alternatives.length>=9,level);
  for(const {turn,option} of alternatives){
   const answer=normalize(option.text);
   assert(answer.split(' ').length>=(turn.min||1),option.text);
   assert(turn.k.some(key=>(' '+answer+' ').includes(' '+normalize(key)+' ')),option.text);
   assert(option.reply.length>0);
  }
 }
 const fish=catalog.find(scene=>scene.id==='hayvanlar').satirlar[2];
 assert(!fish.k.some(key=>(' '+normalize('Yes, a fish can fly.')+' ').includes(' '+normalize(key)+' ')));
});
test('starting a dialogue returns the same trusted curriculum used to score the run',async()=>{
 let scored;
 const db={rpc:async(_name,args)=>{scored=args.arg.script;return {data:{ok:true,step:0}};}};
 const result=await dialogueAction(db,'actor',{action:'dialogue_start',runId:'12345678-1234-4123-8123-123456789012',dialogueId:'a2_market'});
 assert.deepEqual(result.dialogue,scored);
 assert.match(result.dialogue.satirlar[1].p,/need anything else today/);
});
test('plan comparison advertises two trials and unlimited Premium Pro chat',()=>{const s=fs.readFileSync('ingilizce/dm-satis.js','utf8');assert(s.includes("['💬 Papi ile canlı sohbet', '2 ücretsiz oturum', '2 ücretsiz oturum', 'Sınırsız']"));});

test('the new video curriculum shares its five-turn scripts and recorded clips with clients',async()=>{
 const video=require('../supabase/functions/papi-chat/video-dialogues.json'),vm=require('node:vm'),ctx={window:{}};
 for(const path of ['catalog','audio-index'])vm.runInNewContext(fs.readFileSync('ingilizce/papi-video/'+path+'.js','utf8'),ctx);
 assert.equal(JSON.stringify(ctx.window.DMPapiVideoCatalog),JSON.stringify(video));
 assert.equal(new Set(video.map(scene=>scene.id)).size,32);
 const validBanks=new Set(['shared',...video.map(scene=>scene.id)]);
 for(const scene of video){
  assert.equal(scene.satirlar.length,5);
  assert(fs.existsSync('ingilizce/papi-video/'+scene.scene));
  for(const turn of scene.satirlar){
   assert.equal(turn.alternatives.length,6);
   for(const line of [turn.p,turn.ornek,...turn.alternatives.map(option=>option.text),...turn.alternatives.map(option=>option.reply)]){
    const [bank,start,length]=ctx.window.DMPapiVideoAudio[line];
    assert(start>=0&&length>0);
    assert(validBanks.has(bank));
   }
  }
 }
 let start;
 const db={rpc:async(_name,args)=>{start=args.arg;return {data:{ok:true,step:0}};}};
 const result=await dialogueAction(db,'actor',{action:'dialogue_start',curriculum:'video-v1',runId:'12345678-1234-4123-8123-123456789012',dialogueId:'tanisma',script:{satirlar:[]}});
 assert.deepEqual(result.dialogue,video[0]);
 assert.equal(start.first,true);
 assert.equal(result.dialogue.satirlar[0].k.includes('hi'),true);
});
