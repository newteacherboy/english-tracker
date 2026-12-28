/* DijiMedu site statistics — administrator-only, live data from the site-analytics service. */
(()=>{
 'use strict';
 const ENDPOINT='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/site-analytics';
 const token=()=>{try{return JSON.parse(sessionStorage.getItem('dm_tp_session')||'null')?.teacherToken||'';}catch{return '';}};
 const isAdmin=()=>!!window.dmTeacherPortalMode&&window.dmTeacherVerifiedAdmin===true&&!!token()&&window.dmTeacherVerifiedAdminToken===token();
 const nf=new Intl.NumberFormat('tr-TR');
 const format=n=>Number.isFinite(Number(n))?nf.format(Number(n)):'—';
 let panel=null,interval=null,observer=null,observed=null,busy=false;
 const css='dialog.dm-site-stats{position:fixed;inset:0;margin:auto;width:min(960px,calc(100% - 24px));max-height:calc(100dvh - 24px);border:0;border-radius:24px;padding:0;background:#fff;color:#17233a;box-shadow:0 24px 80px #12224444;overflow:auto;font:14px/1.4 system-ui,sans-serif}dialog.dm-site-stats::backdrop{background:#15244780}.dms-inner{padding:clamp(16px,3vw,28px)}.dms-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}.dms-head h2{margin:0;font-size:clamp(22px,5vw,30px);letter-spacing:-.025em}.dms-actions{display:flex;gap:8px;align-items:center}.dms-live{font-size:12px;font-weight:800;background:#e8f8ef;color:#137744;border-radius:999px;padding:5px 10px}.dms-btn{border:1px solid #e2e7ee;padding:9px 12px;border-radius:11px;background:#fff;color:#26354a;font-weight:700;cursor:pointer}.dms-btn:disabled{opacity:.5}.dms-sub{color:#68768b;margin:6px 0 17px;font-size:13px}.dms-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.dms-card{padding:17px 14px;border:1px solid #e8ecf3;background:#f8fafc;border-radius:16px;min-width:0}.dms-card small{display:block;color:#5e6b80;font-weight:650;font-size:12px}.dms-card b{display:block;font-size:clamp(21px,4vw,32px);font-weight:850;margin-top:8px;letter-spacing:-.04em;overflow-wrap:anywhere}.dms-card.live b{color:#15954d}.dms-chart{border:1px solid #e3e8ef;border-radius:17px;margin-top:15px;padding:17px}.dms-chart h3,.dms-table h3{font-size:16px;margin:0 0 14px}.dms-bars{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:9px;height:180px;align-items:end}.dms-bar{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0;gap:4px}.dms-bar-track{height:125px;width:100%;display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid #e4e8ef}.dms-bar-fill{width:min(56%,35px);border-radius:6px 6px 0 0;background:#6355d5;min-height:2px}.dms-bar strong{font-size:11px;max-width:100%;overflow:hidden}.dms-bar small{color:#64748b;font-size:11px}.dms-table{border:1px solid #e3e8ef;border-radius:17px;margin-top:15px;padding:17px}.dms-table table{width:100%;border-collapse:collapse;font-size:12px}.dms-table th,.dms-table td{text-align:right;padding:10px 5px;border-bottom:1px solid #eef1f5}.dms-table th:first-child,.dms-table td:first-child{text-align:left;overflow-wrap:anywhere}.dms-table td:first-child{max-width:55vw}.dms-foot{color:#65728a;font-size:12px;margin:12px 0 0}.dms-error{color:#b42318;font-size:13px}.dms-status{font-size:12px;color:#68768b;margin:8px 0 0}@media(max-width:610px){.dms-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.dms-card{padding:14px 12px}.dms-bars{gap:4px}.dms-chart,.dms-table{padding:12px}.dms-bar strong{font-size:10px}}';
 function close(){clearInterval(interval);interval=null;panel?.remove();panel=null;busy=false;}
 function tile(){
  const tiles=document.querySelector('#tpDashboard .tp-real-tools');if(!tiles)return;
  const old=tiles.querySelector('[data-dms]');if(!isAdmin()){old?.remove();close();return;}if(old)return;
  const b=document.createElement('button');b.type='button';b.dataset.dms='1';b.innerHTML='<span aria-hidden="true">📊</span><strong>Site İstatistikleri</strong><small>Canlı ziyaretler ve görüntülenmeler</small>';b.onclick=open;tiles.append(b);
 }
 function watch(){tile();const dash=document.getElementById('tpDashboard');if(dash!==observed){observer?.disconnect();observed=dash;if(dash){observer=new MutationObserver(tile);observer.observe(dash,{childList:true,subtree:true});}}}
 function node(tag,txt,clazz){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(clazz)el.className=clazz;return el;}
 function pretty(page){if(page==='landing:/')return 'Ana sayfa';return String(page||'').replace(/^(blog|site):/,'').replace(/\/$/,'').replace(/^\/blog\//,'Blog / ').replace(/^\/blog$/,'Blog');}
 function paint(d,p){
  for(const key of ['active','visitors','views','downloads'])p.querySelector('[data-metric="'+key+'"]').textContent=format(d[key]);
  const series=Array.isArray(d.timeline)?d.timeline.slice(-7):[],max=Math.max(1,...series.map(x=>Number(x.visitors)||0));
  const bars=p.querySelector('.dms-bars');bars.replaceChildren();
  for(const v of series){const bar=node('div',undefined,'dms-bar');bar.append(node('strong',format(v.visitors)));const track=node('div',undefined,'dms-bar-track'),fill=node('div',undefined,'dms-bar-fill');fill.style.height=Math.max(1,Math.round(100*(Number(v.visitors)||0)/max))+'%';track.append(fill);bar.append(track,node('small',String(v.report_day).slice(5).split('-').reverse().join('.')));bars.append(bar);}
  const rows=p.querySelector('tbody');rows.replaceChildren();for(const v of (d.popular||[])){const row=node('tr');row.append(node('td',pretty(v.page)),node('td',format(v.views)),node('td',format(v.downloads)));rows.append(row);}
  if(!rows.children.length){const row=node('tr'),cell=node('td','Henüz ziyaret verisi yok.');cell.colSpan=3;row.append(cell);rows.append(row);}
  p.querySelector('.dms-status').textContent='Güncellendi: '+new Date(d.updatedAt).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  p.querySelector('.dms-error').textContent='';
 }
 async function refresh(){
  if(!panel||busy||document.visibilityState==='hidden')return;
  if(!isAdmin()){close();return;}const p=panel,t=token();busy=true;const b=p.querySelector('[data-refresh]');b.disabled=true;
  try{const r=await fetch(ENDPOINT,{method:'POST',cache:'no-store',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({op:'report',t})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.message||'İstatistikler alınamadı.');if(panel===p&&isAdmin()&&token()===t)paint(d,p);}
  catch(e){if(panel===p){p.querySelector('.dms-error').textContent=e.message||'Bağlantı kurulamadı.';p.querySelector('.dms-status').textContent='Veri alınamadı; yeniden deneyebilirsin.';}}
  finally{if(panel===p){busy=false;b.disabled=false;}}
 }
 function open(){
  if(!isAdmin()||panel)return;
  if(!document.getElementById('dm-site-stats-style')){const s=node('style',css);s.id='dm-site-stats-style';document.head.append(s);}
  panel=document.createElement('dialog');panel.className='dm-site-stats';panel.setAttribute('aria-labelledby','dms-title');panel.innerHTML='<div class="dms-inner"><header class="dms-head"><h2 id="dms-title">DijiMedu Analytics</h2><div class="dms-actions"><span class="dms-live">● Canlı</span><button type="button" class="dms-btn" data-refresh>Yenile</button><button type="button" class="dms-btn" data-close aria-label="Kapat">✕</button></div></header><p class="dms-sub">Web sitesi ve blog • Türkiye saati</p><div class="dms-cards"><div class="dms-card live"><small>Son 5 dakikada aktif</small><b data-metric="active">—</b></div><div class="dms-card"><small>Bugünkü ziyaretler</small><b data-metric="visitors">—</b></div><div class="dms-card"><small>Sayfa görüntülenmesi</small><b data-metric="views">—</b></div><div class="dms-card"><small>Dosya indirme tıklaması</small><b data-metric="downloads">—</b></div></div><section class="dms-chart"><h3>Son 7 günlük ziyaretler</h3><div class="dms-bars" role="img" aria-label="Günlük ziyaret grafiği"></div></section><section class="dms-table"><h3>Bugün en çok görüntülenen sayfalar</h3><table><thead><tr><th>Sayfa</th><th>Görüntülenme</th><th>İndirme</th></tr></thead><tbody></tbody></table></section><p class="dms-status" role="status">Veriler yükleniyor…</p><p class="dms-error" role="alert"></p><p class="dms-foot">İzin veren tarayıcı oturumları sayılır. İndirmeler tıklama sayısıdır; geçmiş tarihli veri geriye dönük oluşturulmaz.</p></div>';
  const p=panel;p.querySelector('[data-close]').onclick=close;p.querySelector('[data-refresh]').onclick=refresh;p.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(p);p.showModal();refresh();interval=setInterval(refresh,30000);
 }
 window.dmAdminSiteStatsOpen=open;
 window.addEventListener('dm:teacher-admin-role-verified',watch);document.addEventListener('dm:logout',close);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh();});
 new MutationObserver(watch).observe(document.body,{childList:true});watch();
})();