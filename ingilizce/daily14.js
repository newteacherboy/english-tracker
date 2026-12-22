(()=>{
'use strict';
if(window.dmChest14Installed)return;window.dmChest14Installed=true;
const css=":host{font:900 16px Nunito,system-ui;color:#354771}*{box-sizing:border-box}button{font:inherit;background:none;border:none;cursor:pointer;color:inherit}svg{display:block;width:100%;overflow:visible}.ready b{display:block;animation:wiggle 2.4s infinite;transform-origin:50% 90%;filter:drop-shadow(0 0 7px #ffd837bb)}.ready b:after,.ready b:before{content:\"✦\";color:#ffdc22;text-shadow:0 1px 2px #f80;position:absolute;top:0;right:0;font-size:24px;animation:shine 1s infinite alternate}.ready b:before{left:-8px;right:auto;top:25%;animation-delay:-1s}\ndialog{padding:0;border:0;color:white;text-align:center}dialog::backdrop{background:#120837ad}#board,#win{width:100%;height:100%;max-width:none;max-height:none;margin:0;background:radial-gradient(circle at 50% 10%,#7548de,#30227b 46%,#150f41);overscroll-behavior:contain}#board[open],#win[open]{display:flex;overflow:auto}#board:before,#win:before{content:\"\";position:fixed;inset:0;pointer-events:none;background:radial-gradient(2px 2px at 10% 30%,#fff9,transparent),radial-gradient(3px 3px at 75% 16%,#8bf8ff9c,transparent),radial-gradient(1px 1px at 40% 69%,white,transparent);background-size:149px 137px,211px 179px,95px 112px}.inside{position:relative;width:min(95%,960px);margin:auto;padding:24px 0;animation:enter .35s}.close{background:#ffffff25;position:absolute;right:16px;top:16px;width:44px;height:44px;font:32px/1 system-ui;border-radius:50%;z-index:4}.hero{gap:22px;margin-bottom:3vh;text-align:left}.big{width:min(18vh,160px);cursor:pointer}.hero small{letter-spacing:3px;color:#ffe67c}h1{font-size:clamp(32px,5vw,60px);margin:0;line-height:1.12;letter-spacing:-1px;text-shadow:0 4px #311373}.progress{gap:10px;margin-top:10px}progress{width:100%;height:14px;appearance:none;border:none;background:#180f4a;border-radius:22px;overflow:hidden}progress::-webkit-progress-bar{background:#180f4a}progress::-webkit-progress-value{background:linear-gradient(#9afcb7,#12d8ac);border-radius:12px}\n.grid{display:grid;grid-template-columns:repeat(7,1fr);gap:18px 12px}.tile{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 0;background:linear-gradient(#6355be,#473e9d);border-radius:20px;border:2px solid #9983ee;box-shadow:0 6px #261957,inset 0 3px #ffffff17;transition:translate .2s}.tile:hover{translate:0 -3px}.tile svg{height:clamp(45px,8vh,87px);width:90%}.tile strong{font-size:20px}.tile small{color:#e0deff}.k1{background:linear-gradient(#1168ba,#123c96);border-color:#47dff3}.k2{background:linear-gradient(#aa42e0,#6a22b2);border-color:#ffce48}.tile.now{background:linear-gradient(#fff39c,#ffb235);color:#702d14;border:3px solid #fff7d0;box-shadow:0 6px #eb681a,0 0 27px #ffca3988}.now small{color:inherit}.now svg{animation:float 2s infinite}.past{background:#233279;border-color:#31ceb5}.past i{position:absolute;right:-3px;bottom:-3px;background:#0cc192;border-radius:50%;width:25px;font-style:normal}.summary{gap:16px;margin:3vh auto 12px;font-size:21px;flex-wrap:wrap}.summary svg,.prize svg{width:32px;margin-right:6px}.action{background:linear-gradient(#ffe87c,#ffc22f);padding:14px 38px;border-radius:21px;color:#642a13;font-size:21px;min-width:min(82vw,300px);box-shadow:inset 0 3px #fff8b1,0 6px #dc6311,0 12px 25px #16032247}.demo{margin:26px auto 0;gap:8px;color:#ddd4ff;font-size:14px}.demo button,.demo select{background:#ffffff1a;border-radius:12px;padding:9px;font-size:14px}option{color:#291054}#note{border-radius:28px;background:#392587;padding:35px 18px;width:min(92vw,420px)}#note .action{min-width:180px}\n#win[open]{overflow:hidden;background:radial-gradient(circle,#b763fc,#4921ab 51%,#150b43)}.celebrate{margin:auto;position:relative;z-index:1}.opening{width:min(65vw,37vh,340px);margin:8vh auto 0;position:relative;animation:shake .72s both}.lid{transform-origin:80px 65px}.opening .lid{animation:open .48s .7s both}.light,.pop{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:45%}.light{box-shadow:0 0 75px 48px #ffed72;height:12%;background:white;border-radius:100%;animation:flash 1s .72s both}.pop{animation:lift .95s .74s both;filter:drop-shadow(0 0 20px gold)}.prize{font-size:clamp(25px,4vh,40px);margin:0 auto 24px;color:#fff197}.prize,.celebrate h1,.celebrate button{animation:enter .5s 1.35s both}.celebrate button{animation-delay:1.65s}.rays{position:absolute;inset:-100vmax;background:repeating-conic-gradient(#fff2 0 8deg,transparent 8deg 20deg);animation:spin 32s linear infinite}#win i{position:absolute;top:50%;left:50%;width:10px;height:17px;animation:burst 2s var(--d) both;pointer-events:none}\n@keyframes burst{0%{opacity:0}5%{opacity:1}38%{transform:translate(var(--x),var(--y)) rotate(400deg)}100%{transform:translate(var(--x),60vh) rotate(900deg);opacity:0}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes wiggle{0%,55%,100%{transform:none}63%,83%{transform:rotate(8deg)}73%,91%{transform:rotate(-7deg) translateY(-6px)}}@keyframes shine{from{scale:.3;opacity:.2}to{scale:1.2}}@keyframes float{50%{translate:0 -7px}}@keyframes enter{from{opacity:0;transform:translateY(22px) scale(.8)}}@keyframes shake{15%,45%,75%{rotate:-7deg}30%,60%,90%{rotate:7deg}}@keyframes open{to{transform:translateY(-42px) rotate(-9deg) scaleY(.66)}}@keyframes flash{0%,100%{opacity:0}20%{opacity:1;scale:1.6}}@keyframes lift{from{opacity:0;translate:0 0;scale:.2}65%{translate:0 -145%;scale:1.22}to{translate:0 -116%}}\n@media(max-width:700px){header{padding:12px 3%}#wallet{font-size:14px;gap:6px}#wallet svg{width:21px}#wallet span{gap:1px}.tools{padding:8px;gap:0;justify-content:space-between;flex-wrap:wrap}.place{order:-1;flex:0 0 100%;border:0;padding:0 6px 5px;font-size:19px;display:flex;justify-content:space-between;align-items:center}.tools button{font-size:14px}.tools b{width:39px}#box b{width:58px;margin:-8px auto -3px}#guide div{font-size:14px;left:80%;padding:9px;white-space:normal;width:100px}#guide{bottom:31%}.grid{grid-template-columns:repeat(4,1fr);gap:11px 7px}.k1,.k2{grid-column:span 2;display:grid;grid-template-columns:50% 50%;gap:0}.k1 svg,.k2 svg{grid-row:1/3;grid-column:1}.tile{padding:5px 0;gap:0;border-radius:15px}.tile svg{height:clamp(34px,6vh,58px)}.tile strong{font-size:16px}.tile small{font-size:14px}.hero{gap:10px;justify-content:flex-start;margin:0 0 15px 2%}.big{width:21vw}.hero h1{font-size:7vw}.hero small{font-size:12px}.close{right:9px;top:10px;width:36px;height:36px}.summary{font-size:17px;margin:18px auto 9px;gap:9px}.inside{padding:14px 0}.action{padding:10px 20px}.demo{margin-top:20px}.progress{margin:3px 0}.celebrate h1{font-size:30px}}\n@media(max-height:570px){#guide{width:17vh}.path{top:59%}.hero{margin-bottom:10px}.inside{padding:10px 0}.tile{padding:4px}.hero h1{font-size:26px}.opening{width:29vh}.celebrate h1{font-size:26px}.prize{margin-bottom:10px;font-size:20px}}\n@media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important}#win i{display:none}}\ndialog{font:900 16px Nunito,system-ui}button:active{scale:.96}button:disabled{opacity:.65}.tile img{height:clamp(45px,8vh,87px);max-width:95%;object-fit:contain}.tile strong{font-size:clamp(13px,1.3vw,17px)}.tile small{font-size:14px}.action{margin:4px auto 12px}h1{font-weight:1000}.summary{margin:18px auto 9px}.help{font-size:15px;color:#e4dfff;max-width:550px;margin:12px auto;padding:0 10px}.pop img,.slot img{width:100%}.pop,.light{animation-delay:1.64s}.opening{animation-duration:1.6s}.opening .lid{animation-delay:1.55s}.celebrate h1,.prize,.celebrate button{animation-delay:2.1s}.celebrate h1{font-size:clamp(24px,5vh,52px)}.prize{font-size:clamp(18px,3.4vh,31px);margin:0 auto 16px}.prize span{gap:6px}.prize img{width:35px}.opening{width:min(56vw,32vh,320px);margin-top:9vh}.slot{width:min(25vw,16vh);position:absolute;top:22%;left:50%;translate:-50% -50%;filter:drop-shadow(0 3px 12px #ffca00);animation:fade 1.55s both}.slot svg{width:100%}@keyframes fade{0%,100%{opacity:0}10%,93%{opacity:1}}.remind{margin:auto;max-width:530px;padding:26px 15px;animation:enter .4s}.remind img{width:min(42vw,25vh);animation:float 2s infinite}.remind p{line-height:1.5}.sub{display:block;margin:5px auto;padding:12px 20px;background:#fff2;border-radius:18px}.choices{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-height:47vh;overflow:auto}.choices button{border-radius:12px;background:#ffffff33}.choices img{width:100%}.choices .sel{background:gold}#note{width:min(95vw,480px);max-height:95dvh}.close{z-index:9}.hero{padding-right:25px}.inside{padding-top:max(20px,env(safe-area-inset-top));padding-bottom:max(20px,env(safe-area-inset-bottom))}.close{top:max(12px,env(safe-area-inset-top))}.remind h1{font-size:clamp(26px,5vh,46px)}\n@media(max-width:700px){.tile img{height:clamp(34px,6vh,58px)}.tile strong{font-size:12px}.hero h1{font-size:6.6vw}.hero{padding-right:38px}.k1,.k2{grid-template-columns:43% 57%}.inside{width:94%}}@media(max-height:510px){.opening{width:22vh;margin-top:7vh}.celebrate h1{font-size:20px}.prize{margin-bottom:3px;font-size:16px}.prize svg,.prize img{width:21px}.action{padding:9px}.remind img{width:15vh}}\n";
const $=s=>root.getElementById(s), svg=(body,v='0 0 100 100')=>'<svg aria-hidden="true" viewBox="'+v+'">'+body+'</svg>', star='M50 6 64 34 95 39 72 61 77 92 50 77 22 92 28 61 5 39 36 34Z'
function chest(k=0){
const [a,b,c]=[['#ff7355','#d82b43','#8c1d48'],['#3af9ed','#1086dc','#3149ac'],['#fa8cff','#a53be6','#6427b7']][k]
return svg(`<ellipse cx="80" cy="123" rx="66" ry="9" fill="#40142e" opacity=".2"/><g stroke-linejoin="round" stroke="#662338" stroke-width="4">
<rect x="15" y="56" width="130" height="65" rx="14" fill="#ed8221"/><rect x="19" y="56" width="122" height="59" rx="11" fill="#ffdf4b" stroke="none"/><rect x="27" y="65" width="106" height="43" rx="5" fill="${c}" stroke="none"/><path d="M28 78H132V99H28Z" fill="${b}" stroke="none"/><path d="M36 72V110M124 72V110" stroke="#ffcb37" stroke-width="11"/><path fill="#56213c" d="M14 63Q80 43 146 63V73H14Z"/>
<g class="lid"><path d="M11 65V47Q11 14 45 14H115Q149 14 149 47V65Z" fill="#ff9c18"/><path d="M15 57V46Q15 18 46 18H114Q145 18 145 46V57Z" fill="#ffe75a" stroke="none"/><path d="M25 52V43Q25 26 45 26H115Q135 26 135 43V52Z" fill="${b}" stroke="none"/><path d="M28 41Q30 26 45 26H115Q130 26 132 41Z" fill="${a}" stroke="none"/><path d="M39 57Q39 24 53 21M121 57Q121 24 107 21" stroke-width="12" stroke="#ffda38" fill="none"/><path d="M25 28Q30 21 46 21H96M19 58H58" stroke-width="5" stroke-linecap="round" stroke="#fff6b0"/>
<rect x="59" y="49" width="42" height="41" rx="12" fill="#f99917"/><rect x="62" y="51" width="36" height="32" rx="10" fill="#ffea53" stroke="none"/><path d="${star}" transform="translate(65 52) scale(.3)" fill="${b}" stroke="none"/></g></g>`,'0 0 160 140')}
const icons=[
svg('<circle cx="50" cy="54" r="43" fill="#ce6016"/><circle cx="50" cy="47" r="42" fill="#ffdf35" stroke="#ffae0a" stroke-width="4"/><circle cx="50" cy="47" r="32" fill="#ffb51b" stroke="#fff48c" stroke-width="4"/><path fill="#fff581" d="'+star+'" transform="translate(20 16) scale(.6)"/>'),
svg('<path d="M57 8 16 56H44L37 93 86 39H56Z" stroke="#098781" stroke-width="12" stroke-linejoin="round" fill="#31f7cb"/><path d="M56 8 16 52H44L37 88 86 35H55Z" stroke="#9dfff0" stroke-width="5" stroke-linejoin="round" fill="#22ecc7"/>'),
svg('<path d="'+star+'" fill="#af62ff" stroke="#682bd2" stroke-width="9" stroke-linejoin="round"/><text x="50" y="62" fill="white" text-anchor="middle" font-size="32">XP</text>'),
svg('<path d="M9 37 28 12H72L91 37 50 89Z" stroke="#175fd8" stroke-width="9" fill="#2797ff" stroke-linejoin="round"/><path fill="#69eeff" d="M9 37 28 12H72L91 37Z"/><path fill="#c8ffff" d="M29 37 50 12 71 37Z"/><path fill="#51d4ff" d="M29 37H71L50 89Z"/>')]
const wing='<path fill="#029aae" d="M-66 14C-100 44-148 6-160-21Q-168-42-148-34L-97-13Z"/><path fill="#16d4c5" d="M-63 21C-115 36-158-23-163-50Q-167-72-144-58Q-112-35-83-41Z"/><path fill="#5df2da" d="M-162-47Q-166-72-144-58Q-112-35-83-41L-91-27Q-134-32-162-47"/>'
function papi(mood=''){return `<svg class="bird ${mood}" viewBox="-185 -170 370 340" overflow="visible">
<defs><linearGradient id="body" x2="0" y2="1"><stop stop-color="#40e6cd"/><stop offset=".6" stop-color="#04c6be"/><stop offset="1" stop-color="#0096ab"/></linearGradient><linearGradient id="bill" x2="0" y2="1"><stop stop-color="#ffe458"/><stop offset="1" stop-color="#ff9822"/></linearGradient></defs>
<g class="fly"><g class="left">${wing}</g><g transform="scale(-1 1)"><g class="right">${wing}</g></g>
<g class="feet" fill="#ffad24" stroke="#e98420" stroke-width="4"><rect x="-59" y="94" width="43" height="36" rx="18" transform="rotate(-14 -40 110)"/><rect x="16" y="94" width="43" height="36" rx="18" transform="rotate(14 40 110)"/></g>
<path d="M-86 9Q-87-59 0-59T86 9L80 61C75 147-75 147-80 61Z" fill="url(#body)"/>
<ellipse cy="65" rx="57" ry="46" fill="#82f5d8"/><path fill="#ffa723" d="M-62 30Q0 87 62 30L60 43Q0 102-60 43Z"/><circle cy="72" r="23" fill="#ffb021" stroke="#ffe964" stroke-width="6"/><path fill="white" d="M-3 56L-13 75H-2L-6 89L14 67H3L8 56Z"/>
<g class="head"><g class="crest"><path d="M-20-82Q-78-154-22-124L-10-115Q-10-179 13-150Q25-141 12-115Q60-153 43-119L16-79Z" fill="#5126ba"/><path d="M-8-134Q2-170 13-145L7-114Z" fill="#b898ff"/></g>
<path fill="url(#body)" d="M-103 1C-103-75-54-101 0-101S103-75 103 1C103 88-103 88-103 1"/>
<path d="M-72-54Q-55-78-22-82" stroke="#87ffe3" fill="none" stroke-width="9" stroke-linecap="round"/>
<path fill="#66f2d7" d="M0-33C-86-102-126 46-33 46H33C126 46 86-102 0-33"/>
${[1,-1].map(s=>`<g transform="scale(${s} 1)"><ellipse cx="-70" cy="22" rx="13" ry="7" fill="#ff9698"/><path d="M-61-51Q-46-63-30-56" fill="none" stroke="#253054" stroke-width="8" stroke-linecap="round"/><g class="eye"><ellipse cx="-36" cy="-4" rx="32" ry="36" fill="white"/><ellipse cx="-30" cy="-2" rx="21" ry="26" fill="#192349"/><circle cx="-36" cy="-13" r="8" fill="white"/><circle cx="-23" cy="6" r="4" fill="#b5eaff"/></g></g>`).join('')}
<g class="mouth"><path d="M-25 20Q0 88 25 20Z" fill="#fc8126"/><path d="M-19 22Q0 74 19 22" fill="#591d49"/><path d="M-11 41Q0 30 11 41Q0 55-11 41" fill="#ff6975"/></g><path d="M-28 19C-28-3 28-3 28 19Q0 30-28 19" fill="url(#bill)"/><path stroke="#fff6a4" stroke-width="5" stroke-linecap="round" d="M-13 12L-7 10"/></g></g></svg>`}

let audio,muted=localStorage.getItem('dm.chest.muted')==='1',clock
function unlock(){
 if(muted)return
 try{const A=window.AudioContext||window.webkitAudioContext
 if(!audio||audio.state==='closed')audio=new A()
 audio.resume().catch(()=>{})}catch{}
}
function tone(hz,t,d,vol,shape='sine'){
 if(!audio||muted)return
 try{const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+t
 o.type=shape;o.frequency.value=hz;g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.0001,at+d)
 o.connect(g);g.connect(audio.destination);o.start(at);o.stop(at+d+.02)}catch{}
}
function fanfare(){
 const short=matchMedia('(prefers-reduced-motion: reduce)').matches
 if(!short)for(let j=0;j<14;j++)tone(310*2**(j/10),.11*j,.085,.045,'triangle')
 let at=short?0:1.58
 tone(147,at,.28,.10,'triangle')
 ;[523.25,659.26,784,1046.5,...(data.prizes.bonus||kind(data.day)?[1318.5,1568]:[])].forEach((hz,j)=>{tone(hz,at+j*.094,.68,.076);tone(hz*2,at+j*.094,.36,.017)})
}
const speaker=()=>svg('<path d="M16 37H33L55 18V82L33 63H16Z" fill="white"/><path d="'+(muted?'M67 39L88 61M67 61L88 39':'M66 35Q80 50 66 65M76 22Q100 50 76 78')+'" fill="none" stroke="white" stroke-width="7" stroke-linecap="round"/>')
function remaining(){
 const secs=Math.max(0,Math.ceil(((data.localDay+1)*86400000-10800000-Date.now())/1000))
 return [Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(x=>String(x).padStart(2,'0')).join(':')
}
function timer(){
 clearInterval(clock)
 clock=setInterval(()=>{if(!data||!$('board').open){clearInterval(clock);return}
 root.querySelectorAll('.clock14').forEach(x=>x.textContent=remaining())},1000)
}
function gems(){
 return '<div class="stones">'+Array.from({length:19},(_,i)=>'<em style="left:'+i*5+'%;bottom:'+((i*7)%4*6-11)+'%;transform:rotate('+((i%5)*11-20)+'deg);background:'+['#00b9fb','#079dea','#42d5ff','#0081d8'][i%4]+'"></em>').join('')+'</div>'
}
const lock=svg('<path fill="none" stroke="currentColor" stroke-width="11" d="M29 48V34a21 21 0 0 1 42 0V48"/><rect x="16" y="42" width="68" height="49" rx="11" fill="currentColor"/>')
function panel(){
 const n=data.day,done=data.taken,got=n-!done,board=$('board')
 const rows=types.slice(0,14).map((t,i)=>{
 const j=i+1,past=j<=got,now=j===n&&!done,next=done&&j===n+1
 const label=j===7?'Süper Sandık':j===14?'Efsane Sandık':labels[t]
 return '<button class="step14 '+(now?'current':past?'collected':'waiting')+'" data-act="day" data-n="'+j+'"><span class="dot">'+(past?'✓':'')+'</span><span class="token14">'+(kind(j)?chest(kind(j)):icons[t])+'</span><span class="name14"><small>'+(now?'BUGÜN':next?'YARIN':j+'. GÜN')+'</small>'+label+'</span><span class="status14">'+(now?'<b>Aç</b>':past?'Alındı':lock+(next?'<span class="clock14">'+remaining()+'</span>':''))+'</span></button>'
 }).join('')
 board.innerHTML='<header class="sky14">'+exit+'<button data-act="sound" class="sound14" aria-label="Sandık sesi" aria-pressed="'+!muted+'">'+speaker()+'</button><h1>Günlük Ödüller</h1><div class="series14">'+n+'. GÜN <span>/ 14</span></div><div class="trio14"><div>'+chest(2)+'</div><div>'+chest(1)+'</div><div>'+chest()+'</div>'+gems()+'</div></header><section class="track14"><div class="trail14">'+rows+'</div><p class="help">Bir gün ara verirsen kaldığın yerden devam edersin. 14. günden sonra yeni seri başlar.</p></section><footer class="foot14">'+(data.tickets?'<button class="sub" data-act="choose">Ücretsiz Papi seç</button>':'')+(done?'<button class="link14" data-act="receipt">Bugünkü ödülümü gör</button><button class="action" data-act="close">Parkura dön</button>':'<button class="action" data-act="claim">Sandığı aç</button>')+'</footer>'
 board.tabIndex=-1;board.autofocus=true;if(!board.open)board.showModal();board.focus({preventScroll:true})
 const list=board.querySelector('.track14'),active=list.querySelector('[data-n="'+n+'"]')
 list.scrollTop=Math.max(0,active.offsetTop-active.offsetHeight*.55)
 timer()
}
function win(){let n=data.day;$('win').innerHTML=`<div class="slot"></div><div class="rays"></div><div class="celebrate"><h1>${data.prizes.bonus?'Nadir bonus!':n===14?'Seri tamamlandı!':n===7?'Süper sandık!':'Harikasın!'}</h1><div class="opening">${chest(kind(n))}<div class="light"></div><div class="pop">${icons[types[data.prizes.ids[0]-1]]}</div></div><div class="prize">${receipt()}</div><button class="action" data-act="next" disabled>Devam et</button></div>`+Array.from({length:70},(_,i)=>`<i style="--x:${Math.random()*108-54}vw;--y:${-30-Math.random()*55}vh;--d:${1.6+Math.random()*.35}s;background:${['#ff5679','#ffde48','#56fcea','#e896ff'][i%4]}"></i>`).join('')
 const dlg=$('win');dlg.style.overflow='hidden';dlg.showModal();fanfare()
 const slot=dlg.querySelector('.slot'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let i=0
 if(!reduce)rolling=setInterval(()=>{slot.innerHTML=icons[[0,2,1,3,0,1,5,4,2,0][i++%(n===7?6:10)]];if(i>=19)clearInterval(rolling)},80)
 guide=setTimeout(()=>{clearInterval(rolling);slot.remove();const b=dlg.querySelector('[data-act=next]');if(b)b.disabled=false},reduce?0:2200)
}
icons[3]=svg('<g fill="#addcff" stroke="#3150bd" stroke-width="4"><path d="M17 9 85 72 75 82 10 22Z"/><path d="M82 9 14 72 25 82 90 22Z"/></g><path stroke="#ffbc20" stroke-width="10" stroke-linecap="round" d="M10 60 40 87M90 60 60 87"/>')
icons[4]=svg('<path fill="#40cfff" stroke="#1849b1" stroke-width="6" d="M24 25Q50 33 76 25Q93 22 96 74Q92 94 70 69H30Q8 94 4 74Q7 22 24 25Z"/><path stroke="white" stroke-width="8" d="M18 49H40M29 38V60"/><circle cx="69" cy="53" r="6" fill="#ffe449"/><circle cx="80" cy="42" r="6" fill="#ff4981"/>')
icons[5]=papi()
icons[6]=svg('<path d="M8 25 30 45 50 12 70 45 92 25 82 80H18Z" fill="#ffce2b" stroke="#ee8111" stroke-width="6"/><path d="M50 41 61 55 50 68 39 55Z" fill="#a634ff"/>')
const types=[0,1,2,0,3,1,-1,2,0,4,5,2,0,-1,6],labels=['Altın','Enerji','XP','Canlı düello','Premium oyun','Papi avatarı','Premium Pro']
const gifts=['500 altın','5 enerji','600 XP','600 altın','2 ek canlı düello hakkı','5 enerji','','750 XP','1.000 altın','1 gün Premium oyun','1 ücretsiz Papi avatarı','800 XP','1.200 altın','','6 saat Premium Pro']
const kind=n=>n===14?2:n===7?1:0
const owner=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||''),token=()=>localStorage.getItem('ing_token')
const allowed=()=>owner()&&token()&&!window.dmTeacherPortalMode&&!window.dmGuestMode&&!['teacher','dijimedu_demo'].includes(owner().toLowerCase())&&!(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci)
const host=document.createElement('div'),root=host.attachShadow({mode:'open'})
host.id='dmDailyChest14'
root.innerHTML='<style>'+css+"#board[open]{display:flex;flex-direction:column;background:#131f25;overflow:hidden;color:#f6fbff}#board:before{display:none}.sky14{position:relative;flex:none;background:radial-gradient(ellipse at bottom,#bf93ff,#9d6def 77%);padding:calc(env(safe-area-inset-top,0px) + 14px) 0 0;overflow:hidden}.sky14 h1{font-size:21px;letter-spacing:-.4px;text-shadow:none;line-height:42px}.series14{color:#fff172;font-size:17px;letter-spacing:1px}.series14 span{color:white;font-size:14px}\ndialog .close,.sound14{display:grid;place-items:center;position:absolute;left:max(10px,env(safe-area-inset-left));right:auto;top:calc(env(safe-area-inset-top,0px) + 12px);background:none;border-radius:50%;width:44px;height:44px;font:34px/1 system-ui;padding:0;color:white;z-index:4;outline:none;-webkit-tap-highlight-color:transparent}button:focus-visible{outline:2px solid #ffe981!important;outline-offset:-3px}dialog .close:focus:not(:focus-visible){outline:none!important}.sound14{right:max(10px,env(safe-area-inset-right));left:auto;padding:8px}.trio14{position:relative;width:min(83vw,41dvh,430px);aspect-ratio:2.54;margin:5px auto 0}.trio14>div:not(.stones){position:absolute;bottom:3%;width:35%;rotate:-7deg;left:5%}.trio14>div:nth-child(2){right:5%;left:auto;rotate:6deg}.trio14>div:nth-child(3){width:47%;bottom:1%;left:26.5%;rotate:0deg;animation:float 3s infinite}.stones{position:absolute;bottom:-5%;width:100%;height:38%;left:-3%}.stones em{position:absolute;width:11%;aspect-ratio:1.12;clip-path:polygon(19% 7%,81% 0,100% 55%,76% 98%,21% 96%,0 50%)}.stones em:before{content:\"\";position:absolute;background:#ffffff93;inset:13% 40% 54% 21%;border-radius:5px;rotate:-14deg}.track14{overflow:auto;flex:1;min-height:0;overscroll-behavior:contain;position:relative;padding:0 max(14px,4vw) 22px;scrollbar-width:thin}.trail14{max-width:540px;margin:auto;padding:8px 0}.step14{position:relative;width:100%;display:grid;align-items:center;text-align:left;grid-template-columns:26px clamp(54px,17vw,78px) minmax(0,1fr) auto;gap:clamp(8px,3.4vw,19px);min-height:clamp(78px,10.5dvh,100px);padding:6px 0}.step14:before{content:\"\";position:absolute;background:#374751;left:7px;width:12px;top:0;bottom:0}.step14:first-child:before{top:50%}.step14:last-child:before{bottom:50%}.collected:before{background:#9062e6}.dot{position:relative;background:#394953;height:26px;border-radius:50%;text-align:center;line-height:26px}.collected .dot{background:#ac7af8}.current .dot{background:#ffe163;border:5px solid #fff5b8;box-shadow:0 0 0 5px #ffc33735}.current .token14{animation:float 2s infinite}.token14 svg{max-height:65px}.name14{font-size:clamp(15px,4.6vw,21px);line-height:1.18}.name14 small{display:block;font-size:12px;color:#a8b9c4;letter-spacing:1.1px;margin-bottom:4px}.current .name14 small{color:#ffe168}.status14{display:flex;gap:4px;align-items:center;font-size:13px;color:#aabac4}.status14 svg{width:17px}.status14 b{padding:7px 15px;background:#ffdb55;box-shadow:0 3px #da811d;color:#743409;border-radius:13px;font-size:16px}.collected .status14{color:#71e4c6}.foot14{flex:none;padding:6px 12px calc(env(safe-area-inset-bottom,0px) + 8px);border-top:2px solid #29383f}.foot14 button{display:block;margin:4px auto 8px}.foot14 .action{width:min(94%,440px);font-size:18px;padding:12px}.link14{color:#d3baff;font-size:15px;padding:4px}.track14 .help{color:#a2b4be;font-size:14px}#note{background:#22343e;border:2px solid #415661;padding:48px 16px 22px}#note .close{top:3px;left:4px}.choices img{border-radius:50%}.prize span{display:flex;align-items:center;justify-content:center;gap:10px;font-size:clamp(18px,4.9vw,27px)}.prize span svg{width:42px;flex:none;margin:0}.prize{margin:12px auto 20px}\n#win:has(.night14){overflow:auto;background:radial-gradient(ellipse at 50% 25%,#7552dc,#332073 48%,#160e3c 90%)}.night14{width:min(100%,520px);margin:auto;padding:calc(36px + env(safe-area-inset-top)) 15px calc(20px + env(safe-area-inset-bottom));animation:enter .35s both}.night14 h1{font-size:clamp(31px,5dvh,46px);margin:14px 0}.night14 p{font-size:16px;text-wrap:balance;margin:12px auto;color:#ece6ff}.night14>.clock14{font:900 29px Nunito,system-ui;font-variant-numeric:tabular-nums;color:#ffea77;letter-spacing:3px}.badge14{display:inline-block;color:#84ffda;padding:8px 16px;border:1px solid #86ffe053;border-radius:30px;background:#23165388;font-size:13px;letter-spacing:1.2px}.moon14{position:relative;width:min(88vw,43dvh,372px);aspect-ratio:1.35;margin:0 auto 20px}.crescent14{position:absolute;left:27%;top:2%;width:47%;aspect-ratio:1;border-radius:50%;background:linear-gradient(155deg,#fffdd3,#ffc553);box-shadow:0 0 50px #ffe27a80,0 0 0 16px #fff6ae16}.moon14:before,.moon14:after{content:\"✦\";position:absolute;color:#fff9bc;font-size:33px;top:30%;left:9%;text-shadow:57px -54px 0 #ffe37b,200px -31px 0 #fff;animation:shine14 1.7s infinite alternate}.moon14:after{scale:.54;left:18%;top:53%;animation-delay:-1s}.cloud14{position:absolute;bottom:5%;left:11%;width:76%;height:21%;border-radius:100px;background:linear-gradient(white,#c4caff);box-shadow:0 8px #9984e8}.cloud14:after,.cloud14:before{content:\"\";position:absolute;bottom:18%;width:31%;aspect-ratio:1;border-radius:50%;background:linear-gradient(#fff 45%,#d9dfff)}.cloud14:before{left:8%}.cloud14:after{right:12%}.pal14{position:absolute;left:11%;top:2%;width:69%;z-index:2;animation:float 2.8s infinite}.tomBox{position:absolute;right:10%;bottom:7%;width:32%;z-index:3;rotate:9deg;filter:drop-shadow(0 5px 2px #29176735)}.pal14 .left,.pal14 .right{transform-origin:-75px 0;animation:flap14 .74s alternate infinite}.bird .eye{animation:blink14 3.1s infinite;transform-origin:0 -4px}@keyframes blink14{0%,44%,49%,100%{transform:scaleY(1)}47%{transform:scaleY(.08)}}@keyframes flap14{from{transform:rotate(-17deg)}to{transform:rotate(15deg)}}@keyframes shine14{to{opacity:.32;transform:scale(.65)}}@media(max-height:560px){.sky14{padding-top:env(safe-area-inset-top)}.trio14{display:none}.series14{padding-bottom:6px}.foot14{display:flex;flex-wrap:wrap;align-items:center}.foot14 button{min-width:0;max-width:48%;font-size:14px!important;padding:6px!important}.night14{padding-top:40px}.moon14{display:none}}@media(prefers-reduced-motion:reduce){.night14 *,.trio14 *,.current .token14{animation:none!important}}"+'</style><dialog id="board" aria-label="Günlük Sandık"></dialog><dialog id="win" aria-label="Sandık ödülü"></dialog><dialog id="note"></dialog>'
document.body.append(host)
let data,who='',key='',busy=false,seq=0,rolling,guide,choice=0
const exit='<button class="close" data-act="close" aria-label="Kapat">×</button>'
const valid=()=>allowed()&&owner()===who&&key===token()
function reset(){clearInterval(clock);seq++;busy=false;data=null;key=who='';clearInterval(rolling);clearTimeout(guide);root.querySelectorAll('dialog[open]').forEach(d=>d.close())}
async function rpc(op='read',n=0){
 const stamp=seq
 if(!valid())throw Error()
 if(op!=='read')await window.dmMemberSaveReady?.(who)
 if(stamp!==seq||!valid())throw Error()
 const result=await window.supabaseClient.rpc('dm_daily_chest14',{p_token:key,p_op:op,p_choice:n})
 if(stamp!==seq||!valid()||result.error||!result.data?.day)throw Error()
 data=result.data;data.localDay=localDay()
 try{if(data.yo)window.dmApplyRewardState?.(data.yo,who)
 if(data.energy!=null){window.genelEnerjiKalan=data.energy;window.headerEnerjiGoster?.(data.energy,data.max)}}catch{}
 paintButtons()
}
function note(msg){$('note').innerHTML=exit+'<div>'+msg+'</div><button data-act="close" class="action">Tamam</button>';$('note').querySelector('.action').autofocus=true;if(!$('note').open)$('note').showModal()}
const receipt=()=>[...data.prizes.ids,...(data.prizes.bonus?[15]:[])].map(j=>'<span>'+icons[types[j-1]]+gifts[j-1]+'</span>').join('')
function choose(){
 choice=0
 let items=''
 for(let i=1;i<=30;i++)if(!data.owned?.includes('gold-'+i))items+='<button data-act="pick" data-n="'+i+'"><img src="avatar-assets/papi/gold-'+i+'.webp" alt="Papi '+i+'"></button>'
 if(!items)return note('Tüm bu Papiler zaten senin. Hakkın saklı kalacak.')
 $('note').innerHTML=exit+'<h2>Ücretsiz Papi seç</h2><div class="choices">'+items+'</div><button class="action" data-act="redeem" disabled>Ücretsiz al</button>'
 $('note').showModal()
}
let service,kindPush,platform
try{
 const C=window.Capacitor
 if(C?.isNativePlatform?.()){
 platform=C.getPlatform()
 kindPush=['PushNotifications','LocalNotifications'].find(k=>C.isPluginAvailable(k))
 if(kindPush)service=C.Plugins?.[kindPush]||C.registerPlugin(kindPush)
 }
}catch{}
async function permission(ask=false){
 let area=$('permission')
 if(!area)return
 try{
 let status
 if(service){
 const field=kindPush==='PushNotifications'?'receive':'display'
 status=(await service.checkPermissions())[field]
 if(ask&&/^prompt/.test(status))status=(await service.requestPermissions())[field]
 }else if(!platform&&'Notification' in window)status=ask&&Notification.permission==='default'?await Notification.requestPermission():Notification.permission
 if(!status)return
 if(status==='granted'){
 area.textContent=ask?'Bildirimler açık!':''
 if(ask){if(kindPush==='PushNotifications')await window.dmAndroidPush?.sync?.();else if(service)window.dmIosEnableReminders?.()}
 return
 }
 if(status==='denied'){
 area.innerHTML='<p>'+(platform?'Cihaz ayarlarında DijiMedu bildirimlerini açabilirsin.':'Tarayıcının site ayarlarından bildirimlere izin verebilirsin.')+'</p>'
 if(platform&&window.Capacitor?.isPluginAvailable?.('NativeSettings'))area.innerHTML+='<button class="sub" data-act="settings">Ayarları aç</button>'
 }else area.innerHTML='<p>Günlük hatırlatmalar için bildirimlere izin verebilirsin.</p><button class="action" data-act="allow">İzin ver</button>'
 }catch{area.textContent='Bildirim ayarlarını cihazından kontrol edebilirsin.'}
}
function tomorrow(){
 clearInterval(rolling);clearTimeout(guide)
 const next=data.day%14+1; $('win').style.overflow='auto'
 $('win').innerHTML='<section class="night14"><button class="close" data-act="back" aria-label="Kapat">×</button><div class="moon14"><div class="crescent14"></div><div class="pal14">'+papi()+'</div><div class="cloud14"></div><div class="tomBox">'+chest(kind(next))+'</div></div><div class="badge14">✓ '+data.day+'. GÜN TAMAMLANDI</div><h1>Yarın gelmeyi<br>unutma!</h1><p>'+(next===1?'Yeni serinin ilk sandığı':next+'. günün sandığı')+' gece yarısı açılıyor.</p><div class="clock14">'+remaining()+'</div><div id="permission"></div>'+(data.tickets?'<button class="sub" data-act="choose">Ücretsiz Papi seç</button>':'')+'<button class="sub" data-act="back">Parkura dön</button></section>'
 permission()
}
root.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||busy)return
 let act=b.dataset.act,n=+b.dataset.n
 if(act==='close')return b.closest('dialog').close()
 if(!valid())return reset()
 if(act==='day'){
 if(n!==data.day||data.taken)return n===data.day?note('<div class="prize">'+receipt()+'</div>'):note(n<data.day?'Bu ödülü aldın.':n+'. giriş gününde açılacak.')
 act='claim'
 }
 if(act==='sound'){
 muted=!muted;localStorage.setItem('dm.chest.muted',muted?'1':'0');b.innerHTML=speaker();b.setAttribute('aria-pressed',String(!muted))
 if(!muted){unlock();tone(784,0,.29,.065)}return}
 if(act==='next')return tomorrow()
 if(act==='back'){$('win').close();$('board').close();return}
 if(act==='allow'){b.disabled=true;return permission(true)}
 if(act==='settings'){try{await window.Capacitor.Plugins.NativeSettings.open({optionAndroid:'application_details',optionIOS:'app'})}catch{}return}
 if(act==='receipt')return note('<div class="prize">'+receipt()+'</div>')
 if(act==='choose')return choose()
 if(act==='pick'){choice=n;$('note').querySelector('.sel')?.classList.remove('sel');b.classList.add('sel');$('note').querySelector('.action').disabled=false;return}
 if(act==='claim'&&data.taken)return
 if(!['claim','redeem'].includes(act))return
 busy=true;b.disabled=true
 const stamp=seq
 try{
 if(act==='claim'){unlock();tone(392,0,.22,.05);await rpc('claim',data.day);panel();win()}
 else{await rpc('avatar',choice);panel();$('win').querySelector('[data-act=choose]')?.remove();note('Papi koleksiyonuna eklendi!')}
 }catch{if(valid()&&stamp===seq)note('İşlem doğrulanamadı. Sandığı yeniden açıp kontrol et.')}
 finally{if(seq===stamp)busy=false;b.disabled=false}
})
const layout=document.createElement('style')
layout.textContent='html body #tab-dunya#tab-dunya .rt-medal-route .rt-medal-header>.rt-quick-actions:has(.daily14){grid-template-columns:repeat(3,minmax(0,1fr))!important}.daily14{grid-column:3;grid-row:1;min-width:0}'
document.head.append(layout)
const buttons=()=>document.querySelectorAll('#tab-dunya .rt-quick-actions>.daily14')
const localDay=()=>Math.floor((Date.now()+10800000)/86400000)
const papiButtonStyle=`
:host{display:block;min-width:0}
button{border:0;background:none;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;width:100%;padding:4px 0;min-height:calc(var(--rt-tile-size,54px) + 26px);font:900 12px/1.15 Nunito,system-ui;color:var(--rt-quick-ink,#625579);-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:2px solid #6594f9;border-radius:14px}
button:active{scale:.94}
.face14{display:block;position:relative;width:var(--rt-tile-size,54px);height:var(--rt-tile-size,54px);border-radius:50%;background:radial-gradient(circle at 40% 34%,#fffbcb,#ffcf48 72%,#ff9131);box-shadow:inset 0 2px #fff8,0 3px #de8827}
.face14 svg{position:absolute;inset:-9% -5%;width:110%;height:118%;overflow:visible;filter:drop-shadow(0 2px 1px #13234625)}
.p-lid,.p-eyeHappy,.p-eyeClosed,.p-fx,.p-glasses,.p-shadow{display:none}
.p-wingR{transform-origin:278px 210px}
.p-eyeOpen{transform-origin:200px 186px;animation:blinkP14 4.2s infinite}
.p-root{transform-origin:200px 350px;animation:breatheP14 3.8s ease-in-out infinite}
.ready .p-root{animation:hopP14 3.6s ease-in-out infinite}
.ready .p-wingR{animation:hiP14 3.6s ease-in-out infinite}
.ready .left{animation:hiP14 3.6s ease-in-out infinite;transform-origin:-75px 0}
.ready .face14:before{content:'✦';position:absolute;left:-8%;top:2%;font-size:18px;color:#ffcd27;text-shadow:0 1px #ec8806;animation:glowP14 1s ease-in-out alternate infinite}
.face14:after{content:'★';display:grid;place-items:center;position:absolute;bottom:-5%;right:-7%;height:37%;aspect-ratio:1;border-radius:50%;border:2px solid white;color:#fff8ae;background:#ff545f;font:900 13px/1 system-ui;box-shadow:0 2px 3px #371c6240}
.done .face14{background:linear-gradient(#d2fff3,#70dec6);box-shadow:0 3px #32a499}
.done .face14:after{content:'✓';color:white;background:#099d76}
@keyframes hiP14{0%,9%,66%,100%{transform:rotate(0)}21%,38%,55%{transform:rotate(-112deg)}29%,46%{transform:rotate(-70deg)}}
@keyframes hopP14{0%,10%,64%,100%{transform:none}21%,51%{transform:translateY(-26px) rotate(-5deg)}37%{transform:translateY(-12px) rotate(2deg)}}
@keyframes blinkP14{0%,44%,49%,100%{transform:scaleY(1)}46%{transform:scaleY(.06)}}
@keyframes breatheP14{50%{transform:scaleY(.97)}}
@keyframes glowP14{to{opacity:.38;transform:scale(.6)}}
@media(prefers-reduced-motion:reduce){*,*:before{animation:none!important}}
`
function paintButtons(){
 const done=valid()&&data?.taken&&data.localDay===localDay()
 buttons().forEach(el=>{
 const btn=el.shadowRoot.querySelector('button')
 btn.className=done?'done':'ready'
 btn.setAttribute('aria-label',done?'Günlük ödül alındı, ödülleri aç':'Günlük ödülleri aç')
 const mascot=window.dmPapiSplash?.characterMarkup?.()||papi()
 btn.innerHTML='<span class="face14" aria-hidden="true">'+mascot.replace('0 0 400 440','36 26 328 374')+'</span>'+(done?'Alındı ✓':'Ödüllerim')
 })
}
async function openChest(){
 if(!allowed()||busy)return
 if(!valid())reset()
 who=owner();key=token();busy=true
 const stamp=seq
 unlock();try{await rpc();panel()}catch{if(stamp===seq)note('Sandık yüklenemedi. Bağlantını kontrol edip tekrar dene.')}
 finally{if(stamp===seq)busy=false}
}
function mount(){
 if(key&&!valid())reset()
 if(data&&data.localDay!==localDay()&&!busy&&!$('win').open){reset();paintButtons()}
 if(!allowed()){buttons().forEach(b=>{b.parentElement.style.removeProperty('grid-template-columns');b.remove()});return}
 document.querySelectorAll('#tab-dunya .rt-medal-header .rt-agenda').forEach(el=>{
 const header=el.closest('.rt-medal-header')
 if(!header.querySelector('.rt-quick-actions')){
 const row=document.createElement('div');row.className='rt-quick-actions';header.append(row);row.append(el)
 }
 })
 document.querySelectorAll('#tab-dunya .rt-quick-actions').forEach(row=>{
 if(row.querySelector('.daily14'))return
 row.style.setProperty('grid-template-columns','repeat(3,minmax(0,1fr))','important')
 const el=document.createElement('div');el.className='daily14'
 const r=el.attachShadow({mode:'open'})
 r.innerHTML='<style>'+papiButtonStyle+'</style><button type="button"></button>'
 r.querySelector('button').onclick=openChest
 row.append(el);paintButtons()
 })
}
root.querySelectorAll('dialog').forEach(d=>d.addEventListener('cancel',e=>{if(busy)e.preventDefault();else if(d.id==='win'&&!$('permission')){e.preventDefault();tomorrow()}}))
new MutationObserver(rs=>{if(rs.some(r=>[...r.addedNodes].some(el=>el.nodeType===1&&(el.matches('.rt-quick-actions,.rt-agenda')||el.querySelector('.rt-quick-actions,.rt-agenda')))))mount()}).observe(document.body,{childList:true,subtree:true})
for(let event of ['dm:login','dm:logout'])document.addEventListener(event,()=>{reset();setTimeout(mount,250)})
window.addEventListener('focus',()=>{if($('win').open&&$('permission'))permission()})
setInterval(()=>{if(!document.hidden)mount()},4000)
mount()

})();