import catalog from './dialogues.json' with {type:'json'};
import videoCatalog from './video-dialogues.json' with {type:'json'};
const uuid=(v:unknown)=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const norm=(s:string)=>String(s||'').toLowerCase().replaceAll('’',"'").replace(/[^a-z0-9']+/g,' ').trim();

export interface DialogueEvalContext{
 level:string;
 sceneTitle:string;
 question:string;
 hintTr:string;
 example:string;
 answer:string;
 minWords:number;
 keywordMatched:boolean;
}
export interface DialogueEvalResult{
 accepted:boolean;
 reply:string;
 tip?:string;
}
export type DialogueEvaluator=(ctx:DialogueEvalContext)=>Promise<DialogueEvalResult|null>;

export async function dialogueAction(db:any,actor:string,b:any,aiEvaluate?:DialogueEvaluator){
 const action=String(b.action).replace(/^dialogue_/,'');let arg:any={};
 if(!['status','start','answer','finish'].includes(action))return {ok:false,code:'invalid'};
 if(action!=='status'){
  if(!uuid(b.runId))return {ok:false,code:'invalid'};arg.runId=b.runId;
 }
 if(action==='start'){
  const scenes=b.curriculum==='video-v1'?videoCatalog:catalog;
  const i=scenes.findIndex(d=>d.id===b.dialogueId);if(i<0)return {ok:false,code:'invalid'};
  const script=scenes[i];arg={...arg,script,first:i===0,after:[scenes[i-1]?.id,script.legacyAfter,...scenes.slice(i+1).map(s=>s.id)].filter(Boolean)};
 }
 let aiOutcome:DialogueEvalResult|null=null;
 if(action==='answer'){
  if(!uuid(b.requestId)||!Number.isInteger(b.step)||b.step<0||typeof b.text!=='string'||!b.text.trim()||b.text.length>400)return {ok:false,code:'invalid'};
  arg={...arg,requestId:b.requestId,step:b.step,text:b.text.trim()};
  if(typeof aiEvaluate==='function'&&typeof db?.from==='function'){
   try{
    const runRes=await db.from('dm_papi_dialogue_runs').select('dialogue_id,step,script').eq('id',b.runId).eq('student_id',actor).maybeSingle();
    const run=runRes?.data;
    const turn=run?.script?.satirlar?.[b.step];
    if(run&&run.step===b.step&&turn){
     const normalized=norm(arg.text);
     const keywordMatched=Array.isArray(turn.k)&&turn.k.some((kw:string)=>{const k=norm(kw);return !!k&&(' '+normalized+' ').includes(' '+k+' ');});
     aiOutcome=await aiEvaluate({
      level:String(run.script?.sv||'A1'),
      sceneTitle:String(run.script?.ad||''),
      question:String(turn.p||''),
      hintTr:String(turn.tr||''),
      example:String(turn.ornek||''),
      answer:arg.text,
      minWords:Number(turn.min)||1,
      keywordMatched
     });
     if(aiOutcome?.accepted)arg.aiAccepted=true;
    }
   }catch{}
  }
 }
 const {data,error}=await db.rpc('dm_papi_dialogue',{actor,action,arg});if(error)throw Error('storage');
 if(action==='start'&&data?.ok)return {...data,dialogue:arg.script};
 if(action==='answer'&&data?.ok&&aiOutcome){
  const out:any={...data};
  if(aiOutcome.reply)out.aiReply=aiOutcome.reply;
  if(aiOutcome.tip)out.aiTip=aiOutcome.tip;
  return out;
 }
 return data;
}
