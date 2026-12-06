(() => {
  'use strict';
  const games = {word:'Kelime Yarışı', quiz:'Bilgi Yarışı', match:'Eşleştirme', quick:'Hızlı Cevap'};
  // Same order as Sınıf Oyunları in the teacher portal.
  const classroom = {
    castle:['Kale Savaşları 3D','dmCastleWars','#dmCastleWarsOverlay','games-assets/kale-savaslari-cover.svg','#opt-grade','#unit-chips [data-unit]','#btn-start'],
    tug:['Halat Çekme Stadyumu','dmTugOfWar','#halatCekmeOverlay','games-assets/halat-cekme-cover.svg','[data-hc-grade]','[data-hc-units] input','[data-hc-start]'],
    cards:['Papi Kartları','dmPapiCards','#papiCards','tahta/art/match.webp','#pcGrade','#pcUnit','.pc-start'],
    wheel:['Papi’nin Kelime Çarkı','dmWordWheel','#wordWheel','tahta/art/quiz.webp','#wwGrade','#wwUnit','.ww-main'],
    sentence:['Cümle Yarışı','dmSentenceRace','.dm-sr-overlay','games-assets/cumle-yarisi-cover.svg','[data-class]','[data-units] input,[data-units] button','.dm-sr-setup-footer [data-start]'],
    goal:['Kelime Golü','dmKelimeGolu','#kelimeGolu','games-assets/kelime-golu-stadium-v1.webp','[data-grade]','[data-units] input','[data-start]']
  };
  const categories={grammar:'Dil Bilgisi',vocab:'Kelime Bilgisi',comm:'İletişim',pron:'Telaffuz'};
  const lessonApi='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api?islem=dersKonulariGetir';
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let lessonsRequest;
  function lessons(){
    if(!lessonsRequest)lessonsRequest=fetch(lessonApi,{signal:AbortSignal.timeout(12000)}).then(async response=>{
      if(!response.ok)throw Error('Dersler alınamadı');
      const rows=await response.json();
      if(!Array.isArray(rows))throw Error('Dersler alınamadı');
      return rows.filter(row=>['A1','A2','B1','B2'].includes(row.seviye)&&Object.hasOwn(categories,row.kategori)&&typeof row.konuAdi==='string')
        .sort((a,b)=>a.siraNo-b.siraNo);
    }).catch(error=>{lessonsRequest=null;throw error;});
    return lessonsRequest;
  }
  const api = 'https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/dm_board_remote';
  async function call(id, token, operation, revision=-1, payload={}) {
    const response = await fetch(api,{method:'POST',cache:'no-store',signal:AbortSignal.timeout(10000),
      headers:{'Content-Type':'application/json',apikey:'sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF'},
      body:JSON.stringify({pair_id:id,credential:token,operation,revision,payload})});
    if(!response.ok) throw Error('Bağlantı bekleniyor');
    return response.json();
  }
  function phone(root,id,token,end,panelUrl='../') {
    document.body.classList.add('remote');
    document.querySelector('.pp-brand small').textContent='Tahta Kumandası';
    const badge=document.querySelector('.pp-back');
    badge.removeAttribute('href');
    let state=null,selected='castle',grade=7,unit=3,busy=false,closed=false,online=false,last='',timer,reading=false;
    let lessonList=null,lessonLevel='A1',lessonCategory='grammar',lessonFailed=false,loadingLessons=false;
    const image=name=>'<img alt="" src="art/'+name+'.webp">';
    const button=(action,label,style='')=>'<button type="button" class="'+style+'" data-act="'+action+'">'+label+'</button>';
    function loadLessons(){
      if(lessonList||loadingLessons)return;
      loadingLessons=true;lessonFailed=false;
      lessons().then(rows=>{lessonList=rows;},()=>{lessonFailed=true;}).finally(()=>{loadingLessons=false;if(!closed)render();});
    }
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
      }else if(t.screen==='classroom'&&!pending&&!state.error){
        html='<div class="check">✓ Tahtada açık</div><h1>'+classroom[t.game][0]+'</h1><p class="sub">'+t.grade+'. Sınıf · '+t.unit+'. Ünite</p>'+
          button('games','Oyunu Kapat','wide');
      }else{
        const study=t.screen==='study'||t.screen==='lesson';
        html='<div class="current">'+image('monitor')+'<div><strong>'+label+'</strong><br>'+(state?.error?'Seçimini yeniden açabilirsin':pending?'Bağlantı kuruluyor…':t.screen==='lesson'?escape(t.topic):study?'Ders Çalış':'Sınıf Oyunları')+'</div></div><div class="row tabs">'+button('games',image('games')+'Sınıf Oyunları',!study?'primary':'')+button('study',image('study')+'Ders Çalış',study?'primary':'')+'</div>';
        if(study){
          if(!lessonList&&!lessonFailed)loadLessons();
          const selectOptions=(pairs,current)=>pairs.map(([key,label])=>'<option value="'+key+'" '+(key===current?'selected':'')+'>'+label+'</option>').join('');
          html+='<div class="row"><select id="remLevel" aria-label="Seviye">'+selectOptions(['A1','A2','B1','B2'].map(value=>[value,value]),lessonLevel)+'</select><select id="remCategory" aria-label="Ders türü">'+selectOptions(Object.entries(categories),lessonCategory)+'</select></div>';
          if(t.screen==='lesson')html+=button('study','Dersi Kapat','wide');
          const entries=(lessonList||[]).map((lesson,index)=>({lesson,index})).filter(({lesson})=>lesson.seviye===lessonLevel&&lesson.kategori===lessonCategory);
          html+='<div class="remote-list">'+(entries.length?entries.map(({lesson,index})=>button('lesson-'+index, '<span>'+escape(lesson.konuAdi)+'</span> Aç')).join(''):lessonFailed?button('reload-lessons','Dersleri Yeniden Yükle'):'<p class="remote-hint">'+(lessonList?'Bu kategoride ders bulunamadı.':'Dersler yükleniyor…')+'</p>')+'</div>';
        }else{
          const choice=(key,title,art)=>'<button type="button" data-act="'+key+'" aria-pressed="'+String(selected===key)+'">'+art+'<span>'+title+'</span>'+(selected===key?'✓':'')+'</button>';
          html+='<div class="row"><select aria-label="Sınıf" id="remGrade">'+options(grades,grade,'Sınıf')+'</select><select aria-label="Ünite" id="remUnit">'+options(numbers,unit,'Ünite')+'</select></div>'+
            '<div class="remote-list">'+Object.entries(classroom).map(([key,item])=>choice(key,item[0],'<img alt="" src="../'+item[3]+'">')).join('')+'</div>'+
            '<h2 class="remote-section-title">Hızlı Etkinlikler</h2><div class="remote-list">'+Object.entries(games).map(([key,title])=>choice(key,title,image(key))).join('')+'</div>'+button('open','▣ Tahtada Aç','primary wide');
        }
      }
      html+=button('end','Oturumu Bitir','end')+'<a class="pp-btn pp-btn-ghost" href="'+escape(panelUrl)+'">Panele Dön</a>';
      if(html!==last){root.innerHTML=html;last=html;}
      for(const el of root.querySelectorAll('[data-act]')){
        const a=el.dataset.act;
        el.disabled=a!=='end'&&(pending||a==='open'&&!unit||a==='prev'&&t.page<=1||a==='next'&&t.page>=10);
      }
    }
    function stop(message){
      closed=true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',refresh);
      window.removeEventListener('pageshow',restore);
      try{if(sessionStorage.getItem('dm_remote_id')===id)sessionStorage.removeItem('dm_remote_id');}catch{}
      document.body.classList.remove('remote');
      root.textContent=message;
      badge.textContent='Panele Dön';
      badge.href=panelUrl;
    }
    function refresh(){
      clearTimeout(timer);
      if(document.hidden){online=false;return;}
      render();
      void read();
    }
    function restore(event){if(event.persisted)refresh();}
    async function read(){
      if(closed||reading||document.hidden)return;
      reading=true;
      try{
        const s=await call(id,token,'read');
        if(closed)return;
        if(s.ended){stop('Bu tahta oturumu sona erdi veya bu hesaba bağlı değil.');return;}
        if(!state||s.seq>state.seq||s.seq===state.seq&&s.seen>=state.seen)state=s;
        online=true;
      }catch{online=false;}
      finally{
        reading=false;
        if(!closed&&!document.hidden){render();timer=setTimeout(read,1500);}
      }
    }
    root.onchange=e=>{
      const {id,value}=e.target;
      if(id==='remGrade')grade=Number(value);
      if(id==='remUnit')unit=Number(value);
      if(id==='remLevel')lessonLevel=value;
      if(id==='remCategory')lessonCategory=value;
      render();
    };
    root.onclick=async e=>{
      const a=e.target.closest('[data-act]')?.dataset.act;if(!a||busy||closed)return;
      if(Object.hasOwn(games,a)||Object.hasOwn(classroom,a)){selected=a;render();return;}
      if(a==='reload-lessons'){loadLessons();render();return;}
      busy=true;render();
      try{
        if(a==='end'){await end();stop('Tahta oturumu kapatıldı.');return;}
        let target={screen:a};
        if(a==='open')target=Object.hasOwn(classroom,selected)?{screen:'classroom',game:selected,grade,unit,phase:'start'}:
          {screen:'game',game:selected,grade,unit,page:1,round:crypto.randomUUID()};
        if(a==='next'||a==='prev')target={...state.target,page:state.target.page+(a==='next'?1:-1)};
        if(a.startsWith('lesson-')){
          const row=lessonList[Number(a.slice(7))];
          if(!row)return;
          target={screen:'lesson',level:row.seviye,category:row.kategori,topic:row.konuAdi};
        }
        const s=await call(id,token,'set',state.seq,target);
        if(s.ended){stop('Tahta oturumu sona erdi.');return;}
        if(s.invalid)throw Error('İçerik açılamadı');
        if(Number.isInteger(s.seq))state=s;
      }catch{online=false;}finally{busy=false;if(!closed)render();}
    };
    try{sessionStorage.setItem('dm_remote_id',id);}catch{}
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('pageshow',restore);
    refresh();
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
    let applied=-1,error=false,units={},overlay=null,countdown,currentScreen,activeKey='',disposed=false,lastAck=0,bankAttempt=0,nativeGame=null;
    const answers=new Map();
    const close=()=>{clearInterval(countdown);overlay?.remove();overlay=null;activeKey='';};
    function closeNative(){
      if(!nativeGame)return;
      window[nativeGame[1]]?.close?.();
      nativeGame=null;
    }
    const waitFor=async find=>{
      for(let i=0;i<60;i++){
        const result=find();
        if(result)return result;
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      throw Error('Ekran hazır değil');
    };
    function selectOption(select,value){
      if(!select||![...select.options].some(option=>Number(option.value)===value))throw Error('Seçim yok');
      select.value=String(value);
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    async function openClassroom(target){
      const config=classroom[target.game];
      if(!config)throw Error('Oyun yok');
      const [,module,selector,,gradeSelector,unitSelector,startSelector]=config;
      closeNative();
      const game=await waitFor(()=>window[module]?.open&&window[module]);
      nativeGame=config;
      if(target.game==='goal')await game.open('duo');
      else await game.open();
      const host=await waitFor(()=>document.querySelector(selector));
      const scope=target.game==='castle'?await waitFor(()=>{
        const frame=host.querySelector('iframe');
        return frame?.contentDocument?.querySelector('#opt-grade option')&&frame.contentDocument;
      }):host;
      if(target.game==='tug'){
        const grade=scope.querySelector('[data-hc-grade="'+target.grade+'"]');
        if(!grade)throw Error('Sınıf yok');
        grade.click();
      }else selectOption(await waitFor(()=>scope.querySelector(gradeSelector)),target.grade);
      const units=[...scope.querySelectorAll(unitSelector)];
      if(units[0]?.tagName==='SELECT')selectOption(units[0],target.unit);
      else{
        const getUnit=node=>Number(node.value||node.dataset.unit);
        const selected=units.find(node=>getUnit(node)===target.unit);
        if(!selected)throw Error('Ünite yok');
        if(target.game==='castle'){
          scope.querySelector('#unit-chips .all-chip')?.click();
          selected.click();
        }else if(selected.tagName==='INPUT'){
          // Check the new unit first so games requiring a selection never restore the old one.
          if(!selected.checked)selected.click();
          for(const node of units.filter(node=>node!==selected&&node.checked))node.click();
        }else{
          if(selected.getAttribute('aria-pressed')!=='true')selected.click();
          for(const node of units.filter(node=>node!==selected&&node.getAttribute('aria-pressed')==='true'))node.click();
        }
      }
      if(target.phase==='start'){
        const start=scope.querySelector(startSelector);
        if(!start||start.disabled)throw Error('Oyun başlatılamadı');
        start.click();
        await waitFor(()=>!start.isConnected||!start.getClientRects().length);
      }
    }
    async function openLesson(target){
      await navigate('study');
      await waitFor(()=>document.getElementById('tab-derscalis')?.classList.contains('active'));
      await waitFor(()=>typeof dcTumKonularCache!=='undefined'&&dcTumKonularCache.some(row=>row.seviye===target.level&&row.kategori===target.category&&row.konuAdi===target.topic));
      window.dcDurumuSifirla();
      window.dcSeviyeSec(target.level,target.level);
      await window.dcKategoriSec(target.category,categories[target.category]);
      window.dcKonuAc(target.topic);
      if(!document.getElementById('dcScreenDetail')?.classList.contains('active'))throw Error('Ders açılamadı');
    }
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
      const panel=document.createElement('div');panel.className='dm-board-panel';overlay.append(panel);
      const el=(tag,text,parent=panel)=>{const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;};
      el('small',t.grade+'. Sınıf · '+t.unit+'. Ünite · Soru '+t.page+' / 10');
      el('h1',games[t.game]);
      const word=words[(t.page-1)%words.length],reverse=t.game==='quiz';
      const front=reverse?'turkce':'ingilizce',back=reverse?'ingilizce':'turkce';
      el('h2',t.game==='match'?'Kelimeleri eşleştir':word[front]).className='dm-board-prompt';
      const key=t.round+'/'+t.page;activeKey=key;
      const area=el('div','');area.className='dm-board-choices';const feedback=el('p','');feedback.className='dm-board-feedback';feedback.setAttribute('role','status');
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
        if(s.ended){disposed=true;close();closeNative();location.replace('../tahta/?durum=oturum-bitti');return;}
        if(!bank().length&&Date.now()-bankAttempt>15000){
          bankAttempt=Date.now();
          await window.dijiKelimeHavuzunuYukle?.();
        }
        const available=catalogue(),target=s.target;
        if(applied===s.seq&&s.seen===s.seq&&!overlay&&!error){
          const nativeClosed=target.screen==='classroom'&&nativeGame&&!document.querySelector(nativeGame[2]);
          const lessonClosed=target.screen==='lesson'&&!document.getElementById('dcScreenDetail')?.classList.contains('active');
          const route=document.getElementById('tab-derscalis')?.classList.contains('active')?'study':
            document.getElementById('tab-aktiviteler')?.classList.contains('active')?'games':null;
          if(route&&(nativeClosed||lessonClosed||!nativeGame&&route!==currentScreen)){
            const sync=await call(session.pairingId,session.teacherToken,'board_route',s.seq,{screen:route});
            if(Number.isInteger(sync.seq)){applied=sync.seq;currentScreen=route;if(nativeClosed)closeNative();}
            setTimeout(poll,1200);return;
          }
        }
        if(applied!==s.seq||s.seen!==s.seq||Date.now()-lastAck>10000||JSON.stringify(available)!==JSON.stringify(units)){
          if(applied!==s.seq){
            error=false;
            try{
              if(target.screen==='game'){closeNative();if(!activeKey.startsWith(target.round+'/'))answers.clear();showGame(target);}
              else if(target.screen==='classroom'){close();await openClassroom(target);}
              else if(target.screen==='lesson'){close();closeNative();await openLesson(target);}
              else{close();closeNative();if(target.screen==='study')window.dersCalisTamEkranKapat?.();await navigate(target.screen);const tab=document.getElementById(target.screen==='study'?'tab-derscalis':'tab-aktiviteler');if(!tab||!tab.classList.contains('active'))throw Error('Henüz açılmadı');}
              currentScreen=target.screen;
            }catch{error=true;closeNative();}
            applied=s.seq;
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
