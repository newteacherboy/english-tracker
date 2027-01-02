/* =====================================================================
   Diji-Medu İngilizce · Service Worker
   Bu dosyayı index.html ile AYNI klasöre yükleyin:  /ingilizce/sw.js
   - Sayfa: önce internetten, yoksa cihazdaki son kopyadan açılır
   - JS / CSS / JSON: önce internet, yalnız bu sürüme sabitlenen sınıf dosyaları önce cihazdan
   - Görseller ve yazı tipleri: cihazdan (hızlı, internetsiz de çalışır)
   - Supabase istekleri: bu dosya karışmaz (sayfadaki katman yönetir)
   Sayfayı güncellediğinizde SURUM değerini artırın (v2, v3…).
   ===================================================================== */
const SURUM = 'diji-v868-duel-centre-level-audio-league-store-20270102';
const SAYFA = 'sayfa-' + SURUM, KAYNAK = 'kaynak-' + SURUM;
// No changed artwork in this release: retain previously cached media.
const PREVIOUS_MEDIA='kaynak-diji-v867-duel-fullscreen-20270101';
// Cached on first use; never download the A2 catalog at startup.
const LAZY_TOPIC_FILES = new Set(['konu-oyunlari-a1.js','konu-oyunlari-a2.js','topic-games-core.mjs']);
// Cache-first only for the exact URLs published by this release. Keep teacher
// navigation, authentication and unversioned links on their existing paths.
const PINNED_CLASSROOM_FILES = new Set([
  'lazy-games.js', 'teacher-classroom.js',
  'teacher-classroom.css', 'teacher-portal.css', 'word-wheel.js'
].map(file => '/ingilizce/' + file + '?v=20261207-classroom-perf'));
PINNED_CLASSROOM_FILES.add('/ingilizce/activity-ui.js?v=20261231-papi-voxel1');
// Exact static URLs only. A new query string falls through to network-first.
const PINNED_UI_FILES = new Set([
  "approved-centre.css?v=20261210-panel-back",
  "approved-game-boards.css?v=20261025-device-fit-1",
  "bilgi-islands.css?v=20261210-mobile-tab-layout",
  "character-builder.css?v=20261016-2",
  "classroom-setup.css?v=20261207-fit",
  "cumle-yarisi.css?v=20261026-mobile3-4p-fit",
  "daily-gift.css?v=20261126-frameless",
  "day-night-theme.css?v=20261212-team-ranking-category",
  "durak-baslat.css?v=20261210-all-polish",
  "eight-game-fullscreen.css?v=20261020-fit-v1",
  "experience-ui.css?v=20261113-no-auto-nudges-1",
  "faithful-eight-games.css?v=20261020-selected-art-1",
  "game-experience.css?v=20261011-wordmode",
  "game-launch.css?v=20261112-a",
  "game-result.css?v=20261209-v3",
  "games-cat-a.css?v=20261126-frameless",
  "games-v2.css?v=20261111-1",
  "halat-cekme.css?v=20261203-board-text",
  "harf-adasi.css?v=20261112-secim",
  "kelime-rallisi.css?v=20261118-curve",
  "konu-oyunlari.css?v=20261021-konu-a2-1",
  "learning-companion.css?v=20261112-sade",
  "learning-question-v1.css?v=20261120-question-report",
  "legend-profile.css?v=20261222-collection-c",
  "medupro.css?v=20261011-hud",
  "odul-animasyon.css?v=20261201-duel-parkur",
  "panel-fixes.css?v=20261018-1",
  "papi-cards.css?v=20261206-countdown",
  "papi-celebrations.css?v=20261212-welcome-sky-10h",
  "papi-chat.css?v=20261210-duel-chat-team",
  "papi-guide-content.js?v=20261129-duel-30s",
  "papi-loading.css?v=20261112-ust",
  "papi-profile.css?v=20261212-centre-dock",
  "papi-tanitim.css?v=20261201-sakin-ilk-giris",
  "papi-tuy.css?v=20261231-papi-voxel1",
  "papi-wallet.css?v=20261224-radar4",
  "parkur-map-theme-v1.css?v=20261010-levelbadge-fix",
  "parkur-purple.css?v=20261019-offline-1",
  "parkur-v4.css?v=20261222-agenda27",
  "perf-mode.css?v=20261202-board",
  "placement-bank.js?v=20261013-1",
  "play-navigation.css?v=20261018-1",
  "profile-sections.css?v=20261209-crisp-badge",
  "profile-v2.css?v=20261205-student-layout",
  "route-design-three.css?v=20261020-fixed-art-2",
  "route-graduation.css?v=20261219-document-save-2",
  "route-practice-flight.css?v=20261126-magic-words",
  "route-questions.css?v=20261125-word-art-2997",
  "sapan-duel.css?v=20261210-papi-match",
  "school-soft-cards.css?v=20261116-color-art-fix",
  "selected-play.css?v=20261011-simple-resume",
  "social-safety.css?v=20261018-readable-study-1",
  "solo-arcade.css?v=20261107-fener",
  "solo-levels.css?v=20261115-student-hero2",
  "sonuc-a.css?v=20261112-1",
  "soru-paneli-c.css?v=20261126-large-visual-match",
  "start-placement-bank.js?v=20261018-1",
  "start-placement.css?v=20261020-start-test-2",
  "store-v2.css?v=20261112-1",
  "storefront.css?v=20261113-no-collection",
  "study-ui.css?v=20261019-learn-play-1",
  "thematic-learning.css?v=20261207-durak-akisi",
  "unified-route-explorer.css?v=20261219-regions-profile-1",
  "user-card.css?v=20261205-full-avatar"
].map(file=>'/ingilizce/'+file));
const PINNED_ROUTE_FILES = new Set(["/ingilizce/content-spring.js?v=20261219-fast-route2","/ingilizce/app-js/i08-rgb.js?v=20261219-fast-route2","/ingilizce/app-js/i01-raporlarimac.js?v=20261219-fast-route2","/ingilizce/app-js/i24-oku.js?v=20261219-fast-route2","/ingilizce/thematic-learning.js?v=20261219-fast-route2","/ingilizce/portal-bootstrap.js?v=20261219-fast-route2","/ingilizce/oyna-v2.js?v=20261219-fast-route2","/ingilizce/progression-ui.js?v=20261219-fast-route2","/ingilizce/oyna-v2.css?v=20261219-fast-route2"]);
const DIS_KAYNAK = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//;
/* Ana sayfanın çevrimdışı kopyasını ASLA değiştirmemesi gereken sayfalar:
   hukuki / hesap sayfaları, deneme ve doğrulama akışları, şifre yenileme ve tüm tasarım önizlemeleri. */
const AYRI_SAYFA = /\/(?:veli-paneli|veli-kontrolu|hesap-sil|hesap-dondur|hesap-ac|gizlilik|telif|lisanslar|kullanim-kosullari|cerez|hakkinda|destek|kelime-atolyesi|misafir|hesap-dogrula|sifre-yenile)\.html$|\/[^\/]*-(?:preview(?:-inner)?|comparison|onizleme)\.html$/;

self.addEventListener('install', e => {
  // Keep the complete lightweight opening (including the inline SVG game) available offline.
  const opening=['shared-voice.js?v=20261209-unlock','papi-loading.css?v=20261112-ust','papi-loading.webp','papi-variants-v1/main.svg','holiday-splashes/papi-intro.js?v=20261206-winter','holiday-splashes/splash.js?v=20261125-rank-opening','holiday-splashes/dates.js?v=20261023-2','holiday-splashes/splash.css?v=20261121-karanfil-fullscreen'];
  e.waitUntil(Promise.all([
    caches.open(SAYFA).then(async c => {
      const fresh = await fetch('./', { cache: 'no-store' });
      if (fresh?.ok && !fresh.redirected) await c.put('./', fresh);
    }),
    caches.open(KAYNAK).then(c => c.addAll(opening))
  ]).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => /^(sayfa|kaynak)-diji-/.test(k) && k !== SAYFA && k !== KAYNAK && k !== PREVIOUS_MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  // Only immutable, public educational speech files; never cache Supabase API/auth responses.
  if (url.origin === 'https://nxfqlutulxqzqgwewssd.supabase.co' &&
      !url.search && /^\/storage\/v1\/object\/public\/ses\/(?:v1\/(?:English\/en|Turkish\/tr)-[0-9a-f]{16}|papi-video\/v2\/papi-v2-[a-z0-9_-]+)\.mp3$/.test(url.pathname) &&
      r.mode === 'cors') {
    e.respondWith(sharedVoiceResponse(e)); return;
  }
  if (url.origin===self.location.origin && (url.pathname.includes('/papi-futbol/')||url.pathname.includes('/papi-gol-duellosu/')||url.pathname.includes('/papi-balon-duellosu/')||url.pathname.includes('/papi-balikci-sinif/')||url.pathname.includes('/papi-kelime-avi/')||url.pathname.includes('/papi-dortnala/')||url.pathname.includes('/papi-vinc-operatoru/')||url.pathname.includes('/papi-kafa-kupasi/')||url.pathname.includes('/papi-farm/')||url.pathname.includes('/word-goal-3d/')||url.pathname.includes('/kale-savaslari-3d/')||url.pathname.includes('/kelime-yarisi/')||url.pathname.includes('/papi-hazine-avi/')||url.pathname.includes('/tahta/'))) return; // Farm, 3D sub-apps & smartboard pairing are never cached as the portal page.
  if (url.hostname.endsWith('supabase.co')) return;                 /* API: dokunma */
  if (url.origin === self.location.origin && r.mode !== 'navigate' &&
      (PINNED_UI_FILES.has(url.pathname + url.search)||PINNED_CLASSROOM_FILES.has(url.pathname + url.search)||PINNED_ROUTE_FILES.has(url.pathname + url.search))) {
    const cache = caches.open(KAYNAK).catch(() => null);
    const cached = cache.then(c => c?.match(r)).catch(() => null);
    const network = cached.then(hit => hit ? null : fetch(r));
    e.respondWith(cached.then(hit => hit || network));
    e.waitUntil(network.then(async response => {
      if (response?.ok && !response.redirected) {
        const copy=response.clone();
        await (await cache)?.put(r,copy);
      }
    }).catch(() => {}));
    return;
  }
  // Teacher account transition must not run an older cached authorization/UI script.
  if (url.pathname.endsWith('/teacher-portal-boot.js')) {
    e.respondWith(fetch(r,{cache:'no-store'}).catch(async()=>{
      const cached=await caches.open(KAYNAK).then(c=>c.match(r));
      return cached||Response.error();
    }));return;
  }
  // New 3D Papi must never be silently replaced by stale route scripts.
  if (/\/(?:baby-papi-webgl|route-papi-walk-feedback)\.js$/.test(url.pathname)) {
    e.respondWith(fetch(r,{cache:'no-store'}).catch(async()=>{
      const cached=await caches.open(KAYNAK).then(c=>c.match(r));
      return cached||Response.error();
    }));return;
  }
  // Premium game requires a live account check. Never serve a stale JS/CSS bundle,
  // especially while a prior iPhone WebKit renderer is recovering.
  if (/\/(?:premium-(?:word-match(?:-core)?|cloud-flight|word-blocks|intro)\.(?:js|css)|papizzle\.(?:js|css)|lazy-games\.js)$/.test(url.pathname)) {
    e.respondWith(fetch(r,{cache:'no-store'}));return;
  }
  // Leaderboard and its badge atlas must not appear stale after a deployment.
  // Network-first even on a slow connection; offline still uses last good copy.
  const LIVE_LEAGUE_FILES = /\/(?:league-ui|friends-ui|zirve-kampanya|parkur-badges)\.(?:js|css)$|\/parkur-badges\/v2\/(?:papi-01|school-02|school-03)\.webp$|\/parkur-badges\/v3\/[^\/]+\.png$/;
  if ((!self.location?.origin || url.origin === self.location.origin) && (LIVE_LEAGUE_FILES.test(url.pathname) || /\/studio-v1\/panel\.css$/.test(url.pathname) || ['/teacher-homework-studio.js','/teacher-workspace.js','/teacher-material-identity.js','/teacher-portal.js','/email-guide.js','/email-guide.css','/notice-surface.js','/notice-surface.css','/teacher-classroom.js','/teacher-classroom.css','/teacher-classes.js','/teacher-portal.css','/teacher-portal-boot.js','/teacher-owned-tools.js','/teacher-assets/approved-teacher-2.webp'].some(name => url.pathname.endsWith(name)))) {
    e.respondWith(
      fetch(r,{cache:'no-store'}).then(async response=>{
        if (response && response.ok) {
          const cached=response.clone();
          await caches.open(KAYNAK).then(c=>c.put(r,cached)).catch(()=>{});
        }
        return response;
      }).catch(async()=>{
        const cached=await caches.open(KAYNAK).then(c=>c.match(r));
        return cached||Response.error();
      })
    );
    return;
  }
  // Parent shells refresh directly and never replace the member offline page.
  if (/\/veli-paneli\.html$/.test(url.pathname)) { e.respondWith(fetch(r,{cache:'no-store'})); return; }
  // Embedded teacher exam must not receive the cached portal shell on a slow connection.
  if (url.origin === self.location.origin && /\/(?:teacher-exam\.html|exam-rich-(?:ui|core|pdf|word|transport)\.mjs)$/.test(url.pathname)) { e.respondWith(fetch(r,{cache:'no-store'})); return; }
  if (/\/papi-(?:zirve|maden|kristal|kingdom|rush|okcu)\/(?:index\.html)?$/.test(url.pathname)) return;
  if (AYRI_SAYFA.test(url.pathname)) return;                        /* Ayrı sayfalar ana sayfa önbelleğine karışmasın */
  if (url.searchParams.get('misafir') === '1') return;              /* Deneme oturumu ana sayfanın çevrimdışı kopyası değildir. */

  // Prefer fresh navigation shell and dock resources; avoid 150ms fallback to stale UI on mobile networks.
  const criticalDock = /\/(?:(?:zirve|maden|kristal|kingdom|rush|okcu)-launch\.(?:js|css)|bottom-nav(?:-v2)?\.(?:js|css)|fluid-motion\.css|exact-redesign\.css|game-pause\.js|live-word-race\.js|friends-ui\.(?:js|css)|notification-center\.(?:js|css)|papi-wallet\.(?:js|css)|durak-baslat\.(?:js|css)|kisisel-bilgiler\.js|oyna-v2\.js|member-experience\.js|daily-gift\.js|school-journey\.js|thematic-learning\.js|story-path\.js|reward-fly\.js|student-panels\.css|team-competition\.(?:js|css)|papi-dalga-sorfu\.(?:js|css)|odullu-reklam\.js|activity-ui\.(?:js|css)|duel-kale\.css|matchmaking-scoreboard\.(?:js|css)|duel-result\.(?:js|css)|progression-ui\.(?:js|css)|sapan-duel\.(?:js|css)|live-duel\.(?:js|css)|lazy-games\.js|app-js\/i07-gonder\.js)$/;
  if (url.origin === self.location.origin && (criticalDock.test(url.pathname) || (r.mode === 'navigate' && /\/ingilizce\/?$/.test(url.pathname) && url.searchParams.get('ogretmen') !== '1'))) {
    const page = r.mode === 'navigate';
    const bucket = page ? SAYFA : KAYNAK;
    const key = page ? './' : r;
    e.respondWith(boundedNetwork(e, r, bucket, key, page ? 3500 : 3000));
    return;
  }
  /* Prefer fresh responses, but an existing installation must not wait for a
     slow network. Refresh the cached copy in the background; never reload a tab. */
  if (r.mode === 'navigate') {
    // Teacher workspaces must render the latest dashboard, not the 1.2-second cached index.
    // Offline keeps the last usable copy, but online never silently replays old markup.
    if (url.origin === self.location.origin && url.searchParams.get('ogretmen') === '1') {
      e.respondWith(fetch(r,{cache:'no-store'}).then(async response=>{
        if(response?.ok)await caches.open(SAYFA).then(c=>c.put('./',response.clone())).catch(()=>{});
        return response;
      }).catch(async()=>await caches.open(SAYFA).then(c=>c.match('./'))||Response.error()));
      return;
    }
    e.respondWith(boundedNetwork(e, r, SAYFA, './', 1200));
    return;
  }
  if (url.origin === self.location.origin && (LAZY_TOPIC_FILES.has(url.pathname.split('/').at(-1)) || /\.(?:js|css|json)$/.test(url.pathname))) {
    /* [12 Kas 2026] Hız: sürüm numaralı (?v=…) JS/CSS için ağa en fazla 200 ms beklenir, sonra cihazdaki
       kopya açılır ve arka planda yenilenir (eskiden 600 ms). Sürümsüz dosyalar 600 ms'de kalır. */
    if (url.searchParams.has('v') && /\.(?:js|css)$/.test(url.pathname)) {
      e.respondWith(boundedNetwork(e, r, KAYNAK, r, 100));
      return;
    }
    e.respondWith(boundedNetwork(e, r, KAYNAK, r, 450));
    return;
  }
  /* Görseller ve yazı tipleri cihazdan anında açılır; yeni sürümde SURUM değişince yenilenir.
     Yalnız statik dosyalar: oturum/API yanıtları önbelleğe alınmaz. */
  if (DIS_KAYNAK.test(r.url) || (url.origin === self.location.origin && /\.(?:png|jpe?g|webp|svg|gif|ico|woff2?|ttf|otf)$/.test(url.pathname))) {
    e.respondWith(caches.open(KAYNAK).then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      const refreshPapi=/\/(?:papi-loading\.webp|papi-(?:welcome|help|reward)-v2\.png)$/.test(url.pathname);
      const previous=!refreshPapi&&await caches.match(r,{cacheName:PREVIOUS_MEDIA}).catch(()=>null);
      if(previous){c.put(r,previous.clone()).catch(()=>{});return previous;}
      const y = await fetch(r);
      if (y && (y.ok || y.type === 'opaque')) {
        c.put(r, y.clone()).catch(()=>{});
      }
      return y;
    }));
  }
});

async function boundedNetwork(event, request, bucket, key, budget) {
  // Register lifetime work synchronously, before opening IndexedDB-backed caches.
  const network = fetch(request, {cache:'no-store'});
  const update = network.then(async response => {
    if (response && response.ok) {
      const copy=response.clone();
      await caches.open(bucket).then(cache=>cache.put(key,copy)).catch(()=>{});
    }
  });
  event.waitUntil(update.catch(()=>{}));
  const cached=await caches.open(bucket).then(cache=>cache.match(key));
  if (!cached) return network.catch(()=>Response.error());
  let timer;
  try {
    return await Promise.race([
      network.then(response=>response && response.ok ? response : cached,()=>cached),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(cached),budget);})
    ]);
  } finally {clearTimeout(timer);}
}



// Shared audio: full object cache with byte-range support for mobile media playback.
function voiceRange(value,size){
 if(!value)return null;
 const m=/^bytes=(\d*)-(\d*)$/i.exec(value.trim());
 if(!m||(!m[1]&&!m[2])||size<1)return false;
 let start,end;
 if(!m[1]){const suffix=Number(m[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return false;start=Math.max(0,size-suffix);end=size-1;}
 else{start=Number(m[1]);end=m[2]?Number(m[2]):size-1;}
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return false;
 return [start,Math.min(size-1,end)];
}
function sharedVoiceResponse(event){
 const request=event.request;
 const range=request.headers.get('range');
 const key=new Request(request.url,{mode:'cors',credentials:'omit'});
 const cached=caches.open('dm-shared-voice-v1').then(async cache=>({cache,response:await cache.match(key)})).catch(()=>({}));
 const network=cached.then(({response})=>response?null:fetch(request).catch(()=>Response.error()));
 event.waitUntil(network.then(async response=>{
  const type=response?.headers.get('content-type')||'';
  if(!/^audio\/mpeg\b/i.test(type))return;
  const length=Number(response.headers.get('content-length'));
  if(length>1048576)return;
  const contentRange=/^bytes 0-(\d+)\/(\d+)$/.exec(response.headers.get('content-range')||'');
  const completeRange=response.status===206&&contentRange&&Number(contentRange[1])+1===Number(contentRange[2])
   &&Number(contentRange[2])<=1048576;
  if(response.status!==200&&!completeRange)return;
  const copy=response.clone();
  const full=completeRange?new Response(copy.body,{headers:{
   'Content-Type':type,'Content-Length':contentRange[2],'Accept-Ranges':'bytes'
  }}):copy;
  const {cache}=await cached;
  await cache?.put(key,full);
 }).catch(()=>{}));
 return cached.then(async ({response})=>{
  if(!response)return network;
  if(!range)return response;
  try{return await cachedVoiceRange(response,range);}catch{return fetch(request);}
 });
}
async function cachedVoiceRange(response,range){
  const bytes=await response.arrayBuffer(),size=bytes.byteLength;
  const selected=voiceRange(range,size);
  if(!selected)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  const [start,end]=selected;
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
   'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Accept-Ranges':'bytes',
   'Content-Range':'bytes '+start+'-'+end+'/'+size
  }});
}
