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

  // RTC first; bounded temporary HTTPS relay when direct transfer fails.
  // Existing remote reads carry only metadata, never photo bytes.
  // Older iOS shells lack the native privacy descriptions. Never invoke
  // their WKWebView file picker (even gallery can offer a camera action).
  function legacyIosPhotoPicker(win=window,nav=navigator){
    const ios=/iPhone|iPad|iPod/i.test(nav.userAgent||'')||(nav.platform==='MacIntel'&&nav.maxTouchPoints>1);
    const native=!!(win.dmNativeRuntime||win.Capacitor?.isNativePlatform?.()||win.webkit?.messageHandlers?.bridge);
    const webview=ios&&!nav.standalone&&!/Safari\//.test(nav.userAgent||'')&&!/CriOS|FxiOS|EdgiOS|OPiOS/.test(nav.userAgent||'');
    return ios&&(native||webview)&&win.dmPhotoPickerSupported!==true;
  }
  function photoLink(pairId, token, boardSide) {
    const LIMIT=1024*1024, CHUNK=12000;
    const rpc=async(operation,payload)=>{
      const res=await fetch(api.replace('dm_board_remote','dm_board_photo'),{method:'POST',cache:'no-store',signal:AbortSignal.timeout(10000),
        headers:{'Content-Type':'application/json',apikey:'sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF'},
        body:JSON.stringify({pair_id:pairId,credential:token,operation,payload})});
      if(!res.ok)throw Error('Bağlantı kurulamadı.');
      return res.json();
    };
    const relayRpc=async(operation,payload)=>{
      const res=await fetch(api.replace('dm_board_remote','dm_board_photo_relay'),{method:'POST',cache:'no-store',signal:AbortSignal.timeout(12000),headers:{'Content-Type':'application/json',apikey:'sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF'},body:JSON.stringify({pair_id:pairId,credential:token,operation,payload})});
      if(!res.ok)throw Error('Geçici aktarım bağlantısı kurulamadı.');return res.json();
    };
    let relayPreferred=false,relayId='',relayState=null,relaySeen='',relayFetching=false,relayTries=0,relayRetryAt=0,relayTransform='',relayQueue=Promise.resolve(),relayShown=false;
    const pause=ms=>new Promise(r=>setTimeout(r,ms));
    function relayClose(id=relayId){if(!id)return Promise.resolve();return relayRpc('close',{id}).catch(()=>{});}
    function queueRelay(cmd,id){relayQueue=relayQueue.catch(()=>{}).then(async()=>{const r=await relayRpc('control',{id,cmd});if(!r.ok)throw Error('Tahta kontrolü uygulanamadı.');}).catch(e=>notice(e.message));}
    let pc=null,dc=null,signalId='',lastOffer='',generation=0,dialog=null,view=null,url='',rx=null,waiting=null,connecting=null,zoom=1,rotation=0,notice=()=>{},lastRead=Date.now(),expiryTimer,displayEpoch=0;
    function removeView(){
      displayEpoch++;
      view?.remove();view=null;
      if(url)URL.revokeObjectURL(url);url='';zoom=1;rotation=0;
    }
    function closePeer(){
      generation++;clearTimeout(expiryTimer);
      const old=pc;pc=null;dc=null;rx=null;
      try{old?.close();}catch{}
      if(waiting){waiting.reject(Error('Tahta bağlantısı kesildi.'));waiting=null;}
      if(boardSide)removeView();
    }
    function end(){
      if(!boardSide&&signalId)void rpc('clear',{id:signalId}).catch(()=>{});
      const rid=relayId;relayId='';relayShown=false;if(rid)void relayClose(rid);
      signalId='';closePeer();dialog?.remove();dialog=null;notice=()=>{};
    }
    function packet(obj){if(dc?.readyState==='open')dc.send(JSON.stringify(obj));}
    function transform(){
      const img=view?.querySelector('img');
      if(img)img.style.transform='scale('+zoom+') rotate('+rotation+'deg)';
    }
    function showPhoto(blob,id,gen,viaRelay=false){
      const next=URL.createObjectURL(blob), img=new Image(), epoch=++displayEpoch;
      img.onload=()=>{
        if((viaRelay?relayId!==id:gen!==generation||!pc)||epoch!==displayEpoch){URL.revokeObjectURL(next);return;}
        if(img.naturalWidth>2200||img.naturalHeight>2200){URL.revokeObjectURL(next);if(viaRelay)void relayClose(id);else packet({type:'failed',id});return;}
        removeView();url=next;
        view=document.createElement('section');view.className='dm-photo-board';view.setAttribute('aria-label','Tahtaya yansıtılan fotoğraf');
        const top=document.createElement('header');top.innerHTML='<strong>📷 Diji Medu · Fotoğraf</strong>';
        const tools=document.createElement('div');tools.className='dm-photo-tools';
        for(const [cmd,label] of [['minus','−'],['plus','+'],['fit','Sığdır'],['rotate','↻'],['close','✕']]){
          const b=document.createElement('button');b.type='button';b.textContent=label;
          b.setAttribute('aria-label',({minus:'Uzaklaştır',plus:'Yakınlaştır',fit:'Ekrana sığdır',rotate:'Döndür',close:'Kapat'})[cmd]);
          b.onclick=()=>control(cmd,true);tools.append(b);
        }
        top.append(tools);view.append(top);const body=document.createElement('div');body.className='dm-photo-board-image';
        img.alt='Öğretmenin yansıttığı fotoğraf';img.draggable=false;body.append(img);view.append(body);
        (document.fullscreenElement||document.body).append(view);
        if(viaRelay){relayShown=true;void relayRpc('shown',{id}).then(r=>{if(!r.ok&&relayId===id){removeView();void relayClose(id);}}).catch(()=>{if(relayId===id){removeView();void relayClose(id);}});}else packet({type:'shown',id});
      };
      img.onerror=()=>{URL.revokeObjectURL(next);if(viaRelay)void relayClose(id);else if(gen===generation)packet({type:'failed',id});};
      img.src=next;
    }
    function control(cmd,local=false){
      if(!boardSide){if(relayId){if(cmd==='close')void relayClose();else queueRelay(cmd,relayId);}else packet({type:'control',cmd});return;}
      if(cmd==='close'){rx=null;removeView();if(relayId){relayShown=false;if(local)void relayClose();}else if(local)packet({type:'closed'});return;}
      if(!view)return;
      if(cmd==='plus')zoom=Math.min(3,zoom+.25);
      else if(cmd==='minus')zoom=Math.max(.5,zoom-.25);
      else if(cmd==='fit'){zoom=1;rotation=0;}
      else if(cmd==='rotate')rotation=(rotation+90)%360;
      transform();
    }
    function receive(data,gen){
      if(gen!==generation)return;
      if(typeof data==='string'){
        if(data.length>512)return;
        let msg;try{msg=JSON.parse(data);}catch{return;}
        if(!msg||typeof msg!=='object')return;
        if(boardSide){
          if(msg.type==='start'&&Number.isInteger(msg.size)&&msg.size>0&&msg.size<=LIMIT&&typeof msg.id==='string'&&msg.id.length<=40){
            rx={id:msg.id,size:msg.size,bytes:0,parts:[],at:Date.now()};
          }else if(msg.type==='end'&&rx&&msg.id===rx.id){
            const photo=rx;rx=null;
            if(photo.bytes===photo.size&&Date.now()-photo.at<20000)showPhoto(new Blob(photo.parts,{type:'image/jpeg'}),photo.id,gen);
            else packet({type:'failed',id:photo.id});
          }else if(msg.type==='control'&&['plus','minus','fit','rotate','close'].includes(msg.cmd))control(msg.cmd);
        }else if(waiting&&msg.id===waiting.id&&['shown','failed'].includes(msg.type)){
          const w=waiting;waiting=null;msg.type==='shown'?w.resolve():w.reject(Error('Fotoğraf tahtada açılamadı.'));
        }else if(msg.type==='closed')notice('Tahtada fotoğraf kapatıldı.');
        return;
      }
      if(!boardSide||!rx||!(data instanceof ArrayBuffer))return;
      if(!data.byteLength||data.byteLength>CHUNK||rx.bytes+data.byteLength>rx.size||Date.now()-rx.at>20000){rx=null;return;}
      rx.bytes+=data.byteLength;rx.parts.push(data);
    }
    function attach(channel,gen){
      dc=channel;channel.binaryType='arraybuffer';
      channel.onmessage=e=>receive(e.data,gen);
      channel.onclose=()=>{if(gen===generation){closePeer();notice('Fotoğraf bağlantısı kapandı.');}};
      channel.onerror=()=>{if(gen===generation){closePeer();notice('Fotoğraf bağlantısı kesildi.');}};
    }
    function createPeer(){
      if(typeof RTCPeerConnection==='undefined')throw Error('Bu cihaz fotoğraf yansıtmayı desteklemiyor.');
      closePeer();
      const peer=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
      pc=peer;const gen=generation;
      peer.onconnectionstatechange=()=>{
        if(gen!==generation)return;
        if(['failed','closed'].includes(peer.connectionState)){closePeer();notice('Doğrudan bağlantı kurulamadı.');}
      };
      return {peer,gen};
    }
    function gather(peer){
      if(peer.iceGatheringState==='complete')return Promise.resolve();
      return new Promise(resolve=>{
        const done=()=>{clearTimeout(timer);peer.removeEventListener('icegatheringstatechange',change);resolve();};
        const change=()=>{if(peer.iceGatheringState==='complete')done();};
        const timer=setTimeout(done,3500);peer.addEventListener('icegatheringstatechange',change);
      });
    }
    async function handleRelay(meta){
      if(!boardSide){relayState=meta||null;if(relayId&&meta?.id===relayId&&meta.state==='closed'&&relayShown){relayShown=false;notice('Tahtada fotoğraf kapatıldı.');}return;}
      if(!meta||meta.state==='closed'){
        if(relayId&&(!meta||meta.id===relayId)){relayId='';relayShown=false;removeView();}return;
      }
      if(meta.state==='pending'){
        if(relaySeen!==meta.id){relaySeen=meta.id;relayTries=0;relayRetryAt=0;relayTransform='';closePeer();relayId=meta.id;relayShown=false;}
        if(relayId!==meta.id||relayShown||relayFetching||relayTries>=2||Date.now()<relayRetryAt)return;
        relayFetching=true;relayTries++;const id=meta.id;
        try{const r=await relayRpc('get',{id});if(relayId!==id)return;if(!r.ok){if(r.expired)void relayClose(id);return;}if(typeof r.image!=='string'||r.image.length>546136)throw Error('invalid photo');const raw=atob(r.image),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));if(bytes.length>409600)throw Error('invalid photo');relayShown=true;showPhoto(new Blob([bytes],{type:'image/jpeg'}),id,generation,true);}
        catch{relayRetryAt=Date.now()+2000;}finally{relayFetching=false;}
        return;
      }
      if(meta.state==='shown'&&relayId===meta.id&&view){const key=meta.id+'/'+meta.zoom+'/'+meta.rotation;if(key!==relayTransform){relayTransform=key;zoom=Math.max(.5,Math.min(3,Number(meta.zoom)/4||1));rotation=Number(meta.rotation)||0;transform();}}
    }
    async function signal(s,meta){
      lastRead=Date.now();void handleRelay(meta);
      if(boardSide&&meta&&['pending','shown'].includes(meta.state))return;
      if(!s||typeof s.id!=='string'||typeof s.sdp!=='string'||s.sdp.length>16000)return;
      if(boardSide){
        if(s.id===lastOffer)return;lastOffer=s.id;
        try{
          const {peer,gen}=createPeer();signalId=s.id;
          peer.ondatachannel=e=>{if(gen===generation&&e.channel.label==='dm-photo')attach(e.channel,gen);else e.channel.close();};
          await peer.setRemoteDescription({type:'offer',sdp:s.sdp});
          await peer.setLocalDescription(await peer.createAnswer());await gather(peer);
          if(gen!==generation)return;
          const res=await rpc('answer',{id:s.id,sdp:peer.localDescription.sdp});
          if(!res.ok&&gen===generation)closePeer();
          else if(gen===generation)expiryTimer=setTimeout(()=>{if(gen===generation&&dc?.readyState!=='open')closePeer();},22000);
        }catch{closePeer();}
      }else if(s.id===signalId&&pc?.signalingState==='have-local-offer'){
        const peer=pc;
        if(peer._dmAnswering)return;peer._dmAnswering=true;
        try{await peer.setRemoteDescription({type:'answer',sdp:s.sdp});}catch{if(pc===peer)closePeer();}
      }
    }
    async function connect(){
      if(dc?.readyState==='open')return;
      if(connecting)return connecting;
      const task=(async()=>{
        const {peer,gen}=createPeer();const id=crypto.randomUUID();signalId=id;
        attach(peer.createDataChannel('dm-photo',{ordered:true}),gen);
        try{
          await peer.setLocalDescription(await peer.createOffer());await gather(peer);
          if(gen!==generation)throw Error('Bağlantı iptal edildi.');
          const res=await rpc('offer',{id,sdp:peer.localDescription.sdp});
          if(!res.ok)throw Error('Tahta bağlantısı hazır değil. Tekrar dene.');
          const deadline=Date.now()+8500;
          while(gen===generation&&dc?.readyState!=='open'&&Date.now()<deadline)await new Promise(r=>setTimeout(r,100));
          if(gen!==generation||dc?.readyState!=='open')throw Error('Doğrudan bağlantı kurulamadı. Telefon ve tahtanın ağını kontrol et.');
        }catch(e){if(gen===generation)closePeer();throw e;}
        finally{void rpc('clear',{id}).catch(()=>{});}
      })();
      connecting=task;
      try{await task;}finally{if(connecting===task)connecting=null;}
    }
    async function sendDirect(blob){
      if(!blob||blob.size>LIMIT)throw Error('Fotoğraf çok büyük. Daha küçük bir fotoğraf seç.');
      await connect();if(dc?.readyState!=='open')throw Error('Tahta bağlantısı yok.');
      const id=crypto.randomUUID(),bytes=new Uint8Array(await blob.arrayBuffer());
      if(dc?.readyState!=='open')throw Error('Tahta bağlantısı kesildi.');
      const ack=new Promise((resolve,reject)=>{waiting={id,resolve,reject};});
      // Attach rejection immediately so closing during transfer cannot leave an unhandled rejection.
      ack.catch(()=>{});
      const timer=setTimeout(()=>{if(waiting?.id===id){waiting.reject(Error('Tahta fotoğrafı doğrulamadı.'));waiting=null;}},12000);
      try{
        packet({type:'start',id,size:bytes.length});
        for(let i=0;i<bytes.length;i+=CHUNK)dc.send(bytes.slice(i,i+CHUNK));
        packet({type:'end',id});await ack;
      }finally{clearTimeout(timer);if(waiting?.id===id)waiting=null;}
    }
    async function sendRelay(blob,panel){
      if(blob.size>409600)throw Error('Fotoğraf çok büyük. Kırpıp tekrar dene.');
      const id=crypto.randomUUID();relayId=id;relayShown=false;
      const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      if(!panel.isConnected||relayId!==id)return;
      const r=await relayRpc('put',{id,image:btoa(binary)});
      if(!panel.isConnected||relayId!==id){void relayClose(id);return;}
      if(!r.ok)throw Error(r.offline?'Tahta çevrimdışı.':'Geçici aktarım başlatılamadı. Tekrar dene.');
      const deadline=Date.now()+18000;
      while(panel.isConnected&&relayId===id&&Date.now()<deadline){if(relayState?.id===id){if(relayState.state==='shown'){relayShown=true;return;}if(relayState.state==='closed')break;}await pause(150);}
      void relayClose(id);if(panel.isConnected)throw Error('Tahta fotoğrafı doğrulamadı. Tekrar dene.');
    }
    async function send(blob,panel){
      if(!relayPreferred){try{await sendDirect(blob);return;}catch(e){if(!panel.isConnected)return;closePeer();relayPreferred=true;}}
      if(!panel.isConnected)return;notice('Doğrudan bağlantı yok. Güvenli geçici aktarım kullanılıyor…');await sendRelay(blob,panel);
    }
    function open(){
      if(dialog)return;
      dialog=document.createElement('section');dialog.className='dm-photo-phone';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-label','Fotoğrafı tahtaya yansıt');
      const panel=dialog,legacyPicker=legacyIosPhotoPicker();
      panel.innerHTML='<div class="dm-photo-card"><header><button data-photo="back" aria-label="Geri">←</button><strong>Fotoğrafı Yansıt</strong><span>● Tahta</span></header><div class="dm-photo-preview"><div class="dm-photo-empty">📷<strong>Bir fotoğraf seç</strong><small>Defter, kitap veya çalışma kâğıdı</small></div><canvas hidden></canvas></div><div class="dm-photo-pick"><button data-photo="camera">📷 Fotoğraf çek</button><button data-photo="gallery">▧ Galeriden seç</button></div><div class="dm-photo-edit"><button data-photo="crop">⌗ Kırp</button><button data-photo="rotate">↻ Döndür</button><button data-photo="pen">✎ Üzerine çiz</button></div><p class="dm-photo-status" role="status">Fotoğraf yalnızca bağlı tahtaya gönderilir.</p><button data-photo="send" class="dm-photo-primary">▣ Tahtaya yansıt</button><div class="dm-photo-edit"><button data-photo="minus">− Uzaklaştır</button><button data-photo="plus">+ Yakınlaştır</button><button data-photo="fit">Sığdır</button></div><button data-photo="stop" class="dm-photo-stop">Yansıtmayı bitir</button><input type="file" accept="image/*" capture="environment" data-input="camera" hidden><input type="file" accept="image/*" data-input="gallery" hidden></div>';
      if(legacyPicker){
        const help=document.createElement('div');help.className='dm-photo-ios-help';
        help.innerHTML='<strong>iPhone için güvenli fotoğraf aktarımı</strong><p>Telefonunun Kamera uygulamasıyla fotoğraf çek. Fotoğraflar uygulamasında resmi aç, Paylaş → Fotoğrafı Kopyala seçeneğine dokun. Sonra buraya dönüp aşağıdaki alana yapıştır.</p><div contenteditable="true" role="textbox" aria-label="Fotoğrafı buraya yapıştır" data-photo-paste tabindex="0">Fotoğrafı buraya yapıştır</div><small>Doğrudan kamera için güncel iOS sürümü gerekir. Alternatif olarak Safari üzerinden kumandayı kullanabilirsin.</small>';
        panel.querySelector('.dm-photo-pick').after(help);
        panel.querySelector('[data-photo="camera"]').textContent='📷 Kamera bilgisi';
        panel.querySelector('[data-photo="gallery"]').textContent='▧ Fotoğraf yapıştır';
        for(const input of panel.querySelectorAll('input[type=file]'))input.disabled=true;
      }
      document.body.append(panel);
      const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d'),empty=panel.querySelector('.dm-photo-empty'),status=panel.querySelector('.dm-photo-status');
      let ready=false,busy=false,shown=false,mode='',origin=null,snapshot=null,selection=0;
      notice=t=>{if(panel.isConnected){status.textContent=t;if(t==='Tahtada fotoğraf kapatıldı.'){shown=false;buttons();}}};
      const button=name=>panel.querySelector('[data-photo="'+name+'"]');
      function buttons(){
        for(const n of ['crop','rotate','pen','send'])button(n).disabled=busy||!ready;
        for(const n of ['camera','gallery'])button(n).disabled=busy;
        for(const n of ['minus','plus','fit','stop'])button(n).disabled=!shown&&n!=='stop';
        button('crop').setAttribute('aria-pressed',String(mode==='crop'));button('pen').setAttribute('aria-pressed',String(mode==='pen'));
      }
      const restore=()=>{if(snapshot)ctx.putImageData(snapshot,0,0);snapshot=null;origin=null;};
      function changeMode(value){restore();mode=mode===value?'':value;buttons();notice(mode==='crop'?'Kırpmak istediğin alanı sürükleyerek seç.':mode==='pen'?'Fotoğrafın üzerine parmağınla çiz. Tekrar yansıtarak tahtaya gönder.':'Fotoğraf hazır.');}
      const point=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),Math.max(0,Math.min(canvas.height,(e.clientY-r.top)*canvas.height/r.height))];};
      canvas.onpointerdown=e=>{if(!ready||busy||!mode)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);origin=point(e);if(mode==='crop')snapshot=ctx.getImageData(0,0,canvas.width,canvas.height);else{ctx.beginPath();ctx.moveTo(...origin);}};
      canvas.onpointermove=e=>{if(!origin)return;const p=point(e);if(mode==='crop'){ctx.putImageData(snapshot,0,0);ctx.strokeStyle='#6d28d9';ctx.lineWidth=5;ctx.setLineDash([12,8]);ctx.strokeRect(origin[0],origin[1],p[0]-origin[0],p[1]-origin[1]);ctx.setLineDash([]);}else if(mode==='pen'){ctx.strokeStyle='#e11d48';ctx.lineWidth=Math.max(5,canvas.width/180);ctx.lineCap='round';ctx.lineTo(...p);ctx.stroke();}};
      canvas.onpointercancel=restore;
      canvas.onpointerup=e=>{
        if(!origin)return;const p=point(e),a=origin;
        if(mode==='crop'){restore();const x=Math.floor(Math.min(a[0],p[0])),y=Math.floor(Math.min(a[1],p[1])),w=Math.floor(Math.abs(a[0]-p[0])),h=Math.floor(Math.abs(a[1]-p[1]));if(w>=20&&h>=20){const data=ctx.getImageData(x,y,w,h);canvas.width=w;canvas.height=h;ctx.putImageData(data,0,0);mode='';notice('Fotoğraf kırpıldı.');buttons();}}
        origin=null;
      };
      async function selectFile(file){
        if(!file)return;const seq=++selection;busy=true;buttons();notice('Fotoğraf hazırlanıyor…');
        let localUrl='';
        try{
          if(file.size>35*1024*1024)throw Error('Fotoğraf çok büyük. 35 MB altında bir fotoğraf seç.');
          localUrl=URL.createObjectURL(file);const img=new Image();img.src=localUrl;await img.decode();
          if(!panel.isConnected||seq!==selection)return;
          if(!img.naturalWidth||!img.naturalHeight)throw Error('Fotoğraf okunamadı.');
          const scale=Math.min(1,1800/Math.max(img.naturalWidth,img.naturalHeight));
          canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
          ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
          ready=true;mode='';origin=null;snapshot=null;canvas.hidden=false;empty.hidden=true;notice('Fotoğraf hazır. İstersen düzenleyip yansıt.');
        }catch(e){notice(e.message||'Fotoğraf okunamadı. JPEG veya PNG seç.');}
        finally{if(localUrl)URL.revokeObjectURL(localUrl);busy=false;buttons();}
      }
      for(const input of panel.querySelectorAll('input[type=file]'))input.onchange=()=>{if(!legacyPicker)void selectFile(input.files?.[0]);input.value='';};
      const pasteArea=panel.querySelector('[data-photo-paste]');
      if(pasteArea){
        pasteArea.addEventListener('paste',e=>{
          e.preventDefault();if(busy)return;
          const file=[...Array.from(e.clipboardData?.files||[]),...Array.from(e.clipboardData?.items||[]).filter(i=>i.kind==='file').map(i=>i.getAsFile())].find(f=>f&&/^image\//.test(f.type));
          if(file)void selectFile(file);else notice('Fotoğraflar uygulamasında resmi kopyalayıp tekrar yapıştır.');
        });
        pasteArea.addEventListener('beforeinput',e=>{if(e.inputType!=='insertFromPaste')e.preventDefault();});
        pasteArea.addEventListener('drop',e=>e.preventDefault());
      }
      async function compress(){
        let result=null;for(const q of [.86,.74,.62,.5,.4]){result=await new Promise(r=>canvas.toBlob(r,'image/jpeg',q));if(result&&result.size<=400*1024)break;}
        if(result&&result.size>409600){const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;copy.getContext('2d').drawImage(canvas,0,0);for(let i=0;i<5&&result.size>409600;i++){const smaller=document.createElement('canvas');smaller.width=Math.max(1,Math.round(copy.width*.8));smaller.height=Math.max(1,Math.round(copy.height*.8));smaller.getContext('2d').drawImage(copy,0,0,smaller.width,smaller.height);copy.width=smaller.width;copy.height=smaller.height;copy.getContext('2d').drawImage(smaller,0,0);result=await new Promise(r=>copy.toBlob(r,'image/jpeg',.72));if(!result)break;}}
        if(!result||result.size>409600)throw Error('Fotoğraf çok büyük. Kırpıp tekrar dene.');
        return result;
      }
      panel.onclick=async e=>{
        const act=e.target.closest('[data-photo]')?.dataset.photo;if(!act)return;
        if(act==='back'||act==='stop'){
          if(dc?.readyState==='open'&&!relayId)control('close');end();return;
        }
        if(busy)return;
        if(act==='camera'||act==='gallery'){
          if(legacyPicker){notice(act==='camera'?'Kamera uygulamasından fotoğraf çekip kopyalayarak buraya dön.':'Fotoğrafı kopyalayıp aşağıdaki alana yapıştır.');pasteArea?.focus();return;}
          try{panel.querySelector('[data-input="'+act+'"]').click();}catch{notice('Fotoğraf seçici açılamadı. Tarayıcıdan tekrar dene.');}
          return;
        }
        if(act==='crop'||act==='pen'){changeMode(act);return;}
        if(act==='rotate'){
          restore();const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;copy.getContext('2d').drawImage(canvas,0,0);
          canvas.width=copy.height;canvas.height=copy.width;ctx.translate(canvas.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(copy,0,0);ctx.setTransform(1,0,0,1,0,0);mode='';buttons();return;
        }
        if(['plus','minus','fit'].includes(act)){control(act);return;}
        if(act==='send'&&ready){
          restore();mode='';busy=true;buttons();notice('Fotoğraf sıkıştırılıyor ve tahtaya gönderiliyor…');
          try{const blob=await compress();if(!panel.isConnected)return;await send(blob,panel);if(!panel.isConnected)return;shown=true;notice('✓ Fotoğraf tahtada açık.');}
          catch(err){notice(err.message||'Fotoğraf gönderilemedi.');}
          finally{busy=false;buttons();}
        }
      };
      buttons();
    }
    // Uses existing session polls as the authorization heartbeat. No additional idle polling.
    function stale(){if(Date.now()-lastRead>30000){if(pc)closePeer();if(boardSide&&relayId){relayId='';relayShown=false;removeView();}}}
    window.addEventListener('pagehide',()=>{closePeer();},{once:true});
    function routeClose(){if(boardSide&&relayId){const id=relayId;relayId='';relayShown=false;void relayClose(id);}removeView();}
    return {open,signal,end,stale,removeView:routeClose};
  }

  function phone(root,id,token,end) {
    const photo=photoLink(id,token,false);
    document.body.classList.add('remote');
    document.querySelector('.pp-brand small').textContent='Tahta Kumandası';
    const badge=document.querySelector('.pp-back');
    badge.removeAttribute('href');
    let state=null,selected='castle',grade=7,unit=3,busy=false,closed=false,online=false,last='',timer;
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
      html=button('photo','📷 Fotoğraf yansıt','dm-photo-entry')+html;
      html+=button('end','Oturumu Bitir','end');
      if(html!==last){root.innerHTML=html;last=html;}
      for(const el of root.querySelectorAll('[data-act]')){
        const a=el.dataset.act;
        el.disabled=a!=='end'&&(pending||a==='open'&&!unit||a==='prev'&&t.page<=1||a==='next'&&t.page>=10);
      }
    }
    function stop(message){photo.end();closed=true;clearTimeout(timer);sessionStorage.removeItem('dm_remote_id');document.body.classList.remove('remote');root.textContent=message;badge.textContent='Uygulamaya Dön';badge.href='../';}
    async function read(){
      if(closed)return;
      clearTimeout(timer);
      try{const s=await call(id,token,'read');if(closed)return;if(s.ended){stop('Tahta oturumu sona erdi.');return;}void photo.signal(s.photoSignal,s.photoRelay);if(!state||s.seq>state.seq||s.seq===state.seq&&s.seen>=state.seen)state=s;online=true;}
      catch{online=false;photo.stale();}
      if(!closed){render();timer=setTimeout(read,document.hidden?6000:1500);}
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
      if(a==='photo'){if(online&&state?.recent)photo.open();return;}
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
    const photo=photoLink(session.pairingId,session.teacherToken,true);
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
        if(s.ended){disposed=true;photo.end();close();closeNative();location.replace('../tahta/?durum=oturum-bitti');return;}
        void photo.signal(s.photoSignal,s.photoRelay);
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
            if(applied!==-1)photo.removeView();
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
      }catch{photo.stale();}
      if(!disposed)setTimeout(poll,document.hidden?5000:1200);
    }
    void poll();
  }
  window.dmBoardRemote={phone,board};
})();
