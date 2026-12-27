// UI validation only; the authenticated server remains authoritative.
function dmHomeworkValidate(p, today) {
  const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
  if (!p.label?.trim() || p.label.trim().length > 120 || !p.grade || !p.branch) return "Sınıfı ve program adını kontrol edin.";
  if (p.mode !== "rotate") return "Ödev konularını seçin.";
  if (!Array.isArray(p.topics) || !p.topics.length || p.topics.some(x=>!x)) return "En az bir geçerli konu seçin.";
  if (!validDate(p.start) || !validDate(p.end) || p.start > p.end || Date.parse(p.end)-Date.parse(p.start)>480*86400000 || p.end < today) return "Geçerli bir başlangıç ve bitiş tarihi seçin.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time || "") || p.time > "23:55") return "Geçerli bir Türkiye saati seçin.";
  if (!Number.isInteger(p.duration) || p.duration < 1 || p.duration > 30) return "Teslim süresi 1–30 gün olmalı.";
  if (!p.days?.length || p.days.some(d => !Number.isInteger(d) || d < 1 || d > 7)) return "En az bir gönderim günü seçin.";
  if (p.holidays?.some(d => !validDate(d))) return "Tatil tarihlerini YYYY-AA-GG biçiminde girin.";
  if (p.remind && p.duration < 2) return "Hatırlatma için teslim süresi en az 2 gün olmalı.";
  const first = p.start > today ? p.start : today;
  const stop = new Date(p.end).getTime();
  const excluded = new Set(p.holidays || []);
  let possible = false;
  // Stop early once an eligible weekday is found; bound the scan by the selected period.
  for (let t = new Date(first).getTime(); t <= stop; t += 86400000) {
    const d = new Date(t);
    if (p.days.includes(d.getUTCDay() || 7) && !excluded.has(d.toISOString().slice(0, 10))) { possible = true; break; }
  }
  if (!possible) return "Seçili tarih aralığında tatil dışında gönderim günü bulunmuyor.";
  return "";
}

function dmHomeworkFirstDate(p,today){
 if(p.mode!=='rotate'||!p.topics?.some(Boolean))return null;
 const excluded=new Set(p.holidays||[]), start=Math.max(Date.parse(p.start),Date.parse(today)),end=Date.parse(p.end);
 for(let t=start;Number.isFinite(t)&&t<=end&&t<start+481*86400000;t+=86400000){
  let d=new Date(t),day=d.toISOString().slice(0,10);
  if(p.days.includes(d.getUTCDay()||7)&&!excluded.has(day))return day;
 }return null;
}
window.DMHomeworkStudio = function(root,{request,onBack,isOwner}){
 let closed=false,busy=false,state,editing=null,view='new',draft;
 const active=()=>!closed&&isOwner();
 const el=(tag,cls='',value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;return n};
 const add=(p,tag,cls,value)=>{const n=el(tag,cls,value);p.append(n);return n};
 const b=(p,label,fn,cls='hw-secondary')=>{let n=add(p,'button',cls,label);n.type='button';n.onclick=()=>{if(active()&&!busy)fn()};return n};
 const names={rotate:'Seçtiğim konular',annual:'Eski yıllık plan',weak:'Eski eksiklere göre plan'};
 const categories={grammar:'Dil bilgisi',comm:'İletişim',pron:'Telaffuz',vocab:'Kelime'};
 const dayNames=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],longDays=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];
 const cal=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
 const dateText=d=>d?new Date(d+'T12:00:00').toLocaleDateString('tr-TR',{day:'numeric',month:'short'}):'—';
 const topicName=c=>c.topic_name.split(' — ').pop();
 const fullName=c=>c.level+' · '+(categories[c.category]||c.category)+' · '+topicName(c);
 const className=c=>c.grade+'/'+c.branch;
 const page=el('section','dm-hw-studio'),style=el('style');style.textContent=`
 @font-face{font-family:DMHomework;src:url(studio-v1/n.ttf);font-weight:700;font-display:swap}
 /* The shared worksheet dialog clips overflow. Give this tool its own bounded scroll area. */
 #dmWorksheetDialog[open]:has(> div > .dm-hw-studio){display:grid!important;grid-template-rows:auto minmax(0,1fr);min-height:0;overscroll-behavior:contain}
 #dmWorksheetDialog:has(> div > .dm-hw-studio) > .dm-teacher-page-brand{height:auto;min-height:0}
 #dmWorksheetDialog > div:has(> .dm-hw-studio){height:auto!important;min-height:0;min-width:0;overflow-y:auto!important;overflow-x:hidden;overscroll-behavior:contain;scroll-padding-block:12px;touch-action:pan-y;-webkit-overflow-scrolling:touch}
 #dmWorksheetDialog .dm-hw-studio{width:100%;max-width:1100px}
 @media(max-height:650px){.dm-hw-studio .hw-summary{position:static!important}}
 .dm-hw-studio{background:linear-gradient(#f2edff,#fcfbff);color:#241747!important;font:16px/1.4 system-ui,sans-serif;max-width:1100px;margin:auto;padding:clamp(10px,2.5vw,24px);border-radius:20px;overflow:visible}
 .dm-hw-studio *{box-sizing:border-box;min-width:0;text-shadow:none!important;-webkit-text-fill-color:currentColor}
 .dm-hw-studio [hidden]{display:none!important}.dm-hw-studio h2,.dm-hw-studio h3,.dm-hw-studio strong{color:inherit!important}.dm-hw-studio h2,.dm-hw-studio h3{font-family:DMHomework,system-ui;font-weight:700;line-height:1.16;margin:0}.dm-hw-studio h2{font-size:clamp(25px,4vw,38px)}.dm-hw-studio h3{font-size:20px}
 .dm-hw-studio p{margin:7px 0}.dm-hw-studio small,.dm-hw-studio .hw-help{color:#625475!important;font-size:14px;display:block;line-height:1.4;margin:7px 0}.dm-hw-studio button{font:700 14px/1.25 DMHomework,system-ui!important;border:0;border-radius:12px;padding:10px 12px;cursor:pointer;background:#eee7fb;color:#512b9b!important;box-shadow:none!important;min-height:42px;white-space:normal;touch-action:manipulation}.dm-hw-studio button:disabled{opacity:.5;cursor:not-allowed}
 .dm-hw-studio .hw-back{background:white;color:#4b219e!important;margin-bottom:10px}.dm-hw-studio .hw-hero{background:linear-gradient(120deg,#e1d4ff,#c9b0ff);color:#241747!important;border-radius:22px;padding:20px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 4px #7051b329}.dm-hw-studio .hw-hero img{width:90px;height:90px;object-fit:contain;flex:none}.dm-hw-studio .hw-hero p{font-weight:650;color:#473573!important}
 .dm-hw-studio .hw-tabs{display:flex;background:white;padding:5px;border-radius:16px;gap:5px;margin:18px 0 13px;box-shadow:0 4px 18px #42278512}.dm-hw-studio .hw-tabs button{flex:1;background:transparent!important;color:#675987!important}.dm-hw-studio .hw-tabs button[aria-selected=true]{background:#e8dcff!important;color:#5023bb!important}
 .dm-hw-studio .hw-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(240px,1fr);gap:14px;align-items:start}.dm-hw-studio .hw-card{background:#fff;color:#241747!important;border:1px solid #e8e1f2;border-radius:21px;padding:17px;margin:0 0 12px;box-shadow:0 4px 16px #36216b09;overflow-wrap:anywhere}
 .dm-hw-studio .hw-step{display:flex;align-items:center;gap:9px;margin-bottom:12px}.dm-hw-studio .hw-num{width:33px;height:33px;display:grid;place-items:center;background:#eee6ff;color:#602dcb;border-radius:11px;font:700 18px DMHomework;flex:none}
 .dm-hw-studio label.hw-field{display:block;color:#46375f!important;font-size:14px;font-weight:700;margin:10px 0 7px}.dm-hw-studio :is(select,input:not([type=checkbox])){display:block;width:100%;min-width:0;border:1.5px solid #d8cbed!important;border-radius:12px!important;background:#fff!important;color:#241747!important;-webkit-text-fill-color:#241747!important;padding:11px;font:inherit;min-height:44px;box-shadow:none!important}.dm-hw-studio input::placeholder{color:#716781!important;opacity:1}
 .dm-hw-studio .hw-list,.dm-hw-studio .hw-actions{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0}.dm-hw-studio .hw-list button{background:#f3f0f9!important;border:1px solid #e6dcef;color:#4c386e!important;font-size:13px!important}.dm-hw-studio .hw-list button[aria-pressed=true]{background:#dcf5e9!important;border-color:#9cddc6;color:#075e4a!important}.dm-hw-studio .hw-row{display:flex;align-items:center;gap:5px;margin:7px 0}.dm-hw-studio .hw-row span{flex:1;font-size:14px}.dm-hw-studio .hw-row button{min-height:34px;padding:5px 9px}
 .dm-hw-studio .hw-days,.dm-hw-studio .hw-segments{display:flex;gap:5px;flex-wrap:wrap}.dm-hw-studio .hw-days button,.dm-hw-studio .hw-segments button{min-width:32px;flex:1;background:#f4f1fa!important;color:#5b497a!important;padding:8px 4px}.dm-hw-studio :is(.hw-days,.hw-segments) button[aria-pressed=true]{background:#7440da!important;color:#fff!important}
 .dm-hw-studio .hw-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dm-hw-studio .hw-switch{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#f7f4fc;padding:11px;border-radius:12px;margin-top:10px;color:#241747!important}.dm-hw-studio .hw-switch strong{font-size:14px;display:block}.dm-hw-studio .hw-switch small{font-size:12px;margin:3px 0 0}.dm-hw-studio .hw-switch input{appearance:none!important;width:44px!important;height:26px!important;min-height:0!important;flex:none;background:#c5bcd6!important;border:0!important;border-radius:30px!important;position:relative;cursor:pointer}.dm-hw-studio .hw-switch input:checked{background:#7440da!important}.dm-hw-studio .hw-switch input:after{content:'';position:absolute;border-radius:50%;width:20px;height:20px;background:white;top:3px;left:3px;transition:.15s}.dm-hw-studio .hw-switch input:checked:after{transform:translateX(18px)}
 .dm-hw-studio details{margin-top:13px;border-top:1px solid #e8e1f1;padding-top:10px}.dm-hw-studio summary{font-weight:700;font-size:14px;color:#604497!important;cursor:pointer}.dm-hw-studio .hw-summary{position:sticky;top:10px}.dm-hw-studio .hw-preview{background:linear-gradient(135deg,#e2f8ef,#f1fbf8);padding:14px;border-radius:14px;margin:13px 0;color:#154f46!important}.dm-hw-studio .hw-preview strong{display:block;font-size:18px}.dm-hw-studio .hw-info{display:grid;gap:9px;margin:14px 0}.dm-hw-studio .hw-info div{display:flex;justify-content:space-between;gap:6px;border-bottom:1px solid #f0ecf6;padding-bottom:9px;color:#685982;font-size:14px}.dm-hw-studio .hw-info b{color:#291a4c!important;text-align:right;max-width:65%;overflow-wrap:anywhere}
 .dm-hw-studio button.hw-primary{width:100%;padding:13px 12px;background:linear-gradient(135deg,#9055eb,#632ec9)!important;color:#fff!important;box-shadow:0 3px #5024a9!important;font-size:16px!important}.dm-hw-studio button.hw-danger{background:#fdecef!important;color:#a12a38!important}.dm-hw-studio .hw-actions button{flex:1;width:auto}
 .dm-hw-studio .hw-plan{border:1px solid #e7deef;border-radius:15px;padding:13px;margin:10px 0}.dm-hw-studio .hw-pill{display:inline-block;background:#ddf6e9;color:#116747!important;padding:4px 9px;border-radius:99px;font-size:12px;font-weight:700;margin-bottom:7px}.dm-hw-studio .hw-pill.wait{background:#fff0cc;color:#805300!important}.dm-hw-studio .hw-pill.muted{background:#eeeaf4;color:#6b5b80!important}.dm-hw-studio .hw-notice:not(:empty){padding:12px;background:#fff0ce;color:#694d16!important;border-radius:12px;margin:10px 0}.dm-hw-studio .hw-counts{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:12px}.dm-hw-studio .hw-counts div{padding:12px;background:#fff;border-radius:13px;border:1px solid #e4daee}.dm-hw-studio .hw-counts strong{display:block;color:#6234c7!important;font:700 23px DMHomework}.dm-hw-studio .hw-counts small{font-size:12px;margin:0}
 .dm-hw-studio .hw-week{padding:10px 0;border-bottom:1px solid #eee7f4}.dm-hw-studio .hw-week p{font-size:13px;color:#625475!important}.dm-hw-studio .hw-alert{background:#fff1d0;color:#76520e!important;padding:10px;border-radius:11px;margin-top:9px;font-size:14px}
 /* Compact setup and a readable live plan summary. */
 .dm-hw-studio{background:#f5f3fa;border-radius:0;padding:clamp(12px,2vw,24px)}
 .dm-hw-studio .hw-hero{background:linear-gradient(115deg,#342061,#6341b4);color:#fff!important;border-radius:18px;padding:14px 18px;box-shadow:none}
 .dm-hw-studio .hw-hero p{color:#f0e8ff!important;font-size:14px;font-weight:500;margin:5px 0 0}.dm-hw-studio .hw-hero h2{font-size:clamp(23px,3vw,32px)}.dm-hw-studio .hw-hero img{width:72px;height:72px}
 .dm-hw-studio .hw-tabs{margin:12px 0;box-shadow:none;border:1px solid #e6dfef}.dm-hw-studio .hw-card{border-radius:16px;padding:16px;box-shadow:none}
 .dm-hw-studio .hw-summary{border-top:4px solid #7540cf}.dm-hw-studio .hw-preview{background:#e8f7ef}.dm-hw-studio .hw-days button{min-height:44px}.dm-hw-studio .hw-list button{min-height:44px}
 @media(max-width:760px){.dm-hw-studio .hw-layout{grid-template-columns:1fr;gap:7px}.dm-hw-studio .hw-summary{position:static}.dm-hw-studio .hw-card{padding:14px}.dm-hw-studio .hw-hero{padding:15px}.dm-hw-studio .hw-hero img{width:69px;height:69px}.dm-hw-studio .hw-days button{min-width:30px;font-size:12px!important}}
 @media(max-width:400px){.dm-hw-studio .hw-grid2{grid-template-columns:1fr}}
 `;
 page.append(style);b(page,'‹ İçerik Oluştur',()=>{closed=true;onBack()},'hw-back');
 const hero=add(page,'header','hw-hero'),intro=add(hero,'div');add(intro,'h2','','Akıllı Otomatik Ödev');add(intro,'p','','Sınıfını seç, konuları belirle, gönderim takvimini ayarla.');const art=add(hero,'img');art.src='studio-v1/i4.webp';art.alt='';
 const tabs=add(page,'nav','hw-tabs'),notice=add(page,'div','hw-notice'),body=add(page,'div');notice.setAttribute('role','status');
 const newTab=b(tabs,'＋ Yeni plan',()=>{if(view!=='new'){view='new';render()}}),manageTab=b(tabs,'Planlarım ve takip',()=>{view='manage';render()});
 root.replaceChildren(page);
 const reset=()=>{editing=null;notice.textContent='';const today=state.today;draft={group:0,name:'',selected:[],start:today,end:cal(today,27),time:'16:00',duration:3,days:[1],length:4,holidays:[],approval:true,remind:false};};
 const beginEdit=p=>{
  if(p.mode!=='rotate'){notice.textContent='Bu eski plan artık düzenlenemez. Duraklatabilir veya yeni plan oluşturabilirsin.';return;}
  editing=p;const span=Math.round((Date.parse(p.ends)-Date.parse(p.starts))/86400000)+1;
  draft={group:state.classes.findIndex(c=>c.grade===p.grade&&c.branch===p.branch),name:p.label,selected:p.topics.filter(Boolean).map(String),start:p.starts,end:p.ends,time:p.at_time.slice(0,5),duration:p.duration,days:[...p.weekdays],length:[14,28,56].includes(span)?span/7:0,holidays:[...p.holidays],approval:p.approval,remind:p.remind};
  view='new';render();
 };
 function payload(){let c=state.classes[draft.group]||{};return {id:editing?.id||draft.id||(draft.id=crypto.randomUUID()),...c,label:draft.name.trim()||(c.grade?'Seçtiğim konular':''),mode:'rotate',code:null,start:draft.start,end:draft.end,time:draft.time,duration:draft.duration,days:[...draft.days],topics:[...draft.selected],holidays:[...draft.holidays],approval:draft.approval,remind:draft.remind};}
 function render(){if(!active()||!state)return;body.replaceChildren();newTab.setAttribute('aria-selected',String(view==='new'));manageTab.setAttribute('aria-selected',String(view==='manage'));if(view==='manage')return renderManage();renderNew();}
 function field(parent,label,tag='input',type='text',value=''){const l=add(parent,'label','hw-field',label),n=add(l,tag);if(tag==='input')n.type=type;if(value!=null)n.value=value;n.setAttribute('aria-label',label);return n}
 function select(parent,label,options,value){const n=field(parent,label,'select');for(let [v,t] of options)n.add(new Option(t,v));n.value=String(value??'');return n}
 function section(p,n,title){let card=add(p,'article','hw-card'),head=add(card,'div','hw-step');add(head,'span','hw-num',n);add(head,'h3','',title);return card}
 function switcher(p,title,sub,value,fn){const lab=add(p,'label','hw-switch'),txt=add(lab,'div');add(txt,'strong','',title);add(txt,'small','',sub);let i=add(lab,'input');i.type='checkbox';i.checked=value;i.onchange=()=>fn(i.checked);return i}
 function renderNew(){
  if(!state.classes.length||!state.catalog.length){add(body,'p','hw-alert','Önce öğrencisi olan bir sınıf ve aktif ders gerekiyor.');return}
  const layout=add(body,'div','hw-layout'),left=add(layout,'div'),summary=add(layout,'aside','hw-card hw-summary');
  const classCard=section(left,'1','Kimlere gönderilsin?'),options=state.classes.map((c,i)=>[i,className(c)]);
  if(draft.group<0)options.unshift(['-1','Sınıf seçin']);
  const group=select(classCard,'Sınıf',options,draft.group);group.onchange=()=>{draft.group=+group.value;refresh()};
  const topicCard=section(left,'2','Ödev konularını seç'),area=add(topicCard,'div');
  function drawTopic(){
   add(area,'p','hw-help','Her başarılı gönderimde sıradaki ders bütün sınıfa verilir; liste bitince başa dönülür.');
   add(area,'small','hw-help','Ödevler mevcut A1–B2 ders ve test içeriklerinden seçilir; yeni sorular üretilmez.');
    const filter=field(area,'Konu ara','input','search');filter.placeholder='Örn. geniş zaman, family, A1';
   const chips=add(area,'div','hw-list'),more=b(area,'Daha fazla konu göster',()=>{limit+=12;drawChips()});
   const list=add(area,'div');let limit=12;
   function drawChips(){
    let q=filter.value.trim().toLocaleLowerCase('tr'),matches=state.catalog.filter(c=>(c.topic_name+' '+fullName(c)).toLocaleLowerCase('tr').includes(q));
    chips.replaceChildren();
    for(const c of matches.slice(0,limit)){
     const id=String(c.id),picked=draft.selected.includes(id);
     const n=b(chips,(picked?'✓ ':'+ ')+c.level+' · '+topicName(c),()=>{draft.selected=picked?draft.selected.filter(x=>x!==id):[...draft.selected,id];drawChips();listDraw();refresh()});n.setAttribute('aria-pressed',String(picked));
    }
    if(!matches.length)add(chips,'small','hw-help','Eşleşen konu yok.');
    more.hidden=matches.length<=limit;
   }
   function listDraw(){list.replaceChildren();if(!draft.selected.length)add(list,'small','hw-help','Henüz konu seçilmedi.');else add(list,'strong','','Seçilen konular');draft.selected.forEach((id,i)=>{let row=add(list,'div','hw-row');add(row,'span','',(i+1)+'. '+(state.catalog.find(c=>String(c.id)===id)?.topic_name||id));for(const [delta,label] of [[-1,'↑'],[1,'↓']])if(draft.selected[i+delta]){let n=b(row,label,()=>{[draft.selected[i],draft.selected[i+delta]]=[draft.selected[i+delta],draft.selected[i]];listDraw();refresh()});n.setAttribute('aria-label',delta<0?'Konuyu yukarı taşı':'Konuyu aşağı taşı')}b(row,'Kaldır',()=>{draft.selected.splice(i,1);drawChips();listDraw();refresh()})})}
   filter.oninput=()=>{limit=12;drawChips()};drawChips();listDraw();
  }
  const timing=section(left,'3','Gönderim takvimi');add(timing,'label','hw-field','Her hafta hangi gün?');const weekdays=add(timing,'div','hw-days');function drawDays(){weekdays.replaceChildren();dayNames.forEach((name,i)=>{let n=b(weekdays,name,()=>{draft.days=draft.days.includes(i+1)?draft.days.filter(d=>d!==i+1):[...draft.days,i+1].sort();drawDays();refresh()});n.setAttribute('aria-pressed',String(draft.days.includes(i+1)))})}drawDays();
  const grid=add(timing,'div','hw-grid2'),time=field(grid,'Saat (Türkiye)','input','time',draft.time),duration=select(grid,'Teslim süresi',Array.from({length:30},(_,i)=>[i+1,(i+1)+' gün']),draft.duration);
  add(timing,'small','hw-help','Sunucu her 5 dakikada bir kontrol eder; panel kapalı olsa da çalışır. Teslim süresi gönderim tarihinden itibaren hesaplanır.');
   time.max='23:55';time.oninput=()=>{draft.time=time.value;refresh()};duration.onchange=()=>{draft.duration=+duration.value;refresh()};
  add(timing,'label','hw-field','Program ne kadar sürsün?');const lengths=add(timing,'div','hw-segments');
  function drawLengths(){lengths.replaceChildren();for(let n of [2,4,8,0]){let x=b(lengths,n?n+' hafta':'Özel',()=>{draft.length=n;if(n){draft.end=cal(draft.start,n*7-1);end.value=draft.end;}else advanced.open=true;drawLengths();refresh()});x.setAttribute('aria-pressed',String(draft.length===n))}}drawLengths();
  switcher(timing,'Göndermeden önce onayımı iste','Açıksa Planlarım ve takibim ekranında aynı gün onay vermen gerekir. Kapalıysa sunucu otomatik gönderir.',draft.approval,v=>{draft.approval=v;refresh()});
  const advanced=add(timing,'details');add(advanced,'summary','','Diğer ayarlar');advanced.open=draft.length===0;
  const dates=add(advanced,'div','hw-grid2'),start=field(dates,'Başlangıç','input','date',draft.start),end=field(dates,'Bitiş','input','date',draft.end);
  start.onchange=()=>{if(!start.value)return;draft.start=start.value;if(draft.length){draft.end=cal(draft.start,draft.length*7-1);end.value=draft.end}refresh()};
  end.onchange=()=>{draft.end=end.value;draft.length=0;drawLengths();refresh()};
  const label=field(advanced,'Plan adı (isteğe bağlı)','input','text',draft.name);label.maxLength=120;label.placeholder='Otomatik oluşturulur';label.oninput=()=>{draft.name=label.value;refresh()};
  const holiday=field(advanced,'Ödev gönderilmeyecek tarih','input','date'),holidayList=add(advanced,'div','hw-list');
  function holidays(){holidayList.replaceChildren();for(const h of draft.holidays){b(holidayList,dateText(h)+' ×',()=>{draft.holidays=draft.holidays.filter(x=>x!==h);holidays();refresh()})}}holidays();b(advanced,'+ Tatil günü ekle',()=>{if(holiday.value&&!draft.holidays.includes(holiday.value)){draft.holidays.push(holiday.value);holidays();refresh()}});
  switcher(advanced,'Ödev hatırlatması','Teslimden bir gün önce 16.00 (en az 2 gün teslim süresi).',draft.remind,v=>{draft.remind=v;refresh()});
  add(summary,'h3','',editing?'Değişiklik özeti':'Ödev planın');const preview=add(summary,'div','hw-preview'),info=add(summary,'div','hw-info'),save=b(summary,editing?'Değişiklikleri kaydet':'Ödev planını başlat',()=>{const p=payload(),error=dmHomeworkValidate(p,state.today);if(error){notice.textContent=error;return}if(!dmHomeworkFirstDate(p,state.today)){notice.textContent='Seçili günlerde eşleşen ödev bulunmuyor.';return}if(editing&&!confirm('Gönderilmiş ödevler korunur. Bekleyen onay yeniden hazırlanabilir. Kaydedilsin mi?'))return;if(!p.approval&&!confirm('Bu program öğrencilere onay almadan otomatik ödev gönderecek. Devam edilsin mi?'))return;run(editing?'edit':'create',p)},'hw-primary'),help=add(summary,'small','hw-help');
  if(editing)b(summary,'Vazgeç',()=>{reset();view='manage';render()});
  function refresh(){const p=payload(),error=dmHomeworkValidate(p,state.today),next=dmHomeworkFirstDate(p,state.today);preview.replaceChildren();add(preview,'strong','',next?dateText(next)+' · '+longDays[(new Date(next).getUTCDay()+6)%7]:'İlk ödev henüz belirlenmedi');add(preview,'span','',next?p.time+' · İlk uygun gönderim':'Sınıf, konu ve gün seçimini kontrol et');info.replaceChildren();for(const [key,val] of [['Sınıf',p.grade?className(p):'Seçin'],['Seçilen konular',p.topics.length+' konu'],['Gönderim günleri',p.days.map(d=>dayNames[d-1]).join(', ')||'Seçin'],['Teslim',p.duration+' gün'],['Program',dateText(p.start)+' – '+dateText(p.end)],['Gönderim',p.approval?'Önce onay':'Otomatik gönder']]){let row=add(info,'div');add(row,'span','',key);add(row,'b','',val)}save.disabled=!!error||!next;help.textContent=error||(next?(p.approval?'Onay vermeden hiçbir ödev gönderilmez.':'Seçilen gün ve saatte otomatik gönderilir.'):'Uygun konu ve gönderim günü yok.');}
  drawTopic();refresh();
 }
 function renderManage(){
  let counts=add(body,'div','hw-counts');for(const [n,t] of [[state.plans.filter(p=>p.enabled&&p.ends>=state.today).length,'Aktif plan'],[state.runs.filter(r=>r.state==='pending').length,'Onay bekliyor'],[state.runs.filter(r=>r.state==='sent').length,'Gönderilen ödev']]){let d=add(counts,'div');add(d,'strong','',n);add(d,'small','',t)}
  let grid=add(body,'div','hw-layout'),runs=add(grid,'article','hw-card'),plans=add(grid,'article','hw-card');add(runs,'h3','','Gönderim takibi');add(runs,'small','hw-help','Ödevin konusu ve öğrenci sayısı burada görünür. Onay bekleyen ödevleri aynı gün onaylayabilir veya atlayabilirsin.');b(runs,'Yenile',()=>run());
  if(!state.runs.length)add(runs,'p','hw-help','Henüz gönderim kaydı yok.');
  for(const r of state.runs){let c=add(runs,'div','hw-plan');add(c,'span','hw-pill '+(r.state==='pending'?'wait':r.state==='sent'?'':'muted'),({pending:'Onay bekliyor',sent:'Gönderildi',expired:'Süresi doldu',cancelled:'Atlandı',empty:'Uygun içerik yok'})[r.state]||r.state);add(c,'h3','',r.label);add(c,'small','',dateText(r.day));add(c,'p','',r.summary||'Uygun öğrenci veya konu bulunamadı.');if(r.state==='pending'){let a=add(c,'div','hw-actions');for(const [op,label] of [['approve','Onayla ve gönder'],['cancel','Atla']])b(a,label,()=>{if(confirm(op==='approve'?'Bu ödevi öğrencilere göndermek istiyor musunuz?':'Bu gönderimi atlamak istiyor musunuz?'))run(op,{id:r.plan,day:r.day,key:r.created_key})},op==='approve'?'hw-primary':'hw-danger')}else if(r.state==='sent')add(c,'small','',r.done+' / '+(r.total??0)+' tamamlandı')}
  add(plans,'h3','','Planlarım');if(!state.plans.length)add(plans,'p','hw-help','Henüz plan yok. Yeni ödev planı oluşturarak başla.');
  for(const p of state.plans){let c=add(plans,'div','hw-plan');add(c,'span','hw-pill '+(p.enabled&&p.ends>=state.today?'':'muted'),p.ends<state.today?'Tamamlandı':p.enabled?'Aktif':'Duraklatıldı');add(c,'h3','',p.label.startsWith(p.grade+'/'+p.branch+' · ')?p.label:p.grade+'/'+p.branch+' · '+p.label);add(c,'p','',p.weekdays.map(d=>dayNames[d-1]).join(', ')+' · '+p.at_time.slice(0,5)+' · '+(p.approval?'Önce onay':'Otomatik gönder'));add(c,'small','',names[p.mode]+' · '+dateText(p.starts)+' – '+dateText(p.ends));let a=add(c,'div','hw-actions');if(p.mode==='rotate')b(a,'Düzenle',()=>beginEdit(p));else add(c,'p','hw-help','Eski plan korunuyor; yeni plan oluşturabilirsin.');if(p.enabled||p.mode==='rotate')b(a,p.enabled?'Duraklat':'Devam et',()=>{if(p.enabled||confirm('Program yeniden etkinleşecek. Devam edilsin mi?'))run(p.enabled?'pause':'resume',{id:p.id})})}
  b(body,'+ Yeni ödev planı',()=>{reset();view='new';render()},'hw-primary');
 }
 async function run(op='list',data={}){
  if(!active()||busy)return;busy=true;let saved=false;notice.textContent='Yükleniyor…';
  const prior=Array.from(page.querySelectorAll('button'),n=>[n,n.disabled]);prior.forEach(([n])=>n.disabled=true);
  try{
   if(op!=='list'){await request(op,data);saved=true;}
   if(!active())return;
   const next=await request('list');if(!active())return;
   state={...next,classes:next.classes||[],catalog:next.catalog||[],plans:next.plans||[],runs:next.runs||[]};
   if(!draft||op==='create'||op==='edit'){reset();view=state.plans.length||state.runs.some(r=>r.state==='pending')?'manage':'new'}
   notice.textContent=({list:'',approve:'Gönderim onayı kaydedildi.',cancel:'Gönderim atlandı.',pause:'Plan duraklatıldı.',resume:'Plan yeniden etkinleştirildi.'})[op]??'Ödev planı kaydedildi.';
   render();page.scrollIntoView?.({block:'start'});
  }catch(e){if(active()){notice.textContent=saved?'İşlem kaydedildi ancak liste güncellenemedi. Yenile ile kontrol edin; tekrar göndermeyin.':({premium:'Yıllık Öğretmen Premium Pro üyeliği gerekiyor.',invalid:'Sınıf, tarih ve konu seçimlerini kontrol et.',expired:'Onay süresi doldu veya plan duraklatıldı.'})[e.message]||'İşlem tamamlanamadı. Oturumu ve bağlantıyı kontrol et.';if(saved){body.replaceChildren();b(body,'Yenile',()=>{draft=null;run()})}else if(!state)b(body,'Yenile',()=>run());}}
  finally{busy=false;prior.forEach(([n,was])=>{if(n.isConnected)n.disabled=was})}
 }
 run();return()=>{closed=true;page.remove()};
};
