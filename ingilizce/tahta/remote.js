(() => {
  'use strict';
  const games = {word:'Kelime Yarışı', quiz:'Bilgi Yarışı', match:'Eşleştirme', quick:'Hızlı Cevap'};
  const api = 'https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/dm_board_remote';
  async function call(id, token, operation, revision=-1, payload={}) {
    const response = await fetch(api,{method:'POST',cache:'no-store',signal:AbortSignal.timeout(10000),
      headers:{'Content-Type':'application/json',apikey:'sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF'},
      body:JSON.stringify({pair_id:id,credential:token,operation,revision,payload})});
    if(!response.ok) throw Error('Bağlantı bekleniyor');
    return response.json();
  }
  function phone(root,id,token,end) {
    document.body.classList.add('remote');
    document.querySelector('.pp-brand small').textContent='Tahta Kumandası';
    const badge=document.querySelector('.pp-back');
    badge.removeAttribute('href');
    let state=null,selected='word',grade=7,unit=3,busy=false,closed=false,online=false,last='',timer;
    const image=name=>'<img alt="" src="art/'+name+'.webp">';
    const button=(action,label,style='')=>'<button type="button" class="'+style+'" data-act="'+action+'">'+label+'</button>';
    function render(){
      const t=state?.target||{}, playing=t.screen==='game'&&state.seen===state.seq&&!state.error;
      const pending=!online||!state?.recent||!state||state.seen!==state.seq||busy;
      badge.textContent=online&&state?.recent?'● Bağlı':'Bağlanıyor…';
      const units=state?.units||{};
      const grades=Object.keys(units).map(Number).filter(n=>Number.isInteger(n)&&n>0&&n<=12).sort((a,b)=>a-b);
      if(!grades.includes(grade)&&grades.length)grade=grades[0];
      const numbers=(Array.isArray(units[grade])?units[grade]:[]).filter(n=>Number.isInteger(n)&&n>0&&n<=50);
      if(!numbers.includes(unit))unit=numbers[0];
      const options=(list,value,suffix)=>list.map(n=>'<option '+(n===value?'selected':'')+' value="'+n+'">'+n+'. '+suffix+'</option>').join('');
      const label=pending?'Tahta yanıtı bekleniyor':state.error?'Tahtada açılamadı':'Tahtada açık';
      let html;
      if(playing){
        html='<img class="board-art" src="art/board.webp" alt=""><div class="check">✓ Tahtada açık</div><h1>'+games[t.game]+'</h1><p class="sub">'+t.grade+'. Sınıf · '+t.unit+'. Ünite</p><div class="progress">Soru '+t.page+' / 10<progress max="10" value="'+t.page+'"></progress></div><div class="row">'+button('prev','← Önceki')+button('next','Sonraki →','primary')+'</div>'+button('games','🎮 Oyunlara Dön','wide');
      }else{
        const study=t.screen==='study';
        html='<div class="current">'+image('monitor')+'<div><strong>'+label+'</strong><br>'+(state?.error?'Seçimini yeniden açabilirsin':pending?'Bağlantı kuruluyor…':study?'Ders Çalış':'Sınıf Oyunları')+'</div></div><div class="row tabs">'+button('games',image('games')+'Sınıf Oyunları',!study?'primary':'')+button('study',image('study')+'Ders Çalış',study?'primary':'')+'</div>';
        if(!study)html+='<div class="row"><select aria-label="Sınıf" id="remGrade">'+options(grades,grade,'Sınıf')+'</select><select aria-label="Ünite" id="remUnit">'+options(numbers,unit,'Ünite')+'</select></div><div class="tiles">'+Object.entries(games).map(([key,name])=>button(key,image(key)+name+(selected===key?'<i>✓</i>':''),selected===key?'selected':'')).join('')+'</div>'+button('open','▣　Tahtada Aç','primary wide');
      }
      html+=button('end','Oturumu Bitir','end');
      if(html!==last){root.innerHTML=html;last=html;}
      for(const el of root.querySelectorAll('[data-act]')){
        const a=el.dataset.act;
        el.disabled=a!=='end'&&(pending||a==='open'&&!unit||a==='prev'&&t.page<=1||a==='next'&&t.page>=10);
      }
    }
    function stop(message){closed=true;clearTimeout(timer);sessionStorage.removeItem('dm_remote_id');document.body.classList.remove('remote');root.textContent=message;badge.textContent='Uygulamaya Dön';badge.href='../';}
    async function read(){
      if(closed)return;
      clearTimeout(timer);
      try{const s=await call(id,token,'read');if(closed)return;if(s.ended){stop('Tahta oturumu sona erdi.');return;}if(!state||s.seq>state.seq||s.seq===state.seq&&s.seen>=state.seen)state=s;online=true;}
      catch{online=false;}
      if(!closed){render();timer=setTimeout(read,document.hidden?6000:1500);}
    }
    root.onchange=e=>{if(e.target.id==='remGrade')grade=Number(e.target.value);else unit=Number(e.target.value);render();};
    root.onclick=async e=>{
      const a=e.target.closest('[data-act]')?.dataset.act;if(!a||busy||closed)return;
      if(games[a]){selected=a;render();return;}
      busy=true;render();
      try{
        if(a==='end'){await end();stop('Tahta oturumu kapatıldı.');return;}
        const target=a==='open'?{screen:'game',game:selected,grade,unit,page:1,round:crypto.randomUUID()}:
          a==='next'||a==='prev'?{...state.target,page:state.target.page+(a==='next'?1:-1)}:{screen:a};
        const s=await call(id,token,'set',state.seq,target);
        if(s.ended){stop('Tahta oturumu sona erdi.');return;}
        if(Number.isInteger(s.seq))state=s;
      }catch{online=false;}finally{busy=false;if(!closed)render();}
    };
    sessionStorage.setItem('dm_remote_id',id);
    render();void read();
  }
  // The board builds a repeatable round from the selected unit. Returning to a
  // question or reconnecting preserves both the question and its alternatives.
  function roundWords(words,seed){
    let value=2166136261;
    for(const c of seed)value=Math.imul(value^c.charCodeAt(0),16777619);
    const copy=words.slice();
    for(let i=copy.length-1;i>0;i--){value=(Math.imul(1664525,value)+1013904223)>>>0;const j=value%(i+1);[copy[i],copy[j]]=[copy[j],copy[i]];}
    return copy;
  }
  function board(session,navigate){
    let applied=-1,error=false,units={},overlay=null,countdown,currentScreen,activeKey='',disposed=false,lastAck=0,bankAttempt=0;
    const answers=new Map();
    const close=()=>{clearInterval(countdown);overlay?.remove();overlay=null;activeKey='';};
    function bank(){return window.masterKelimeHavuzu||[];}
    function catalogue(){
      const result={};
      for(const w of bank()){
        const g=Number(w.sinif),u=Number(w.unite);
        if(!Number.isInteger(g)||g<1||g>12||!Number.isInteger(u)||u<1||u>50||!w.ingilizce||!w.turkce)continue;
        const group=result[g]||=new Set();group.add(u);
      }
      return Object.fromEntries(Object.entries(result).map(([g,s])=>[g,[...s].sort((a,b)=>a-b)]));
    }
    function showGame(t){
      const words=roundWords(bank().filter(w=>Number(w.sinif)===t.grade&&Number(w.unite)===t.unit&&w.ingilizce&&w.turkce),t.round);
      if(!words.length)throw Error('Ünite yüklenemedi');
      close();
      overlay=document.createElement('section');overlay.className='dm-board-game';
      overlay.setAttribute('aria-label',games[t.game]);document.body.append(overlay);
      const el=(tag,text,parent=overlay)=>{const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;};
      el('small',t.grade+'. Sınıf · '+t.unit+'. Ünite · Soru '+t.page+' / 10');
      el('h1',games[t.game]);
      const word=words[(t.page-1)%words.length],reverse=t.game==='quiz';
      const front=reverse?'turkce':'ingilizce',back=reverse?'ingilizce':'turkce';
      el('h2',t.game==='match'?'Kelimeleri eşleştir':word[front]);
      const key=t.round+'/'+t.page;activeKey=key;
      const area=el('div','');area.className='dm-board-choices';const feedback=el('p','');
      if(t.game==='match'){
        const list=[word],used=new Set([word.ingilizce]),meanings=new Set([word.turkce]);
        for(const w of words){if(list.length===4)break;if(!used.has(w.ingilizce)&&!meanings.has(w.turkce)){list.push(w);used.add(w.ingilizce);meanings.add(w.turkce);}}
        let chosen=null;const matched=answers.get(key)||new Set();answers.set(key,matched);
        const left=el('div','',area),right=el('div','',area);
        for(const w of list){const b=el('button',w.ingilizce,left);b.disabled=matched.has(w.ingilizce);b.onclick=()=>{chosen?.classList.remove('selected');chosen=b;b.classList.add('selected');};}
        for(const w of roundWords(list,key)){const b=el('button',w.turkce,right);b.disabled=matched.has(w.ingilizce);b.onclick=()=>{if(!chosen)return;if(chosen.textContent===w.ingilizce){chosen.disabled=b.disabled=true;matched.add(w.ingilizce);chosen=null;feedback.textContent=matched.size===list.length?'Tüm eşler bulundu!':'Doğru eş!';}else feedback.textContent='Tekrar dene';};}
      }else{
        const choices=[...new Set([word[back],...words.map(w=>w[back])])].slice(0,4);
        const finish=value=>{answers.set(key,value);feedback.textContent=value===word[back]?'Doğru!':('Doğru cevap · '+word[back]);clearInterval(countdown);for(const b of area.children){b.disabled=true;if(b.textContent===word[back])b.classList.add('selected');}};
        for(const value of roundWords(choices,key)){const b=el('button',value,area);b.onclick=()=>finish(value);}
        if(answers.has(key))finish(answers.get(key));
        else if(t.game==='quick'){let time=15;feedback.textContent=time+' saniye';countdown=setInterval(()=>{if(--time<=0)finish(null);else feedback.textContent=time+' saniye';},1000);}
      }
    }
    async function poll(){
      if(disposed)return;
      try{
        const s=await call(session.pairingId,session.teacherToken,'read');
        if(s.ended){disposed=true;close();location.replace('../tahta/?durum=oturum-bitti');return;}
        if(!bank().length&&Date.now()-bankAttempt>15000){
          bankAttempt=Date.now();
          await window.dijiKelimeHavuzunuYukle?.();
        }
        const available=catalogue(),target=s.target;
        if(applied===s.seq&&s.seen===s.seq&&!overlay&&!error){
          const route=document.getElementById('tab-derscalis')?.classList.contains('active')?'study':
            document.getElementById('tab-aktiviteler')?.classList.contains('active')?'games':null;
          if(route&&route!==currentScreen){
            const sync=await call(session.pairingId,session.teacherToken,'board_route',s.seq,{screen:route});
            if(Number.isInteger(sync.seq)){applied=sync.seq;currentScreen=route;}
            setTimeout(poll,1200);return;
          }
        }
        if(applied!==s.seq||s.seen!==s.seq||Date.now()-lastAck>10000||JSON.stringify(available)!==JSON.stringify(units)){
          if(applied!==s.seq){
            error=false;
            try{
              if(target.screen==='game'){if(!activeKey.startsWith(target.round+'/'))answers.clear();showGame(target);}
              else{close();await navigate(target.screen);const tab=document.getElementById(target.screen==='study'?'tab-derscalis':'tab-aktiviteler');if(!tab||!tab.classList.contains('active'))throw Error('Henüz açılmadı');}
              currentScreen=target.screen;
            }catch{error=true;}
            if(!error||target.screen==='game')applied=s.seq;
          }
          if(!error||applied===s.seq){const ack=await call(session.pairingId,session.teacherToken,'ack',s.seq,{units:available,error});if(!ack.retry){units=available;lastAck=Date.now();}}
        }
      }catch{}
      if(!disposed)setTimeout(poll,document.hidden?5000:1200);
    }
    void poll();
  }
  window.dmBoardRemote={phone,board};
})();
