(() => {
 'use strict';
 const title=type=>window.DMTeacherActivityGenerator.types[type].label;
 const shuffled=items=>{
  const copy=items.slice();
  for(let i=copy.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
 };
 const identity=values=>values.map(value=>String(value)).join(' ');
 const bingoLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 function play(root,activity,{onClose=()=>{},onFinish=()=>{}}={}) {
  const type=activity.type,questions=activity.questions;
  if(!questions?.length||!Object.hasOwn(window.DMTeacherActivityGenerator.types,type))throw Error('Etkinlik açılamadı.');
  const document=root.ownerDocument;
  let index=0,correct=0,state,media=null;
  const make=(tag,className,label)=>{
   const el=document.createElement(tag);
   if(className)el.className=className;
   if(label!=null)el.textContent=label;
   return el;
  };
  const button=(label,className,action)=>{
   const el=make('button',className,label);
   el.type='button';
   el.onclick=action;
   return el;
  };
  function stopAudio(){
   if(media){media.pause();media=null;}
  }
  function mediaError(){
   state.error='Medya bu turda açılamadı. Yeniden dene.';
   render();
  }
  function sound(src){
   stopAudio();
   const request=new Audio(src);
   media=request;
   request.play().then(()=>{if(media===request){state.heard=true;render();}},()=>{if(media===request)mediaError();});
  }
  function start(){
   const q=questions[index];
   const tokens=q.letters||q.parts||[];
   const order=shuffled(tokens.map((value,id)=>({id,value})));
   if(order.length>1&&identity(order.map(x=>x.value))===identity(tokens)){
    const change=order.findIndex(item=>item.value!==order[0].value);
    if(change>0)[order[0],order[change]]=[order[change],order[0]];
   }
   state={options:shuffled(q.options||q.choices||[]),tokens:order,sequence:[],selected:null,checked:false,right:false,error:'',
    cards:shuffled(q.cards||[]),shown:[],matched:new Set(),assignments:new Map(),heard:false,called:[],marked:new Set(),round:0};
   if(type==='pairs')state.cards=shuffled(q.cards.flatMap(card=>[{...card,face:'text'},{...card,face:'image'}]));
   if(type==='bingo')state.calls=shuffled(q.cards);
   if(type==='scene')state.labels=shuffled(q.hotspots.map(spot=>spot.answer));
   render();
  }
  const panel=make('section','dm-activity-picture dm-activity-player');
  root.replaceChildren(panel);
  function image(src){
   const el=make('img','');
   el.alt='';
   el.addEventListener('error',()=>{
    if(!el.isConnected||state.error)return;
    mediaError();
   },{once:true});
   el.src=src;
   return el;
  }
  function chooseTiles(body,items,textOnly=false){
   const options=make('div','dm-activity-picture-options');
   const q=questions[index];
   for(const [i,item] of items.entries()){
    const id=textOnly?item:item.id;
    const printable=textOnly||q.showText;
    const tile=button(textOnly?item:printable?item.en:null,'dm-activity-picture-tile',()=>{state.selected=id;render();});
    tile.disabled=state.checked;
    tile.setAttribute('aria-pressed',String(state.selected===id));
    if(!printable){tile.setAttribute('aria-label',(i+1)+'. görsel');tile.append(image(item.src));}
    if(state.checked&&id===(q.answerId||q.answer))tile.dataset.result='correct';
    else if(state.checked&&state.selected===id)tile.dataset.result='wrong';
    options.append(tile);
   }
   body.append(options);
  }
  function sequence(body,q){
   const stage=make('div','dm-activity-sequence');
   if(type==='letters')stage.append(image(q.word.src));
   else stage.append(make('p','dm-activity-hint',q.hint));
   const rows=make('div','dm-activity-sequence-rows');
   const slots=make('div','dm-activity-chips');
   for(let i=0;i<state.tokens.length;i++){
    const selected=state.sequence[i];
    const slot=button(selected?.value||' ','dm-activity-slot',()=>{
     if(selected){state.sequence.splice(i,1);render();}
    });
    slot.disabled=state.checked;
    slots.append(slot);
   }
   const choices=make('div','dm-activity-chips');
   for(const token of state.tokens){
    const tile=button(token.value,'',()=>{state.sequence.push(token);render();});
    tile.disabled=state.checked||state.sequence.includes(token);
    choices.append(tile);
   }
   rows.append(slots,choices);
   stage.append(rows);
   body.append(stage);
  }
  function memory(body,q){
   const grid=make('div','dm-activity-memory');
   for(const [i,card] of state.cards.entries()){
    const open=state.shown.includes(i)||state.matched.has(card.id);
    const tile=button(open&&card.face==='text'?card.en:open?'':'★','',()=>{
     if(state.shown.length===2)state.shown=[];
     state.shown.push(i);
     const revealed=state.shown.map(n=>state.cards[n]);
     if(revealed.length===2){
      const same=revealed[0].id===revealed[1].id;
      if(same)state.matched.add(card.id);
      window.genelSesEfektiCal?.(same?'dogru':'yanlis');
      if(same)state.shown=[];
     }
     if(state.matched.size===q.cards.length){complete(true);return;}
     render();
    });
    tile.disabled=state.checked||state.matched.has(card.id)||open&&state.shown.length<2;
    tile.dataset.open=String(open);
    tile.setAttribute('aria-label',open&&card.face==='text'?card.en:(i+1)+'. kart');
    if(open&&card.face==='image')tile.append(image(card.src));
    grid.append(tile);
   }
   body.append(grid);
  }
  function grouping(body,q){
   const cards=make('div','dm-activity-card-bank');
   for(const card of state.cards){
    const tile=button(q.showText?card.en:null,'',()=>{state.selected=card.id;render();});
    tile.disabled=state.checked;
    tile.setAttribute('aria-label',card.en);
    tile.setAttribute('aria-pressed',String(state.selected===card.id));
    if(!q.showText)tile.append(image(card.src));
    if(state.assignments.has(card.id))tile.append(make('small','',state.assignments.get(card.id)));
    cards.append(tile);
   }
   const groups=make('div','dm-activity-baskets');
   for(const label of q.groups){
    const basket=button(label,'',()=>{
     if(state.selected){state.assignments.set(state.selected,label);state.selected=null;render();}
    });
    basket.disabled=state.checked||!state.selected;
    groups.append(basket);
   }
   const pair=make('div','dm-activity-grouping');
   pair.append(cards,groups);
   body.append(pair);
  }
  function scene(body,q){
   const frame=make('div','dm-activity-scene');
   const art=make('div','dm-activity-scene-art');
   art.append(image(q.src));
   q.hotspots.forEach((spot,i)=>{
    const target=button(state.assignments.get(i)||'＋','',()=>{
     if(!state.selected)return;
     for(const [id,label] of state.assignments)if(label===state.selected)state.assignments.delete(id);
     state.assignments.set(i,state.selected);state.selected=null;render();
    });
    target.style.left=spot.x+'%';
    target.style.top=spot.y+'%';
    target.disabled=state.checked;
    target.setAttribute('aria-label',(i+1)+'. etiket noktası');
    art.append(target);
   });
   const labels=make('div','dm-activity-baskets');
   for(const label of state.labels){
    const el=button(label,'',()=>{state.selected=label;render();});
    el.disabled=state.checked;
    el.setAttribute('aria-pressed',String(state.selected===label));
    labels.append(el);
   }
   frame.append(art,labels);
   body.append(frame);
  }
  function bingo(body){
   const board=make('div','dm-activity-bingo');
   const caller=make('div','dm-activity-bingo-call',state.called.at(-1)?.en||'İlk kelimeyi aç');
   caller.append(button('Kelime Aç','',()=>{
    if(state.round<state.calls.length){state.called.push(state.calls[state.round++]);render();}
   }));
   caller.lastChild.disabled=state.checked||state.round>=state.calls.length;
   const cards=make('div','dm-activity-bingo-grid');
   for(const card of state.cards){
    const tile=button(null,'',()=>{
     if(state.marked.has(card.id))state.marked.delete(card.id);
     else state.marked.add(card.id);
     render();
    });
    tile.disabled=state.checked;
    tile.setAttribute('aria-pressed',String(state.marked.has(card.id)));
    tile.setAttribute('aria-label',card.en);
    tile.append(image(card.src));
    cards.append(tile);
   }
   board.append(caller,cards);
   body.append(board);
  }
  function complete(right){
   if(state.checked)return;
   state.checked=true;
   state.right=right;
   if(right)correct++;
   window.genelSesEfektiCal?.(right?'dogru':'yanlis');
   render();
  }
  function submit(q){
   if(type==='letters')return complete(state.sequence.map(t=>t.value).join('')===q.answer);
   if(type==='sentence')return complete(identity(state.sequence.map(t=>t.value))===identity(q.parts));
   if(type==='groups')return complete(q.cards.every(card=>state.assignments.get(card.id)===card.group));
   if(type==='scene')return complete(q.hotspots.every((spot,i)=>state.assignments.get(i)===spot.answer));
   if(type==='bingo'){
    const called=new Set(state.called.map(card=>card.id));
    return complete(bingoLines.some(line=>line.every(i=>called.has(state.cards[i].id)&&state.marked.has(state.cards[i].id))));
   }
   return complete(state.selected===(q.answerId||q.answer));
  }
  function answer(q){
   if(type==='groups')return q.cards.map(card=>card.en+' → '+card.group).join(' · ');
   if(type==='scene')return q.hotspots.map((spot,i)=>(i+1)+'. '+spot.answer).join(' · ');
   if(type==='bingo')return 'Yalnızca açılan kelimelerden bir çizgi tamamlanmalı.';
   if(type==='pairs')return '';
   return q.answer||q.options?.find(option=>option.id===q.answerId)?.en||'';
  }
  function ready(q){
   if(type==='pairs')return false;
   if(type==='letters'||type==='sentence')return state.sequence.length===state.tokens.length;
   if(type==='groups')return state.assignments.size===q.cards.length;
   if(type==='scene')return state.assignments.size===q.hotspots.length;
   if(type==='bingo')return state.marked.size>=3;
   return !!state.selected&&(type!=='listen'||state.heard);
  }
  function render(){
   const q=questions[index];
   const header=make('header','dm-activity-picture-header');
   const mascot=make('img','dm-activity-picture-papi');
   mascot.alt='';mascot.src='teacher-dashboard-assets/papi-home-a.webp';
   header.append(make('b','dm-activity-picture-brand','Diji Medu'),make('h1','',title(type)),
    make('span','',(index+1)+'/'+questions.length),mascot);
   const prompt=make('div','dm-activity-picture-prompt');
   if(type==='listen')prompt.append(button(state.heard?'🔊 Tekrar':'🔊 Dinle','',()=>sound(q.audio)));
   if(type==='picture')prompt.append(button('🔊','',()=>window.dmListen?.(q.prompt)));
   if(q.prompt&&type!=='listen')prompt.append(make('strong','',q.prompt));
   if(['blank','quiz'].includes(type)&&q.hint)prompt.append(make('small','',q.hint));
   if(type==='groups'&&q.rule)prompt.append(make('small','',q.rule+' grupla.'));
   if(type==='odd'&&q.rule)prompt.append(make('small','',q.category+' grubuna uymayanı bul.'));
   prompt.hidden=!prompt.children.length;
   const body=make('div','dm-activity-content');
   if(['picture','listen','odd'].includes(type))chooseTiles(body,state.options);
   if(type==='blank'||type==='quiz')chooseTiles(body,state.options,true);
   if(type==='letters'||type==='sentence')sequence(body,q);
   if(type==='pairs')memory(body,q);
   if(type==='groups')grouping(body,q);
   if(type==='scene')scene(body,q);
   if(type==='bingo')bingo(body);
   const status=make('p','dm-activity-picture-status',state.error||(state.checked?(state.right?'Doğru!':'Doğru cevap: '+answer(q)):(activity.unsaved?'Bu tur kalıcı olarak kaydedilemedi.':'')));
   status.setAttribute('role','status');
   const footer=make('footer','dm-activity-picture-footer');
   const action=button(state.error?'Yeniden Dene':state.checked?(index===questions.length-1?'Bitir':'Sonraki ›'):type==='bingo'?'Bingo!':['picture','listen'].includes(type)?'Seç ›':'Kontrol Et','dm-activity-picture-action',()=>{
    if(state.error){
     if(state.checked&&state.right)correct--;
     stopAudio();start();return;
    }
    if(!state.checked){submit(q);return;}
    stopAudio();
    if(index===questions.length-1){onFinish({correct,total:questions.length});return;}
    index++;start();
   });
   action.disabled=!state.error&&!state.checked&&!ready(q);
   action.hidden=type==='pairs'&&!state.checked&&!state.error;
   footer.append(button('← Geri','',()=>{stopAudio();onClose();}),status,action);
   panel.replaceChildren(header,prompt,body,footer);
  }
  start();
 }
 window.DMTeacherActivityPlayer={play};
})();
