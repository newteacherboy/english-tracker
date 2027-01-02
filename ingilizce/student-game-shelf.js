// DijiMedu student games, white swipeable shelves. The existing game launchers own all
// account, quota, progression and server-clock checks.
(() => {
 'use strict';
 const tab=document.getElementById('tab-aktiviteler');
 if(!tab||tab.querySelector('dm-game-shelf'))return;
 const mount=document.createElement('dm-game-shelf');
 const root=mount.attachShadow({mode:'open'});
 const $=s=>root.querySelector(s);
 const categories=['Tümü','Ücretsizler','Günlük Oyunlar','Premium Oyunlar','Lansmanlar','Erken Erişim'];
 const premium=new Set(['papi-hazine-avi','papi-kafa-kupasi','papi-vinc-operatoru']);
 const energy15=new Set(['papi-zirve','papi-maden','papi-okcu','papi-kristal','papi-kusatma','papi-rush','papi-kingdom']);
 const energyMode=()=>window.dmAndroidPlan?.limits?.energyMode===true;
 const energyCost=id=>energy15.has(id)?15:5;
 const daily=new Set(['papi-kartopu','papi-dortnala','papi-zirve','papi-sapan','papi-kelime-avi','papi-kusatma','papi-rush','papi-maden','papi-okcu','papi-kristal','papiDalgaSorfuPremium','kelimeGoluSolo','premiumWordMatchActivity','papizzleActivity']);
 const align={'papi-kusatma':'67% 45%','papi-kafa-kupasi':'61% 50%','papi-hazine-avi':'56% 50%'};
 const names={premiumWordMatchActivity:'Eşleştirme',papizzleActivity:'Papizzle',kelimeGoluSolo:'Kelime Golü 3D','papi-farm':'Papi Farm'};
 const icons={
  random:'M2 6h3c6 0 8 12 14 12h3m-4-4 4 4-4 4M2 18h3q2 0 4-3m6-8q1-1 4-1h3m-4-4 4 4-4 4',
  heart:'M12 21 3.8 13C-3 6 6-2 12 6c6-8 15 0 8.2 7Z',
  search:'M16 16l6 6M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  tools:'M4 5h16M4 12h16M4 19h16M8 3v4m8 3v4M8 17v4',
  close:'M6 6l12 12M18 6 6 18',
  clock:'M12 6v6l4 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  crown:'M2 6l5 5 5-8 5 8 5-5-2 12H4zM5 21h14'
 };
 const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
 root.innerHTML=`<style>
 :host{font-family:Nunito,system-ui,sans-serif;--accent:#f53954;--ink:#171930;--card:#fff;--sky:#fff0f1;--base:#f4f5fa;--edge:#e3e4ed;--teal:#006d60;--muted:#62687d;color:var(--ink);background:linear-gradient(160deg,var(--sky),var(--base) 36%);container-type:size}
 :host(.night){--ink:#faf9ff;--card:#29283e;--sky:#392439;--base:#151525;--edge:#121221;--muted:#d7d8ef}
 *{box-sizing:border-box}button,input{color:inherit;font:inherit;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation}button:active{transform:scale(.97)}button:focus-visible{outline:3px solid #44affe}
 [hidden]{display:none!important}svg{width:1.4em;height:1.4em;stroke:currentColor;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:2}
 main{height:100%;max-width:720px;margin:auto;display:flex;flex-direction:column;padding:0 clamp(9px,3.3vw,22px);font-size:clamp(11px,3.2vw,15px);font-weight:800}
 header{display:flex;align-items:center;gap:clamp(4px,1.5vw,10px);height:clamp(45px,8.7cqh,74px);flex:none}
 h1{font-size:clamp(21px,7vw,33px);letter-spacing:-.06em;line-height:1.12;margin:0 auto 0 0;font-weight:900}
 header button,.close{background:var(--card);border-radius:50%;width:clamp(26px,8vw,40px);aspect-ratio:1;display:grid;place-items:center;color:var(--accent);flex:none}
 @container(max-width:405px){:host(.noNav) .meter{display:none}}
 header button[aria-pressed=true]{background:var(--accent);color:white}
 .meter{display:flex;align-items:center;gap:3px;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
 .meter:before{content:'';width:1.04em;height:1.04em;border-radius:50%;background:#ffb216;border:2px solid #ffdc3c;box-shadow:inset 0 0 0 1px #e38c00}
 .energy:before{background:#ffb018;clip-path:polygon(54% 0,100% 0,64% 40%,100% 40%,15% 100%,41% 55%,5% 55%);border:0;border-radius:0;height:1.48em}
 input{flex:1;min-width:0;border-radius:13px;padding:9px 12px;background:var(--card);font-size:16px}
 .filters,.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
 .filters{gap:clamp(4px,1.3vw,8px);margin-bottom:clamp(6px,1.6cqh,14px)}
 .filters button{border-radius:30px;background:var(--card);font-size:clamp(10px,2.85vw,14px);height:clamp(25px,4.5cqh,40px);letter-spacing:-.035em}
 .filters button[aria-pressed=true],.cta{background:var(--accent);color:white}
 .filters button:nth-child(n+5):before{content:'';display:inline-block;border-radius:50%;height:.63em;width:.63em;margin-right:.48em;background:#8c50ef}
 .filters button:last-child:before{background:#008675}.filters button[aria-pressed=true]:before{background:white}
 .cards{--space:clamp(6px,1.36cqh,13px);gap:var(--space) clamp(6px,2.05vw,14px);min-height:0;flex:1;grid-auto-rows:max(54px,calc((100% - 5 * var(--space))/6));overflow:auto;overscroll-behavior:contain;scrollbar-width:none;padding:1px 1px 6px}
 .game{background:var(--card);box-shadow:0 2px 0 var(--edge),0 3px 8px #2424440d;border-radius:clamp(11px,4vw,19px);padding:clamp(2px,1vw,5px);display:flex;flex-direction:column;min-width:0}
 .art{position:relative;overflow:hidden;width:100%;flex:1;min-height:0;border-radius:clamp(9px,3vw,15px);background:linear-gradient(150deg,#f9848d,#854ce2)}
 img{object-fit:cover;position:absolute;inset:0;width:100%;height:100%}
 .title{height:clamp(16px,3.2cqh,26px);width:100%;display:grid;align-items:center;line-height:1.03;font-size:clamp(10px,2.94vw,14px);letter-spacing:-.04em;padding-top:2px}
 .play,.play:before,.tag,.star,.early{position:absolute;display:flex;align-items:center;justify-content:center}
 .play{right:4px;bottom:4px;background:var(--accent);width:1.7em;height:1.7em;border-radius:50%;box-shadow:0 1px 4px #1114}
 .play:before{content:'';border:.38em solid transparent;border-left:.58em solid white;transform:translateX(.29em)}
 .tag,.early,.star{font-size:clamp(9px,2.48vw,12px);color:white;gap:4px;font-weight:800}
 .tag{bottom:0;width:100%;height:clamp(13px,2.45cqh,21px);background:#4b25beed}
 .tag svg{height:1.1em;width:1.1em}
 .premium{color:#ffdb78;background:#35205d}.can{background:var(--teal)}
 .early,.daily{top:0;left:0;bottom:auto;border-bottom-right-radius:9px;background:#005950ee;padding:1px 7px;width:auto;height:auto}
 .star{right:2px;top:2px;border-radius:50%;background:#2a214eaa;padding:2px}
 .star svg{fill:white;width:1em;height:1em}
 .empty{grid-column:1/-1;text-align:center;align-self:center}
 dialog{padding:15px;border:none;border-radius:24px;background:var(--card);color:var(--ink);width:min(94vw,400px);max-height:88dvh;text-align:center;font-family:inherit;box-shadow:0 8px 42px #140f3833}
 dialog::backdrop{background:#130b35a8;backdrop-filter:blur(4px)}
 dialog .art{height:min(25dvh,190px);margin-bottom:15px}dialog .close{position:absolute;right:23px;top:23px}
 h2{margin:10px 0 6px;font-size:23px}.desc{font-size:14px;margin:6px 0 15px;color:var(--muted)}
 .pill{border-radius:30px;background:#efe9ff;color:#5222a5;font-size:13px;font-weight:bold;padding:6px 12px;display:inline-block}
 .cta,.like{width:100%;border-radius:15px;font-size:15px;padding:13px;font-weight:800}.like{padding-bottom:3px}
 @container (max-height:570px){.cards{--space:6px}.game{padding:2px}.title{height:17px}.tag,.early{font-size:9px}.filters{margin-bottom:6px}}
 @container (max-height:430px){main{overflow:auto}.cards{flex:none;grid-auto-rows:105px;overflow:visible}}
 @media(min-width:850px){.cards{grid-auto-rows:max(90px,calc((100% - 5 * var(--space))/6))}}
 #options{text-align:left;padding:21px;font-weight:800}
 #options h2{margin:4px 36px 18px 0;font-size:20px}
 #options .close{top:16px;right:16px;background:var(--sky)}
 #options label,#study h3{display:block;font-size:14px;margin:14px 0 6px}
 #options select,#study button{width:100%;font:inherit;color:var(--ink);background:var(--base);border:0;border-radius:13px;padding:12px;font-size:15px}
 #options option{background:var(--card)}
 #apply{width:100%;background:var(--accent);color:white;border-radius:14px;padding:13px;margin-top:18px;font-weight:900}
 #study{border-top:1px solid var(--edge);margin-top:18px}
 #study button{text-align:left;margin-top:5px;font-size:14px}
 #study button:after{content:'›';float:right;color:var(--accent)}
 :host,:host(.night){--accent:#9240ee;--ink:#fff;--muted:#e0d7ef;--card:#281942;--edge:#493165;--base:#1d1034;--sky:#392454;background:radial-gradient(ellipse at 88% -8%,#53176c80,transparent 46%),radial-gradient(ellipse at 15% 64%,#20226850,transparent 50%),linear-gradient(165deg,#1d0b34,#09071b 56%,#180d29)}
 main{max-width:1080px;padding:var(--shelf-top,0px) clamp(10px,3.2cqw,22px) 0;box-sizing:border-box;overflow:hidden}
 header{height:clamp(46px,8.3cqh,68px);gap:clamp(4px,1.5cqw,11px)}
 h1{font-size:clamp(22px,7.3cqw,35px)}
 header button{background:transparent;color:white;width:clamp(32px,8.6cqw,42px)}
 header button svg{width:64%;height:64%}
 .filters,header .meter{display:none}
 .cards{display:flex;flex-direction:column;gap:clamp(10px,2.2cqh,18px);flex:1;min-height:0;padding:2px 0 18px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;overflow-anchor:none}
 .cards::-webkit-scrollbar{display:none}
 .shelf{display:flex;flex-direction:column;flex:0 0 auto;min-height:0;position:relative;padding-bottom:8px;background:linear-gradient(0deg,color-mix(in srgb,var(--glow) 8%,transparent),transparent 70%)}
 .shelf+.shelf{border-top:1px solid #ffffff12;padding-top:4px}
 .heading{display:flex;align-items:center;width:100%;gap:7px;text-align:left;flex:none;height:clamp(30px,5.2cqh,44px);font-size:clamp(14px,min(4.6cqw,2.7cqh),22px);letter-spacing:-.035em;font-weight:900}
 .heading svg{color:var(--glow);filter:drop-shadow(0 0 5px color-mix(in srgb,var(--glow) 36%,transparent));width:1.22em;height:1.22em}
 .heading:after{content:'›';margin-left:auto;line-height:1;font-size:1.45em;transform:rotate(var(--rotate,0deg))}
 .tiles{display:flex;flex-direction:row;flex-wrap:nowrap;gap:clamp(9px,2.6vw,14px);overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:3px 2px 6px}
 .tiles::-webkit-scrollbar{display:none}
 .tiles.expanded{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(104px,28vw,152px),1fr));overflow-x:visible;gap:12px clamp(8px,2.2vw,14px)}
 .game{position:relative;flex:0 0 auto;width:clamp(112px,30.5vw,150px);scroll-snap-align:start;padding:0;background:none;border-radius:0;box-shadow:none;min-height:auto;max-height:none;isolation:isolate}
 .shelf-recent .game{width:clamp(144px,40vw,192px)}
 .shelf-launch .game{width:clamp(108px,29vw,146px)}
 .shelf-premium .game{width:clamp(152px,43vw,204px)}
 .tiles.expanded .game{width:auto}
 .game:after{content:'';height:2px;width:75%;margin:3px auto 0;flex:none;background:linear-gradient(90deg,transparent,var(--glow),transparent);box-shadow:0 0 7px var(--glow);border-radius:80%;opacity:.83}
 .game .art{flex:none;width:100%;aspect-ratio:1/1;border:1px solid color-mix(in srgb,var(--glow) 54%,transparent);border-radius:clamp(11px,3.2cqw,16px);background:linear-gradient(145deg,#67418c,#32224e);isolation:isolate;box-shadow:0 4px 12px #07031655}
 .shelf-recent .game .art,.shelf-premium .game .art{aspect-ratio:16/10}
 .shelf-launch .game .art{aspect-ratio:4/4.6}
 .tiles.expanded .game .art{aspect-ratio:1/1}
 .game.vip .art{border:2px solid #ffda62}
 .game .art>svg{width:100%;height:100%;display:block;stroke:none}
 .game .title{height:auto;min-height:clamp(20px,3.6cqh,28px);padding:5px 2px 0;line-height:1.15;font-size:clamp(11.5px,3.2cqw,15px);letter-spacing:-.03em;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;text-align:center}
 .game .title.long{font-size:clamp(11px,3cqw,14px)}
 .game .tag{font:900 clamp(9.5px,2.5cqw,13px)/1.15 system-ui;top:0;bottom:auto;right:0;width:auto;height:auto;padding:3px 6px;border-radius:0 0 0 9px;background:#46f1df;color:#071e31;box-shadow:0 1px 5px #100b3036;min-width:18px}
 .game .tag.new{left:0;right:auto;border-radius:0 0 9px 0;background:#f11943;color:white;overflow:hidden}
 .game .tag.premium{background:#ffdb57;color:#41270b}
 .game .premium svg{fill:currentColor}
 .game .tag.locked{background:#211534dd;color:#fff}
 .game .star{top:auto;bottom:4px;left:4px;right:auto;background:#bc2154}
 .game .play{background:#fffe;width:1.5em;height:1.5em}
 .game .play:before{border-width:.34em;border-left:.52em solid #291540;transform:translateX(.22em)}
 .game .tag.new:after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 20%,#fffa,transparent 80%);transform:translateX(-120%)}
 .game .fallback{display:grid;place-items:center;height:100%;font-size:24px}
 dialog .art{display:block;aspect-ratio:16/10;height:auto;max-height:min(28dvh,210px)}dialog .art>svg{width:100%;height:100%;stroke:none}
 .pill{display:inline-block}.empty{margin:auto}
 @keyframes launchLight{0%,70%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
 @keyframes crownLight{to{filter:drop-shadow(0 0 4px white);transform:scale(1.12)}}
 @keyframes shelfUp{from{opacity:.35;transform:translateY(8px)}}
 @media(prefers-reduced-motion:no-preference){
  .new:after{animation:launchLight 3.4s ease-in-out infinite}
  .premium svg{animation:crownLight 1.6s ease-in-out infinite alternate}

  .game img{transition:transform .22s}
 }
 @media(hover:hover){.game:hover img{transform:scale(1.06)}}
 @container(min-width:680px){header .meter{display:flex}.game .art{border-radius:14px}.game .title{font-size:14px}}
 
 :host,:host(.night){--accent:#713bc4;--ink:#17132a;--muted:#656175;--card:#fff;--edge:#e5e2eb;--base:#f7f6fa;--sky:#f1eafa;background:#fff}
 header button{color:var(--ink)}
 .filters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:2px 0 clamp(8px,1.5cqh,14px);flex:none}
 .filters button{border:1.5px solid var(--edge);white-space:nowrap;font-size:clamp(11px,3.2cqw,15px);height:clamp(29px,4.6cqh,40px);letter-spacing:-.02em}
 .filters button[aria-pressed=true]{border-color:var(--accent)}
 .shelf{background:#fff}.shelf+.shelf{border-top:1px solid var(--edge)}
 .heading svg{filter:none}.heading:after{content:'Tümü ›';font-size:.65em;white-space:nowrap;color:var(--accent);letter-spacing:0}.heading[aria-expanded=true]:after{content:'‹ Dön'}
 .tiles{--tile-gap:clamp(8px,2.1cqw,14px);gap:var(--tile-gap);overscroll-behavior-x:contain;touch-action:pan-x pan-y;scroll-snap-type:x proximity}
 .tiles:not(.expanded) .game{width:calc((100% - 2 * var(--tile-gap))/3);flex:0 0 auto}
 .game:after{display:none}.game .art,.game.vip .art{border:0;box-shadow:none;background:#eee9f7}
 .shelf-launch .game .art{aspect-ratio:1/1}
 .game .tag.new:after,.game .premium svg{animation:none}
 .game .title{color:var(--ink)}
 @container(min-width:680px){.tiles:not(.expanded) .game{width:calc((100% - 4 * var(--tile-gap))/5)}}
 /* Mobile student gallery. Keep the real search, access checks and catalog. */
 header button:not([hidden]){background:#f2eeff;color:#5937aa;border-radius:14px}
 header button[aria-pressed=true]{background:#6535bc;color:white}
 .filters{gap:5px;margin-bottom:12px}
 .filters button{height:clamp(36px,5.4cqh,43px);border-radius:24px;background:#fff;font-weight:850}
 .filters button[aria-pressed=true]{background:linear-gradient(135deg,#8850e0,#6133b9);box-shadow:0 3px #4e2694;color:white}
 .cards{gap:12px;padding-bottom:24px}
 .shelf+.shelf{border:0;padding-top:0}
 .shelf .heading{min-height:37px;color:#251b49;letter-spacing:-.025em}
 .shelf .heading:after{background:#f2eeff;color:#6233b1;padding:6px 10px;border-radius:22px}
 .tiles{padding-bottom:5px;--tile-gap:11px}
 .game .art{border-radius:18px;box-shadow:0 4px 9px #28136820}
 .game .title{padding-top:8px;font-weight:850}
 @container(max-width:540px){
 .tiles:not(.expanded) .game{width:39%}
 .tiles:not(.expanded) .game .art{aspect-ratio:1/1}
 .tiles:not(.expanded) .game .title{font-size:clamp(12px,3.5cqw,15px)}
 }
 dialog[aria-labelledby="gameTitle"]{margin:auto auto 0;width:min(100%,490px);max-width:100%;padding:22px 17px max(20px,env(safe-area-inset-bottom));border-radius:27px 27px 0 0;background:linear-gradient(#f4eeff,#fff 60%);box-shadow:0 -10px 32px #1c104427;overflow-y:auto}
 dialog[aria-labelledby="gameTitle"]:before{content:'';display:block;width:42px;height:5px;border-radius:8px;background:#c9c0e0;margin:-10px auto 13px}
 dialog .art{border-radius:18px;max-height:min(32dvh,232px)}
 dialog .close{top:34px;right:25px;width:40px;height:40px;background:white;color:#251b49}
 dialog .cta{min-height:50px;background:linear-gradient(#8950e7,#642abe);box-shadow:0 4px #482096;color:white}
 dialog .like{min-height:46px;margin-top:12px;padding:10px;background:#f1edff;color:#5331aa}
 @media(prefers-reduced-motion:no-preference){
 .game .art,.filters button,header button{transition:transform .12s}
 .game:active .art,.filters button:active,header button:active{transform:scale(.96)}
 dialog[open]{animation:dmDetailUp .2s ease-out}
 @keyframes dmDetailUp{from{opacity:.5;translate:0 24px}}
 }
 .shelf.shelf-launch{padding:7px 10px 12px;border-radius:22px;background:radial-gradient(ellipse at 88% 0,#8856ef,transparent 56%),linear-gradient(145deg,#4722a0,#251452)}
 .shelf-launch .heading,.shelf-launch .game .title{color:white}
 .shelf-launch .heading:after{background:#ffffff24;color:#fff}
 .shelf-launch .heading svg{color:#ffe483}
 .shelf-launch .tiles .art{box-shadow:0 3px 6px #1708424a;outline:1px solid #ffffff33;outline-offset:-1px}
 .shelf-launch .game .tag.new{background:linear-gradient(#fff392,#ffca35);color:#391963;font-weight:1000}
 .filters{border-radius:18px;background:#f2edfc;padding:4px}
 .filters button:not([aria-pressed=true]){background:transparent;border-color:transparent;color:#453576}
 .filters button{border-radius:15px}
 .shelf-daily .heading svg{color:#008c76}
 .shelf-premium .heading svg{color:#c47c08}
 dialog[aria-labelledby=gameTitle] .art{background:radial-gradient(ellipse at top,#9d72ff,#391974);display:grid;place-items:center}
 dialog[aria-labelledby=gameTitle] .art{aspect-ratio:16/9}
 dialog[aria-labelledby=gameTitle] .art img{max-height:min(32dvh,232px);object-fit:contain}
 </style>
 <main><header><button id="exit" aria-label="Oyunlardan çık" hidden>${svg('close')}</button><h1>Oyunlar</h1><span class="meter energy"></span><span class="meter gold"></span>
 <input type="search" aria-label="Oyun ara" placeholder="Oyun ara" hidden>
 ${['random','search','heart','tools'].map((id,i)=>'<button type="button" id="'+id+'" aria-label="'+['Rastgele oyna','Oyun ara','Favoriler','Filtrele ve sırala'][i]+'">'+svg(id)+'</button>').join('')}
 </header><div class="filters" role="group" aria-label="Oyun kategorileri">${[['Tümü',0],['Günlük',2],['Premium',3],['Favoriler','fav']].map(([label,value])=>'<button type="button" data-filter="'+value+'" aria-pressed="false">'+label+'</button>').join('')}</div>
 <div class="cards"></div></main>
 <dialog aria-labelledby="gameTitle"><div class="art"></div><button class="close" aria-label="Kapat">${svg('close')}</button>
 <span class="pill"></span><h2 id="gameTitle"></h2><p class="desc"></p>
 <button class="cta"></button><button class="like"></button></dialog>
 <dialog id="options" aria-labelledby="optionsTitle">
 <button class="close" aria-label="Kapat">${svg('close')}</button>
 <h2 id="optionsTitle">Filtrele ve sırala</h2>
 <label for="category">Kategori</label>
 <select id="category">${categories.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select>
 <label for="sort">Sıralama</label>
 <select id="sort"><option value="0">Önerilen</option><option value="1">Ada göre (A–Z)</option><option value="-1">Ada göre (Z–A)</option></select>
 <button id="apply">Uygula</button><section id="study"></section>
 </dialog>`;
 const css=document.createElement('style');
 css.textContent=`
 #tab-aktiviteler>dm-game-shelf{display:none!important}
 #tab-aktiviteler.active[data-shelf-b]>dm-game-shelf{position:absolute!important;display:block!important;inset:0 0 var(--shelf-bottom)!important;z-index:1}
 #tab-aktiviteler.active[data-shelf-b]::before{display:none!important}
 #tab-aktiviteler.active[data-shelf-b]>.dc-focus-card,#tab-aktiviteler.active[data-shelf-b]>.dc-exit-btn{display:none!important}
 html body #tab-aktiviteler#tab-aktiviteler#tab-aktiviteler.active[data-shelf-b]{padding:0!important;border-top:0!important;overflow:hidden!important;background:#fff!important}
 `;
 document.head.append(css);
 tab.append(mount);
 const cards=$('.cards'),dialog=$('dialog'),input=$('input');
 const options=$('#options');
 let sortOrder=0;
 const user=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
 let owner,filter=0,onlyFav=false,favorites=new Set(),collection=[],selection='',last='',active=false;
 const key=()=> 'dm-game-stars:'+owner;
 const plan=()=>window.dmGamePreview?.active?.()||window.dmAndroidPlan?.plan==='premium_pro'||window.DMSatis?.plan?.()==='premium_pro';
 const clean=s=>s.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const eligible=()=>tab.classList.contains('active')&&!window.dmTeacherPortalMode&&!document.documentElement.classList.contains('dm-teacher-portal');
 function read(row){
  const id=row.dataset.ggSource;
  const timer=row.querySelector('.launch-countdown:not([hidden])');
  const values=timer?[...timer.querySelectorAll('[data-launch-unit]')].map(n=>n.textContent):[];
  const pending=values.some(Number);
  const early=pending&&!!row.querySelector('button.launch-premium-pro:not(:disabled):not([hidden])');
  const target=row.matches('button')?row:row.querySelector(early?'.launch-premium-pro:not(:disabled):not([hidden])':'.farm-launch-play:not([hidden])')||row.querySelector('button:not([hidden])');
  const title=names[id]||(row.querySelector('strong')?.textContent||row.getAttribute('aria-label')||'Oyun').replace(/^Papi /,'');
  const art=row.querySelector('img')?.getAttribute('src');
  const category=pending?4:premium.has(id)||(!energyMode()&&id==='papi-kingdom')?3:energyMode()?energy15.has(id)?2:1:daily.has(id)?2:1;
  const left=values.length?(Number(values[0])?Number(values[0])+'g '+values.slice(1,3).join(':'):values.slice(1).join(':')):'';
  const lock=row.getAttribute('aria-disabled')==='true'||(!pending&&row.dataset.playable==='false');
  return {row,id,target,title,art,category,early,left,lock,full:timer?.getAttribute('aria-label')};
 }
 function photo(item){
  const fallback=()=>{const art=item.row.querySelector('.gg-cover svg')?.cloneNode(true);
   if(art)return art;
   const name=document.createElement('span');name.className='fallback';name.textContent=item.title.slice(0,1);return name;};
  if(!item.art)return fallback();
  const img=document.createElement('img');img.alt='';img.draggable=false;img.onerror=()=>img.replaceWith(fallback());
  if(item.art)img.src=item.art;
  img.style.objectPosition=align[item.id]||'center';
  return img;
 }
 function visible(){const items=collection.filter(o=>(!filter||(filter===5?o.early:o.category===filter))&&(!onlyFav||favorites.has(o.id))&&clean('Papi '+o.title).includes(clean(input.value.trim())));
  return sortOrder?items.sort((a,b)=>sortOrder*a.title.localeCompare(b.title,'tr')):items;
 }
 const groups=[
  ['Son oynadıkların','history','#713bc4'],['Yeni oyunlar','rocket','#e91d63'],
  ['Günlük haklar','clock','#009b8e'],['Premium Pro','crown','#d89a00'],['Ücretsiz oyunlar','pad','#3479ca']
 ];
 Object.assign(icons,{history:'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 6v6l4 2',rocket:'M9 15 5 11l4-4 3 1Q16 2 22 2q0 6-6 10l1 3-4 4-4-4Zm-3 1-4 6 6-4m8-11 1 1',pad:'M6 6h12c4 0 6 15 2 13l-5-4H9l-5 4C0 21 2 6 6 6Zm1 3v4m-2-2h4m7-1h1m1 2h1'});
 const brief={'papi-zirve':'Zirve','papi-maden':'Maden','papi-rush':'Rush Express','papi-kristal':'Kristal','papi-okcu':'Okçu','papi-kusatma':'Kuşatma','papi-kelime-avi':'Balıkçı','papi-sapan':'Sapan','papi-vinc-operatoru':'Vinç','papiDalgaSorfuPremium':'Dalga Sörfü','kelimeGoluSolo':'Kelime Golü'};
 let recent=[],expanded=-1;
 const recentKey=()=> 'dm-game-recent:'+owner;
 function historyRead(){
  try{
   const a=JSON.parse(localStorage.getItem(recentKey())||'null');
   if(Array.isArray(a))return a.filter(s=>typeof s==='string').slice(0,4);
   return [localStorage.getItem('dm_last_game:'+(owner||'guest'))].filter(Boolean);
  }catch{return []}
 }
 function enterGame(id){
  recent=[id,...recent.filter(x=>x!==id)].slice(0,4);
  try{localStorage.setItem(recentKey(),JSON.stringify(recent))}catch{}
  expanded=-1;last='';schedule();
 }
 const surfaces={papiDalgaSorfuPremium:'#dmDalgaSorfuOverlay','papi-sapan':'#dmSapanFirtinasiOverlay',kelimeGoluSolo:'#dmWordGoal3D,#premiumSkillGame','papi-kartopu':'#dmKartopu','papi-hazine-avi':'#dmHazineAviOverlay',papizzleActivity:'#papizzleOverlay',premiumWordMatchActivity:'#premiumWordMatch'};
 let stopWatch=()=>{};
 function watchGame(id){
  stopWatch();
  const who=owner;
  const selector=surfaces[id]||(/^papi-[a-z-]+$/.test(id)?'iframe[src*="'+id+'/"]':null);
  if(!selector)return;
  let opened=false,tries=0;
  const inspect=()=>{
   if(user()!==who||window.dmTeacherPortalMode)return stopWatch();
   const shown=[...document.querySelectorAll(selector)].some(n=>!n.hidden&&n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');
   if(!opened&&shown){opened=true;enterGame(id)}
   if(opened&&!shown){stopWatch();quotas.delete(id);last='';schedule()}
   else if(!opened&&++tries>=60)stopWatch();
  };
  const timer=setInterval(inspect,300);
  stopWatch=()=>clearInterval(timer);
  queueMicrotask(inspect);
 }
 const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'});
 const day=()=>clock.format(new Date());
 const quotas=new Map();
 let quotaScope='',quotaDay='',quotaTimer;
 const routes={'papi-kartopu':'papi-kartopu','papi-zirve':'papi-zirve','papi-maden':'papi-maden','papi-rush':'papi-rush','papi-okcu':'papi-okcu','papi-kristal':'papi-kristal',papiDalgaSorfuPremium:'papi-surf-rewards',kelimeGoluSolo:'premium-games','papi-kelime-avi':'billing','papi-dortnala':'diji-api'};
 function token(){try{return localStorage.getItem('ing_token')||''}catch{return ''}}
 function tier(){return window.dmAndroidPlan?.plan||window.DMSatis?.plan?.()||window.dmSubscription?.plan||window.dmMembership?.plan||document.documentElement.dataset.dmPlan||window.dmProgression?.status?.()?.membership_tier||''}
 function rights(item){
  if(energyMode())return item.category===3?'':item.id==='papi-farm'?'5 ⚡ · bir kez':energyCost(item.id)+' ⚡';
  if(item.category!==2)return '';
  if(plan())return '∞';
  const id=item.id,entry=quotas.get(id);
  try{
   if(id==='papi-sapan'){
    const k='dm.sapanFirtinasi.q.v1:'+encodeURIComponent((owner.trim()||'guest').toLocaleLowerCase('tr-TR'))+':'+new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const q=JSON.parse(localStorage.getItem(k)||'{}');
    const total=(['pro','diji_pro','teacher_pro'].includes(tier())?5:2)+Math.max(0,Number(q.adGrants)||0);
    return Math.max(0,total-(Number(q.used)||0))+'/'+total;
   }
   if(id==='papi-kelime-avi'&&entry?.scope){
    const q=JSON.parse(localStorage.getItem('papi-kelime-avi-quota:'+entry.scope)||'{}');
    const used=q.day===quotaDay?q.used||0:0,bonus=q.day===quotaDay?q.passes||0:0;
    return (Math.max(0,2-used)+bonus)+'/'+(2+bonus);
   }
  }catch{}
  return entry?.label||'';
 }
 // Read status only. Game launchers still enforce access, spending and resumable sessions.
 async function quotaStatus(id,t,entry){
  const route=routes[id],bill=route==='billing',race=route==='diji-api';
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),6500);
  try{
   const headers={'Content-Type':'application/json'};
   if(bill)headers['x-diji-token']=t;
   if(race)delete headers['Content-Type'];
   const body=bill?{action:'status'}:race?{islem:'dortnala',action:'status',ogrenci:owner,t}:{op:'status',t,...(route==='premium-games'?{game:'word-goal'}:{})};
   const r=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/'+route,{method:'POST',body:JSON.stringify(body),headers,cache:'no-store',signal:ctl.signal});
   if(!r.ok)return;
   const data=await r.json();
   if(data.ok===false||token()!==t||quotas.get(id)!==entry||owner!==user())return;
   if(bill&&data.role==='student')entry.scope=String(data.student_id||owner).toLocaleLowerCase('tr');
   else if(data.premium===true||data.plan==='premium_pro'||(id==='papi-kartopu'&&data.remaining===null)||(race&&data.limit===null))entry.label='∞';
   else{
    const left=race&&Number.isFinite(data.limit)&&Number.isFinite(data.used)?Math.max(0,data.limit-data.used):data.remaining;
    const total=data.limit??data.dailyLimit??(Number.isFinite(data.used)?data.used+left:null);
    if(Number.isInteger(left)&&left>=0)entry.label=Number.isInteger(total)&&total>=left&&total>0?left+'/'+total:left+' hak';
   }
   if(active){paintRights();if(dialog.open&&selection===id){const item=collection.find(o=>o.id===id);if(item)detail(item)}}
  }catch{}finally{clearTimeout(timer)}
 }
 function updateQuota(){
  const t=token(),today=day();
  if(t!==quotaScope||today!==quotaDay){quotas.clear();quotaScope=t;quotaDay=today}
  if(energyMode()||!t||!owner||plan()||window.dmGuestMode||document.hidden)return;
  for(const item of collection){
   if(item.category!==2||item.lock||!Object.prototype.hasOwnProperty.call(routes,item.id))continue;
   const old=quotas.get(item.id);
   if(old&&Date.now()-old.at<300000)continue;
   const entry={at:Date.now()};quotas.set(item.id,entry);void quotaStatus(item.id,t,entry);
  }
 }
 function paintRights(){
  for(const el of cards.querySelectorAll('[data-quota]')){
   const item=collection.find(o=>o.id===el.dataset.quota);
   if(!item)continue;
   const label=rights(item);
   if(el.dataset.value===label)continue;
   el.dataset.value=label;
   if(label)el.textContent=label;else el.innerHTML=svg('clock');
   el.setAttribute('aria-label',energyMode()?(label||'Enerji'):(label?'Kalan hak: '+label:'Günlük hak oyunda kontrol edilir'));
  }
 }
 function bucket(item){
  if(item.category===4)return 1;
   return item.category===2?2:item.category===3?3:4;
 }
 function draw(){
  const premiumLabel=$('.filters [data-filter="2"]');if(premiumLabel)premiumLabel.textContent=energyMode()?'15 Enerji':'Günlük';
  const cat=$('#category');if(cat){cat.options[1].text=energyMode()?'5 Enerji':categories[1];cat.options[2].text=energyMode()?'15 Enerji':categories[2];}
  const fragment=document.createDocumentFragment(),focused=root.activeElement?.dataset.game;
  const scrollPositions=new Map([...cards.querySelectorAll('.shelf')].map(el=>[el.className,el.querySelector('.tiles').scrollLeft]));
  const items=visible();
  const lists=groups.map(()=>[]);
  for(const item of items){lists[bucket(item)].push(item);if(item.category!==4&&recent.includes(item.id))lists[0].push(item)}
  // Keep the four shelves compact when only one or two free titles remain.
  const shared=!energyMode()&&!filter&&lists[4].length>0&&lists[4].length<=2&&lists[2].length>0;
  if(shared)lists[2].push(...lists[4].splice(0));
  if(!sortOrder)lists[0].sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
  if(expanded>=0&&!lists[expanded].length)expanded=-1;

  const shelfKinds=['shelf-recent','shelf-launch','shelf-daily','shelf-premium','shelf-free'];
  for(const n of [1,2,3,0,4]){
   const list=lists[n];if(!list.length||expanded>=0&&n!==expanded)continue;
   const [baseTitle,icon,glow]=groups[n];
   const title=energyMode()&&n===2?'15 enerjilik oyunlar':energyMode()&&n===4?'5 enerjilik oyunlar':n===2&&shared?'Günlük haklar ve ücretsizler':baseTitle;
   const section=document.createElement('section');section.className='shelf '+(shelfKinds[n]||'');
   section.style.setProperty('--glow',glow);
   const heading=document.createElement('button');heading.type='button';heading.className='heading';
   heading.innerHTML=svg(icon);heading.append(expanded===n?'Tümüne dön · '+title:title);
   heading.setAttribute('aria-expanded',String(expanded===n));
   heading.onclick=()=>{expanded=expanded===n?-1:n;cards.scrollTop=0;draw();cards.querySelector('.heading')?.focus({preventScroll:true})};
   const tiles=document.createElement('div');tiles.className='tiles'+(expanded===n?' expanded':'');
   for(const item of list){
    const {id,title,category,lock}=item;
    const card=document.createElement('button');card.type='button';card.className='game'+(category===3?' vip':'');card.dataset.game=id;card.title=title;
    let badge=n===0?'<i class="play"></i>':'';
    if(category===4)badge='<span class="tag new">YENİ</span>';
    else if(lock)badge='<span class="tag locked">Kilitli</span>';
    else if(category===3)badge+='<span class="tag premium" aria-label="Premium Pro">'+svg('crown')+'</span>';
    else if(energyMode()&&(category===1||category===2))badge+='<span class="tag" data-quota></span>';
    else if(category===1&&n===2)badge+='<span class="tag">Ücretsiz</span>';
    else if(category===2)badge+='<span class="tag" data-quota></span>';
    card.innerHTML='<span class="art">'+badge+(favorites.has(id)?'<i class="star">'+svg('heart')+'</i>':'')+'</span><span class="title"></span>';
    const marker=card.querySelector('[data-quota]');if(marker)marker.dataset.quota=id;
    card.firstChild.prepend(photo(item));card.lastChild.textContent=brief[id]||title;
    if(card.lastChild.textContent.length>=10)card.lastChild.classList.add('long');
    card.onclick=()=>open(id);tiles.append(card);
   }
   section.append(heading,tiles);fragment.append(section);
  }
  if(!fragment.childElementCount){
   const msg=document.createElement('p');msg.className='empty';
   msg.textContent=onlyFav&&!favorites.size?'Bir oyuna dokunup favorilerine ekle.':'Bu seçimde oyun bulunamadı.';fragment.append(msg);
  }
  cards.style.gridTemplateRows='';
  cards.replaceChildren(fragment);paintRights();
  for(const el of cards.querySelectorAll('.shelf'))if(!el.querySelector('.tiles').classList.contains('expanded'))el.querySelector('.tiles').scrollLeft=scrollPositions.get(el.className)||0;
  for(const b of $('.filters').children)b.setAttribute('aria-pressed',String(b.dataset.filter==='fav'?onlyFav:!onlyFav&&Number(b.dataset.filter)===filter));
  if(focused)[...cards.querySelectorAll('.game')].find(n=>n.dataset.game===focused)?.focus({preventScroll:true});
  $('#heart').setAttribute('aria-pressed',String(onlyFav));
  $('#tools').setAttribute('aria-pressed',String(!!sortOrder||!!filter));
 }
 function detail(item){
  const {category,early,full,target,lock,row}=item;
  const waiting=category===4, paid=plan();
  $('.pill').textContent=waiting?'Lansmana '+full:lock?'Kilitli':category===3?'Premium Pro':energyMode()?energyCost(item.id)+' enerji':categories[category];
  $('.desc').textContent=waiting?(early?(paid?'Erken erişimin açık.':'Premium Pro ile lansmandan önce oynayabilirsin.'):'Genel açılış için geri sayım sürüyor.'):
   lock?row.querySelector('small')?.textContent||'Seviye koşulunu kontrol et.':
   category===3?(paid?'Üyeliğine dahil.':'Bu oyun Premium Pro üyelerine özel.'):
   energyMode()?(item.id==='papi-farm'?'İlk giriş 5 enerji. Tekrar girişler ücretsiz.':plan()?'Premium Pro ile sınırsız.':'Her yeni oyun '+energyCost(item.id)+' enerji.'):category===2?(rights(item)?'Bugün kalan hakkın: '+rights(item):'Günlük oyun hakların girişte kontrol edilir.'):'Oynamaya hazır mısın?';
  const action=$('.cta');
  action.disabled=!target||target.disabled||(waiting&&!early);
  action.textContent=waiting?(early?(paid?'Erkenden oyna':'Erken erişimi incele'):'Yakında'):lock?'Koşulları gör':category===3&&!paid?'Premium Pro’yu incele':'Oyna';
  $('.like').textContent=favorites.has(item.id)?'Favorilerden çıkar':'Favorilere ekle';
 }
 function open(id){
  const item=collection.find(x=>x.id===id);
  if(!item||!eligible()||owner!==user())return;
  selection=id;$('#gameTitle').textContent=item.title;
  $('dialog .art').replaceChildren(photo(item));detail(item);
  if(!dialog.open)dialog.showModal();
  mount.setAttribute('role','dialog');mount.setAttribute('aria-modal','true');
 }
 dialog.onclose=options.onclose=()=>{if(!dialog.open&&!options.open){mount.removeAttribute('role');mount.removeAttribute('aria-modal')}};
 $('#exit').onclick=()=>tab.querySelector('.dc-exit-btn')?.click();
 $('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog&&e.target.getBoundingClientRect().top>e.clientY)dialog.close()};
 $('.cta').onclick=()=>{
  const item=collection.find(x=>x.id===selection);
  if(!item?.row.isConnected||!eligible()||owner!==user()){dialog.close();return}
  const fresh=read(item.row);
  if(fresh.category===4&&!fresh.early||!fresh.target||fresh.target.disabled)return;
  dialog.close();
  watchGame(item.id);fresh.target.click();
 };
 $('.like').onclick=()=>{
  if(owner!==user())return dialog.close();
  if(favorites.has(selection))favorites.delete(selection);else favorites.add(selection);
  try{localStorage.setItem(key(),JSON.stringify([...favorites]))}catch{}
  dialog.close();draw();
 };
 function search(on){
  expanded=-1;input.hidden=!on;input.value='';
  root.querySelectorAll('h1,.meter,#random').forEach(n=>n.hidden=on);
  $('#search').innerHTML=svg(on?'close':'search');if(on)input.focus();
 }
 $('#search').onclick=()=>{search(input.hidden);draw()};
 input.oninput=draw;
 $('#tools').onclick=()=>{
  if(!eligible()||owner!==user())return;
  $('#category').value=String(filter);
  $('#sort').value=String(sortOrder);
  const study=$('#study');
  study.replaceChildren();
  for(const source of tab.querySelectorAll('.gg-tools .az-gcard')){
   if(!study.childElementCount){
    const title=document.createElement('h3');title.textContent='Çalışma Araçları';study.append(title);
   }
   const button=document.createElement('button');
   button.textContent=source.querySelector('.az-gcard-title')?.textContent||source.getAttribute('aria-label');
   if(source.getAttribute('aria-disabled')==='true')button.textContent+=' · '+source.querySelector('.gg-play')?.textContent;
   button.onclick=()=>{
    options.close();
    if(eligible()&&owner===user()&&source.isConnected)source.click();
   };
   study.append(button);
  }
  study.hidden=!study.childElementCount;
  options.showModal();
  mount.setAttribute('role','dialog');mount.setAttribute('aria-modal','true');
 };
 $('#options .close').onclick=()=>options.close();
 options.onclick=e=>{
  if(e.target!==options)return;
  const r=options.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)options.close();
 };
 $('#apply').onclick=()=>{
  expanded=-1;onlyFav=false;filter=Number($('#category').value);sortOrder=Number($('#sort').value);
  $('#tools').setAttribute('aria-pressed',String(!!sortOrder));
  options.close();cards.scrollTop=0;draw();
 };
 $('#heart').onclick=()=>{onlyFav=!onlyFav;expanded=-1;filter=0;draw()};
 $('#random').onclick=()=>{
  const pool=visible().filter(o=>!o.lock&&o.target&&!o.target.disabled&&(o.category<3||plan()&&(o.category===3||o.early)));
  if(pool.length)open(pool[Math.floor(Math.random()*pool.length)].id);
  else window.yoToast?.('Bu seçimde oynanabilir oyun bulunamadı.');
 };
 [...$('.filters').children].forEach(b=>b.onclick=()=>{expanded=-1;onlyFav=b.dataset.filter==='fav';filter=onlyFav?0:Number(b.dataset.filter);cards.scrollTop=0;draw()});
 let prevThemeColor=null;
 function setTopChrome(dark){
  try{
   const meta=document.querySelector('meta[name="theme-color"]');
   if(!meta)return;
   if(dark){if(prevThemeColor===null)prevThemeColor=meta.content;meta.content='#ffffff';}
   else if(prevThemeColor!==null){meta.content=prevThemeColor;prevThemeColor=null;}
  }catch{}
 }
 function fit(){
  const nav=document.getElementById('bottomNavMobile')?.getBoundingClientRect();
  const rect=tab.getBoundingClientRect();
  const bottom=nav?.height&&nav.top>rect.top+rect.height*.5?Math.max(0,rect.bottom-nav.top+3):0;
  $('#exit').hidden=bottom>0;
  mount.classList.toggle('noNav',!bottom);
  tab.style.setProperty('--shelf-bottom','max('+bottom+'px,env(safe-area-inset-bottom,0px))');
  const topSafe='max(var(--dm-ios-top-safe,0px),var(--bi-safe-top,0px),env(safe-area-inset-top,0px))';
  tab.style.setProperty('--shelf-top',topSafe);
  mount.style.setProperty('--shelf-top',topSafe);
 }
 function hide(){
  if(options.open)options.close();
  if(dialog.open)dialog.close();
  clearInterval(quotaTimer);quotaTimer=null;cards.classList.remove('enter');
  setTopChrome(false);
  if(active){delete tab.dataset.shelfB;active=false;last='';collection=[]}
 }
 function refresh(){
  if(!eligible())return hide();
  const host=tab.querySelector('.gg-page');
  if(!host||host.dataset.ggParty!=='all')return hide();
  const list=host.querySelector('.gg-overview');
  const rows=list?[...list.children].filter(el=>el.dataset.ggSource):[];
  if(!rows.length)return hide();
  if(owner!==user()||!active){
   if(options.open)options.close();
  if(dialog.open)dialog.close();
   sortOrder=0;$('#tools').removeAttribute('aria-pressed');
   if(owner!==user()){stopWatch();quotas.clear()}
   owner=user();recent=historyRead();filter=0;onlyFav=false;search(false);last='';
   try{favorites=new Set(JSON.parse(localStorage.getItem(key())||'[]'))}catch{favorites=new Set()}
  }
  mount.classList.toggle('night',document.documentElement.dataset.dmTheme==='night');
  $('.energy').textContent=host.querySelector('[data-gg-energy]')?.textContent.split('/')[0]||'–';
  const balance=Number(host.querySelector('[data-gg-gold]')?.textContent);
  $('.gold').textContent=balance>=10000?(balance/1000).toFixed(1)+'B':String(balance||0);
  const order=[4,1,2,3];
  collection=Array.from(new Map(rows.map(row=>[row.dataset.ggSource,read(row)])).values()).sort((a,b)=>order.indexOf(a.category)-order.indexOf(b.category));
  if(!active){tab.dataset.shelfB='';cards.classList.add('enter');setTopChrome(true);fit()}
  if(!quotaTimer)quotaTimer=setInterval(()=>{if(active&&!document.hidden){updateQuota();paintRights()}},60000);
  updateQuota();
  const signature=JSON.stringify([energyMode(),plan(),cards.clientWidth,mount.clientHeight,recent,...collection.map(x=>[x.id,x.art,x.category,x.early,x.lock,x.title])]);
  if(last!==signature){draw();last=signature}else paintRights()
  if(dialog.open){const item=collection.find(x=>x.id===selection);if(item)detail(item);else dialog.close()}
  if(!active){tab.dataset.shelfB='';active=true;tab.scrollTop=0;cards.scrollTop=0}
  fit();
 }
 let queued=false;
 function schedule(){
  if(queued)return;queued=true;
  requestAnimationFrame(()=>{queued=false;try{refresh()}catch(e){hide();console.error('Oyun görünümü yüklenemedi',e)}});
 }
 new MutationObserver(schedule).observe(tab,{subtree:true,attributes:true,attributeFilter:['class','data-gg-party','data-playable'],childList:true});
 window.addEventListener('resize',schedule);
 window.addEventListener('dm:plan',schedule);
 document.addEventListener('dm:logout',()=>{stopWatch();quotas.clear();quotaScope='';hide()});
 if(window.ResizeObserver)new ResizeObserver(schedule).observe(mount);
 cards.addEventListener('animationend',e=>{if(e.animationName==='shelfUp')cards.classList.remove('enter')});
 document.addEventListener('visibilitychange',schedule);
 schedule();
})();
