(() => {
  let frame, actor, inFlight=false, play=0;
  const current=()=>localStorage.getItem('ing_token');
  const close=()=>{frame?.remove();frame=null;actor=null};
  window.dmLegendsOpen=(n=0)=>{
    if(frame)return;
    actor=current(); play=n;
    frame=document.createElement('iframe');
    frame.title='Efsaneler Yolculuğu';
    frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#100a2e;z-index:2147483647';
    frame.src='legends.html?app';
    document.body.append(frame);
  };
  document.addEventListener('dm:login',close);
  window.addEventListener('message',async e=>{
    if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return;
    if(actor!==current()||e.data?.legends==='close')return close();
    if(inFlight||!['claim','ready','equip'].includes(e.data?.legends))return;
    inFlight=true;
    try{
      const action=e.data.legends;
      let choice;
      if(action!=='claim'){
        const result=await window.supabaseClient.rpc('dm_legend_select',{p_token:actor,p_level:action==='equip'?e.data.n:null});
        if(result.error)throw result.error;
        if(!frame||frame.contentWindow!==e.source||actor!==current())return;
        choice=result.data;
        if(action==='equip'){
          window.dmLegendChosen?.(choice);
          e.source.postMessage({equipped:choice},e.origin);return;
        }
      }
      const {data,error}=await window.supabaseClient.rpc('dm_legend_journey',{p_token:actor,p_levels:e.data.legends==='claim'?e.data.a:[]});
      if(error||!data)throw error;
      if(!frame||e.source!==frame.contentWindow||actor!==current())return;
      if(data.wallet&&typeof yo!=='undefined'&&yo&&Number(yo.guncelleme||0)<=Number(data.wallet.guncelleme)){
        Object.assign(yo,data.wallet);
        document.dispatchEvent(new Event('dm:state'));
      }
      e.source.postMessage({...data,play,choice},e.origin);play=0;
    }catch{e.source.postMessage({error:true},e.origin)}
    finally{inFlight=false}
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&frame)close()});
})();
window.dmLegendDecorate=function(l,xp){
 const el=document.querySelector('#profilAlan .user-header-bar');
 document.body.classList.toggle('dmLegendEntrance',l>=80);
 if(!el)return;
 el.classList.toggle('dmLegendName',l>=75);
 el.classList.toggle('dmLegendCard',l>=95);
 el.classList.toggle('dmLegendDiamond',l>=60);
 let link=el.querySelector('#dmLegendLink');
 if(!link){
   let target=el.querySelector('.user-details');
   if(!target)return;
   link=document.createElement('button');link.type='button';link.id='dmLegendLink';
   link.onclick=()=>window.dmLegendsOpen();target.append(link);
 }
 const pr=Math.max(0,Math.floor((xp-2738950)/250000));
 const text='✦ '+(l>=41?window.DijiProgressionCatalog.levels[l-1].name+' · ':'')+'Sv. '+l+(pr?' · Prestij '+pr:'')+' ›';
 if(link.textContent!==text)link.textContent=text;
};
