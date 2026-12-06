const endpoint='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/premium-games';
export function rewardClient(ui){
 const owner=window.frameElement?.dataset.profile;
 const storageKey='dm-kafa-pending-'+owner;
 const token=()=>localStorage.getItem('ing_token')||'';
 let run=null,pending=null,busy=false;
 try{pending=owner?JSON.parse(localStorage.getItem(storageKey)||'null'):null;}catch{}

 function updateBusy(value){
  busy=value;ui.busy(value);
 }
 function save(value){
  pending=value;
  try{
   if(value)localStorage.setItem(storageKey,JSON.stringify(value));
   else localStorage.removeItem(storageKey);
  }catch{}
 }
 async function call(op,data,session){
  const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({game:'papi-kafa-kupasi',op,...data,t:session}),signal:AbortSignal.timeout(12000)});
  const body=await res.json();
  if(!res.ok||body.ok!==true)throw Object.assign(new Error(body.mesaj||'Bağlantı kurulamadı.'),{status:res.status});
  return body;
 }
 async function retry(){
  if(!pending||busy)return;
  updateBusy(true);ui.retry(false);ui.status('Galibiyet ödülü kaydediliyor…');
  const session=token();
  try{
   const result=await call('finish',pending,session);
   if(!session||session!==token())return;
   save(null);
   if(result.yo)ui.apply(result,owner);
   ui.status('Kazandın! +'+result.xp+' XP · +'+result.gold+' altın');
  }catch(error){
   if([400,404,409,410].includes(error.status)){
    save(null);ui.status(error.message);
   }else{
    ui.retry(true);ui.status('Ödül bekliyor. Bağlantı geldiğinde tekrar dene.');
   }
  }finally{updateBusy(false);}
 }
 return {
  async start(level){
   if(!owner)return crypto.getRandomValues(new Uint32Array(1))[0];
   if(busy)return null;
   if(pending){await retry();if(pending)return null;}
   updateBusy(true);ui.status('Maç hazırlanıyor…');
   const runId=crypto.randomUUID(),session=token();
   try{
    const ticket=await call('start',{runId,level},session);
    if(session!==token())return null;
    run={runId,inputs:[],answers:[]};
    ui.status('');
    return ticket.seed;
   }catch(error){
    ui.status(error.message||'Maç başlatılamadı. Tekrar dene.');
    return null;
   }finally{updateBusy(false);}
  },
  recordInput(step,mask){
   if(run&&(run.inputs.at(-1)?.[1]??0)!==mask)run.inputs.push([step,mask]);
  },
  recordAnswer(pick,joker){
   if(run)run.answers.push([pick,joker]);
  },
  async finish(){
   if(!run)return;
   save(run);run=null;
   await retry();
  },
  retry
 };
}
