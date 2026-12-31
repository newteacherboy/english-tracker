// Student duel selection only. Existing launchers own access and matchmaking.
(()=>{'use strict';
function duelReady(game,random=false){
 if(document.querySelector('dialog.dm-duel-ready'))return;
 const panel=document.createElement('dialog');
 panel.className='dm-duel-ready';
 panel.setAttribute('aria-labelledby','dmReadyTitle');
 panel.innerHTML='<button type="button" aria-label="Kapat" class="dr-close">×</button><div class="dr-stage" aria-hidden="true">'+(window.dmStudentIntroPapi?.('havali')||'')+'</div><div class="dr-content"><small></small><h2 id="dmReadyTitle"></h2><p>10 saniyede rakip bulunamazsa Papi ile oynarsın.</p><button class="dr-live" type="button">Rakip ara</button><button class="dr-papi" type="button">Hemen Papi ile oyna</button></div>';
 panel.querySelector('small').textContent=random?'Rastgele seçildi':'Düelloya hazır mısın?';
 panel.querySelector('h2').textContent=game.label;
 const n=['live','race','sapan','sentence-race','snow','fish','gallop','kafa'].indexOf(game.id);
 if(n>=0){
 const info=document.createElement('div');info.className='dm-mode-info';info.textContent=['Doğru cevapla rakibinin canını azalt. Son sorularda denge değişebilir.','Doğru kelimeyi seç, arabanı hızlandır ve bitiş çizgisine ulaş.','Doğru hedefe atış yap. Beş soruda en yüksek puanı topla.','Cümleyi doğru tamamla, pistte hız kazan.','Doğru cevapla kartopu fırlat. Üç hatadan önce öne geç.','Doğru kelimeyi yakala. Üç hata yapmadan puanlarını topla.','Doğru kelimeyi seçerek atını hızlandır. Üç hatada tur biter.','Doğru yanıtlarla gol fırsatı yakala. Süre dolmadan öne geç.'][n];
 panel.querySelector('h2').after(info);
 info.insertAdjacentHTML('afterend','<div class="dm-ready-strip"><b>1’e 1</b><b>Canlı eşleşme</b><b>Papi ile pratik</b></div>');
 const orb=document.createElement('i');orb.className='dm-pick-art';orb.style.setProperty('--pos',n*100/7+'%');panel.querySelector('.dr-stage').append(orb)
 }
 const invite=document.createElement('button');invite.type='button';invite.className='dm-ready-friend';invite.textContent='Arkadaşına meydan oku ›';invite.onclick=()=>run(()=>{const anchor=document.querySelector('#dmDuelHome [data-duel="friend"]');if(window.dmWordRace?.choose)window.dmWordRace.choose('friend',anchor,game.id==='live'?'duel':game.id);else anchor?.click()});panel.querySelector('.dr-content').append(invite);
 const modes={live:'classic','sentence-race':'race',snow:'snow',fish:'fish',gallop:'gallop',kafa:'kafa'};
 const bot=game.id==='sapan'&&window.dmSapanDuel?.startPapi?()=>window.dmSapanDuel.startPapi():
  Object.hasOwn(modes,game.id)&&window.dmLiveDuel?.startPapi?()=>{window.dmLiveDuel.startPapi({mode:modes[game.id]})}:null;
 const alt=panel.querySelector('.dr-papi');
 alt.hidden=!bot;
 function run(fn){if(!panel.open)return;panel.close();fn()}
 if(bot)alt.onclick=()=>run(bot);
 panel.querySelector('.dr-live').onclick=()=>run(()=>window.dmDuelShelf.launch(game.id));
 panel.querySelector('.dr-close').onclick=()=>panel.close();
 panel.onclick=e=>{if(e.target===panel&&e.clientY<panel.getBoundingClientRect().top)panel.close()};
 panel.onclose=()=>panel.remove();
 document.body.append(panel);
 panel.showModal();
}

let previous='';
document.addEventListener('click',event=>{
 const target=event.target.closest?.('#dmDuelHome .dm-dv3-inline-grid button[data-pick],#dmDuelHome button[data-duel="random-live"]');
 if(!target||target.disabled||event.defaultPrevented||!window.dmDuelShelf?.catalog||!window.HTMLDialogElement?.prototype.showModal)return;
 const random=target.dataset.duel==='random-live';
 const games=window.dmDuelShelf.catalog();
 let selected=games.find(g=>g.id===target.dataset.pick);
 if(random){
  const available=games.filter(g=>g.id==='race'?window.dmWordRace?.start:g.id==='sapan'?window.dmSapanDuel?.start:window.dmLiveDuel?.startLive);
  const pool=available.length>1?available.filter(g=>g.id!==previous):available;
  selected=pool[Math.floor(Math.random()*pool.length)];
  if(selected)previous=selected.id;
 }
 if(!selected)return;
 duelReady(selected,random);
 event.preventDefault();
 event.stopPropagation();
},true);
})();
