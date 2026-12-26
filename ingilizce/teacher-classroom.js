(() => {
  'use strict';

  const API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/';
  const assets = 'teacher-dashboard-assets/';
  const groups = [
    ['games', 'Oyunlar', 'games'], ['study', 'Ders Çalış', 'book'],
    ['schoolPath', 'Okul Yolum', 'school'], ['learningPath', 'Öğrenme Yolu', 'leaf']
  ];
  const tabs = { overview: 'Özet', students: 'Öğrenciler', learning: 'Öğrenme', share: 'Paylaş' };
  const fields = { reading_score: 'Okuma', writing_score: 'Yazma', vocabulary_score: 'Kelime', speaking_score: 'Konuşma', grammar_score: 'Dil bilgisi' };
  const gameLabels = { ky:'Kelime Yarışması', jp:'Jeopardy', hafiza:'Hafıza', bosluk:'Boşluk Doldurma', yagmur:'Kelime Yağmuru', asmaca:'Adam Asmaca', kelimebul:'Kelime Bul', eslestirme:'Eşleştirme', tren:'Cümle Treni', dikte:'Dikte', cumle:'Cümle Kurma', ralli:'Kelime Rallisi', sapan_firtinasi:'Papi Sapan Fırtınası', kelime_golu:'Kelime Golü' };
  const number = new Intl.NumberFormat('tr-TR');
  const dateTime = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' });
  const dateOnly = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeZone: 'Europe/Istanbul' });
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const num = value => number.format(Number(value) || 0);
  const percent = value => value == null ? '—' : '%' + num(value);
  const date = (value, time = false) => value && Number.isFinite(Date.parse(value)) ? (time ? dateTime : dateOnly).format(new Date(value)) : '—';
  const name = person => person.fullName || person.username || 'Öğrenci';
  const classLabel = c => c ? c.classNo + '-' + c.branch + (c.name ? ' · ' + c.name : '') : '';
  const icon = file => '<img src="' + assets + file + '.svg" width="24" height="24" alt="" aria-hidden="true">';
  const session = () => {
    try { return JSON.parse(sessionStorage.getItem('dm_tp_session') || 'null')?.teacherToken || sessionStorage.getItem('ing_ogr_token') || ''; }
    catch { return ''; }
  };
  let page, body, owner, classes, report, controller, current, previousFocus, detail, selected, printable, pdfLibrary;
  const desktop=window.matchMedia('(min-width: 1030px)');
  const native=()=>Boolean(window.Capacitor?.isNativePlatform?.());
  let state, snapshot, refreshPending = false;
  const snapshotAge = 30000;

  async function request(action, data = {}, signal, service = 'teacher-classes') {
    if (!owner || owner !== session()) throw Error('Öğretmen oturumun değişti. Sınıfım ekranını yeniden aç.');
    const requestController = new AbortController();
    const abort = () => requestController.abort();
    const timer = setTimeout(() => requestController.abort(new DOMException('Bağlantı zaman aşımına uğradı.','TimeoutError')),20000);
    if(signal?.aborted)abort();
    signal?.addEventListener('abort',abort,{once:true});
    try {
      const response = await fetch(API + service, {
        method: 'POST', headers: { 'content-type':'application/json', 'x-diji-token':owner },
        body: JSON.stringify(service === 'diji-api' ? { islem:action, t:owner, ...data } : { action, ...data }),
        signal: requestController.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw Object.assign(Error(result.mesaj || 'Veriler alınamadı. Tekrar dene.'),{status:response.status});
      return result;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort',abort);
    }
  }

  function close() {
    controller?.abort();
    detail?.close();
    page?.remove();
    page = body = detail = null;
    selected = null;
    refreshPending = false;
    report = classes = current = null;
    document.body.classList.remove('tp-league-active','tcw-mobile-detail');
    window.dmTeacherDockSync?.();
  }

  function open(options = {}) {
    if (owner !== session()) {
      if (page) close();
      snapshot = state = null;
    }
    if (page && !options.tab && !options.classId) {
      page.scrollTo({ top:0, behavior:'smooth' });
      return;
    }
    if (!page) {
      const style=document.querySelector('link[href*="teacher-classroom.css"]');
      if(style?.media==='print')style.media='all';
      owner = session();
      if (!owner) return window.yoToast?.('Öğretmen oturumunla giriş yap.');
      previousFocus = document.activeElement;
      page = document.createElement('section');
      page.id = 'dmTeacherClassroom';
      page.setAttribute('aria-label','Sınıfım');
      page.innerHTML = '<div class="tcw-wrap"><div data-tcw-head></div><p class="tcw-muted" data-tcw-sync role="status" hidden></p><section data-tcw-body></section></div>';
      document.body.append(page);
      document.body.classList.add('tp-league-active');
      window.dmTeacherDockSync?.();
      body = page.querySelector('[data-tcw-body]');
      page.addEventListener('click', onClick);
      page.addEventListener('change', onChange);
      page.addEventListener('input', onInput);
      page.addEventListener('focusout',()=>queueMicrotask(paintRefresh));
    }
    state = {
      tab:tabs[options.tab] ? options.tab : state?.tab || 'overview',
      classId:options.classId || state?.classId || '',
      days:state?.days || 7, search:'', filter:'all', sort:'name'
    };
    const cached = snapshot?.owner === owner && snapshot.classId === state.classId &&
      snapshot.days === state.days && Date.now() - snapshot.time <= snapshotAge && snapshot;
    if (cached) {
      ({classes,current,report} = cached);
      header();
      render();
    }
    const requested=state;
    void load(true, Boolean(cached)).then(()=>{
      if(options.roster && state===requested && page && !detail && owner===session() && current?.id===options.classId)
        void manageRoster(current);
    });
    page.querySelector('h1')?.focus({preventScroll:true});
  }

  function header() {
    if (!page) return;
    const classOptions = (classes?.classes || []).map(c => '<option value="'+esc(c.id)+'" '+(c.id===state.classId?'selected':'')+'>'+esc(classLabel(c))+'</option>').join('');
    page.querySelector('[data-tcw-head]').innerHTML =
      '<header class="tcw-head"><div class="tcw-title"><span class="tcw-title-icon">'+icon('school')+'</span><h1 tabindex="-1">Sınıfım</h1></div>'+
      '<div class="tcw-head-actions"><button type="button" class="tcw-manage" data-tcw="manage">'+icon('school')+' <span>Sınıfı Yönet</span></button>'+
      '<button type="button" class="tcw-refresh" data-tcw="refresh" aria-label="Verileri yenile" title="Verileri yenile">↻</button>'+
      (!window.dmTeacherPortalMode&&!document.getElementById('tpTeacherDock')?'<button type="button" class="tcw-close" data-tcw="close" aria-label="Sınıfım ekranını kapat">×</button>':'')+'</div></header>'+
      (classOptions ? '<div class="tcw-selectors"><label><span class="tcw-sr">Sınıf</span><select data-tcw-class>'+classOptions+'</select></label>'+
      '<label><span class="tcw-sr">Dönem</span><select data-tcw-days><option value="7">Son 7 gün</option><option value="30" '+(state.days===30?'selected':'')+'>Son 30 gün'+(classes?.plan==='free'?' · Premium Pro':'')+'</option></select></label></div>':'')+
      '<nav class="tcw-tabs" aria-label="Sınıfım bölümleri">'+Object.entries(tabs).map(([k,text])=>'<button type="button" data-tab="'+k+'" aria-pressed="'+(state.tab===k)+'">'+text+'</button>').join('')+'</nav>';
  }

  function syncMessage(message = '') {
    const label = page?.querySelector('[data-tcw-sync]');
    if (!label) return;
    label.hidden = !message;
    label.textContent = message;
  }

  async function load(refreshClasses = false, keepView = false) {
    controller?.abort();
    controller = new AbortController();
    const signal = controller.signal;
    const token = owner;
    const isCurrent = () => !signal.aborted && page && token === session();
    syncMessage();
    refreshPending = false;
    if (!keepView) {
      detail?.close();
      report = current = null;
      header();
      body.innerHTML = '<div class="tcw-state" role="status">Sınıf verileri yükleniyor…</div>';
    }
    try {
      const list = refreshClasses || !classes ? await request('list', {}, signal) : classes;
      if (!isCurrent()) return;
      const next = list.classes.find(c => c.id === state.classId) || list.classes[0];
      if (!next) {
        snapshot = report = current = null;
        classes = list;
        state.classId = '';
        if (list.plan === 'free') state.days = 7;
        header();
        body.innerHTML = '<div class="tcw-state">'+icon('school')+'<h2>İlk sınıfını oluştur</h2><p>Şubeni eklediğinde öğrenci listesi ve raporlar burada açılır.</p>'+
          (list.unassigned?.length ? '<p>'+num(list.unassigned.length)+' öğrencinin henüz tanımlı bir sınıfı yok.</p>' : '')+
          '<button class="tcw-primary" data-tcw="manage">Sınıfı Yönet</button></div>';
        return;
      }
      const days = list.plan === 'free' ? 7 : state.days;
      const sameScope = next.id === state.classId && days === state.days && list.plan === classes?.plan;
      if (keepView && !sameScope) {
        snapshot = report = current = null;
        detail?.close();
        keepView = false;
        body.innerHTML = '<div class="tcw-state" role="status">Sınıf verileri yükleniyor…</div>';
      }
      if (!keepView) {
        classes = list;
        current = next;
        state.classId = next.id;
        state.days = days;
        header();
      }
      const data = await request('workspace', {classId:next.id,days}, signal);
      if (!isCurrent()) return;
      const changed = !keepView || JSON.stringify(report) !== JSON.stringify(data) ||
        JSON.stringify(classes) !== JSON.stringify(list);
      classes = list;
      current = next;
      report = data;
      state.days = data.days;
      snapshot = {owner:token,classId:next.id,days:data.days,classes:list,current:next,report:data,time:Date.now()};
      if (changed) {
        refreshPending = true;
        paintRefresh();
      }
    } catch (error) {
      if (!isCurrent()) return;
      if (keepView && ![401,403,404].includes(error.status)) {
        syncMessage('Sınıf verileri yenilenemedi. Son alınan veriler gösteriliyor.');
        return;
      }
      snapshot = report = current = null;
      detail?.close();
      body.innerHTML = '<div class="tcw-state" role="alert"><h2>Sınıf verileri alınamadı</h2><p>'+esc(error.name==='TimeoutError'?'Bağlantı zaman aşımına uğradı.':error.message)+'</p><button class="tcw-primary" data-tcw="refresh">Tekrar dene</button></div>';
    }
  }

  function paintRefresh() {
    if (!refreshPending || !page || !report || detail) return;
    const focus = document.activeElement;
    if (page.contains(focus) && focus.matches('input,select,textarea')) return;
    refreshPending = false;
    const tab = focus?.dataset.tab;
    const action = focus?.dataset.tcw;
    header();
    render();
    if (focus?.tagName === 'H1') page.querySelector('h1')?.focus({preventScroll:true});
    else if (tab || action) {
      [...page.querySelectorAll('[data-tab],[data-tcw]')].find(button=>
        tab ? button.dataset.tab===tab : button.dataset.tcw===action
      )?.focus({preventScroll:true});
    }
  }

  function invalidate() {
    snapshot = null;
    if (page && owner === session()) void load(true, Boolean(report));
  }

  const hasPremium = () => classes?.plan === 'premium_pro';
  const hasHistory = () => classes?.plan === 'pro' || hasPremium();

  function attention(person) {
    if (!report || !person) return '';
    const days = Number(report.days || state?.days || 7);
    const cutoff = Date.parse(report.to) - days * 86400000;
    if (Date.parse(person.joinedAt) < cutoff && (!person.lastActivity || Date.parse(person.lastActivity) < cutoff)) return 'Son ' + num(days) + ' günde etkinlik yok';
    const answers = Number(person.totalCorrect || 0) + Number(person.totalWrong || 0);
    if (answers >= 20 && person.accuracy < 50) return 'Kaydedilen cevaplarda doğruluk '+percent(person.accuracy);
    return '';
  }

  function metric(label, value, file, tone, action, note = '') {
    return '<button type="button" class="tcw-metric '+tone+'" data-tcw="'+action+'">'+icon(file)+'<span>'+label+'</span><strong>'+value+'</strong>'+(note?'<small>'+note+'</small>':'')+'</button>';
  }

  function overview() {
    const { summary:s, studentCount:n, students } = report;
    const attentionList = students.filter(attention);
    const change = s.prevAccuracy != null && s.accuracy != null ? s.accuracy-s.prevAccuracy : null;
    const trend = hasHistory() && change != null ? 'Önceki dönem: '+(change>=0?'+':'')+num(change)+' puan' : '';
    return '<div class="tcw-metrics">'+metric('Aktif öğrenci',num(s.active)+'/'+num(n),'people','mint','active')+
      metric('Doğruluk',percent(s.accuracy),'chart','lilac','learning',trend)+
      metric('Ödev teslimi',s.homeworkExpected?num(s.homeworkDone)+'/'+num(s.homeworkExpected):'—','clipboard','mint','missing','Teslim / beklenen')+
      metric('Takip gerekli',num(attentionList.length),'bolt','coral','attention')+'</div>'+
      '<div class="tcw-overview"><section class="tcw-card tcw-overview-list"><div class="tcw-card-head"><h2>'+icon('people')+' Öğrenciler</h2><span>'+num(n)+' öğrenci</span></div>'+
      roster({items:students.slice(0,5)})+'<button type="button" class="tcw-link" data-tcw="students">Tüm öğrencileri gör <span aria-hidden="true">›</span></button></section>'+
      '<div class="tcw-stack"><section class="tcw-card tcw-attention"><div class="tcw-card-head"><h2>Takip gerekli</h2><span>'+num(attentionList.length)+' öğrenci</span></div>'+
      (attentionList.length ? '<div class="tcw-simple-list">'+attentionList.slice(0,3).map(p=>'<button type="button" data-student="'+esc(p.id)+'"><span><b>'+esc(name(p))+'</b><small>'+esc(attention(p))+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>' : '<p class="tcw-muted">Takip uyarısı yok.</p>')+
      '</section><section class="tcw-card"><div class="tcw-card-head"><h2>'+icon('book')+' Zorlanılan konular</h2></div>'+
      (report.weakTopics?.length ? '<div class="tcw-simple-list">'+report.weakTopics.slice(0,3).map((t,i)=>'<button type="button" data-topic="'+i+'"><span><b>'+esc(t.topic)+'</b><small>'+num(t.students)+' öğrenci</small></span><span>'+num(t.wrong)+' yanlış</span></button>').join('')+'</div>' : '<p class="tcw-muted">Bu dönem kayıtlı konu verisi yok.</p>')+'</section></div></div>';
  }

  function roster({items, ranks = false, hideAttention = false}) {
    if (!items.length) return '<p class="tcw-muted tcw-no-list">Bu görünümde öğrenci bulunamadı.</p>';
    return '<div class="tcw-roster"><div class="tcw-roster-head"><span>Öğrenci</span><span>Doğruluk</span><span>Ödev</span><span>Son etkinlik</span></div>'+
      items.map((p,i)=>'<button type="button" class="tcw-student-row" data-student="'+esc(p.id)+'" '+(selected===p.id?'aria-current="true"':'')+'><span class="tcw-person">'+
        '<span class="tcw-avatar" aria-hidden="true">'+esc(ranks ? i+1 : name(p).slice(0,1).toLocaleUpperCase('tr-TR'))+'</span><span><b>'+esc(name(p))+'</b>'+
        (!hideAttention && attention(p)?'<small>'+esc(attention(p))+'</small>':'')+'</span></span><span class="tcw-score"><span class="tcw-mobile-label">Doğruluk </span>'+percent(p.accuracy)+'</span>'+
        '<span class="tcw-cell"><span class="tcw-mobile-label">Ödev </span>'+(p.homeworkExpected?num(p.homeworkDone)+'/'+num(p.homeworkExpected):'—')+'</span>'+
        '<span class="tcw-last"><span class="tcw-mobile-label">Son etkinlik </span>'+esc(p.lastActivity?date(p.lastActivity,true):'Bu dönemde yok')+'</span></button>').join('')+'</div>';
  }

  function filtered() {
    const query = state.search.trim().toLocaleLowerCase('tr-TR');
    const items = report.students.filter(p =>
      (!query || (name(p)+' '+p.username).toLocaleLowerCase('tr-TR').includes(query)) &&
      (state.filter==='attention' ? !!attention(p) : state.filter==='missing' ? p.homeworkExpected>p.homeworkDone : state.filter==='active' ? !!p.lastActivity : true));
    const sorters = {
      name:(a,b)=>name(a).localeCompare(name(b),'tr'),
      accuracy:(a,b)=>(b.accuracy??-1)-(a.accuracy??-1),
      correct:(a,b)=>b.totalCorrect-a.totalCorrect,
      homework:(a,b)=>(b.homeworkExpected?b.homeworkDone/b.homeworkExpected:-1)-(a.homeworkExpected?a.homeworkDone/a.homeworkExpected:-1),
      activity:(a,b)=>(Date.parse(b.lastActivity)||0)-(Date.parse(a.lastActivity)||0),
      time:(a,b)=>b.minutes-a.minutes,
      levels:(a,b)=>b.levels-a.levels,
      streak:(a,b)=>b.streak-a.streak,
      xp:(a,b)=>b.xp-a.xp
    };
    return items.sort((a,b)=>sorters[state.sort](a,b)||sorters.name(a,b));
  }

  function studentsView() {
    const sorts = {name:'Ada göre', accuracy:'Doğruluk', correct:'Doğru cevap', homework:'Ödev tamamlama', activity:'Son etkinlik', time:'Oyun süresi', levels:'Tamamlanan durak', streak:'Çalışma serisi', xp:'Toplam XP'};
    const s=report.summary;
    const snapshot='<div class="tcw-snapshot"><span><b>'+num(s.active)+'/'+num(report.studentCount)+'</b> aktif</span><span><b>'+percent(s.accuracy)+'</b> doğruluk</span><span><b>'+num(s.homeworkDone)+'/'+num(s.homeworkExpected)+'</b> teslim</span><span><b>'+num(report.students.filter(attention).length)+'</b> takip gerekli</span></div>';
    return '<section class="tcw-card tcw-roster-card"><div class="tcw-card-head"><h2>'+icon('people')+' Öğrenciler</h2><span>'+num(report.studentCount)+' öğrenci</span></div>'+
      snapshot+'<div class="tcw-tools"><input data-tcw-search type="search" aria-label="Öğrenci ara" placeholder="Öğrenci ara" value="'+esc(state.search)+'"><select data-tcw-sort aria-label="Öğrenci sıralaması">'+
      Object.entries(sorts).map(([id,label])=>'<option value="'+id+'" '+(state.sort===id?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
      '<div class="tcw-filters" aria-label="Öğrenci filtreleri">'+Object.entries({all:'Tümü',attention:'Takip gerekli',missing:'Ödevi eksik',active:'Aktif'}).map(([k,l])=>'<button data-filter="'+k+'" aria-pressed="'+(state.filter===k)+'">'+l+'</button>').join('')+'</div>'+
      '<div data-tcw-list>'+roster({items:filtered(),ranks:state.sort!=='name'})+'</div>'+
      '<div class="tcw-actions"><button class="tcw-secondary" data-tcw="board">Tahtaya yansıt</button><button class="tcw-secondary" data-tcw="performance">Toplu puan ver</button><button class="tcw-secondary" data-tcw="assessments">Sınav ve rubrik sonuçları</button>'+
      (classes.classes.length>1 ? '<button class="tcw-secondary" data-tcw="compare">Şubeleri karşılaştır'+(!hasHistory()?' · Premium Pro':'')+'</button>' : '')+
      '</div></section>';
  }

  function sourceStats(s,key) {
    return key==='games' ? [s.gameCorrect,s.gameWrong] : [s[key]?.correct,s[key]?.wrong];
  }

  function sourceRow(label, file, ok, bad) {
    const total = Number(ok||0)+Number(bad||0);
    const rate = total ? Math.round(100 * Number(ok || 0) / total) : null;
    return '<div class="tcw-source"><div><strong>'+icon(file)+' '+label+'</strong><b>'+percent(rate)+'</b></div>'+
      '<div class="tcw-bar" aria-hidden="true"><i style="width:'+(rate??0)+'%"></i></div><small>'+
      (total ? num(ok)+' doğru · '+num(bad)+' yanlış' : 'Kaydedilmiş cevap yok')+'</small></div>';
  }

  function learning() {
    const s=report.summary;
    const stats = [[s.gameCorrect,s.gameWrong],[s.studyCorrect,s.studyWrong],[s.schoolCorrect,s.schoolWrong],[s.learningCorrect,s.learningWrong]];
    const details = (title, count, inner) => '<details class="tcw-card tcw-disclosure"><summary><b>'+title+'</b><span>'+num(count)+'</span></summary><div>'+inner+'</div></details>';
    const topics = report.weakTopics || [], words = report.weakWords || [], inactive=report.students.filter(p=>!p.lastActivity), errors=report.gameErrors || [];
    return '<div class="tcw-learning"><section class="tcw-card"><div class="tcw-card-head"><h2>'+icon('chart')+' Öğrenme analizi</h2></div><p class="tcw-muted">Kaydedilen ilk cevaplar · Son '+num(report.days)+' gün</p>'+
      '<div class="tcw-sources">'+groups.map((g,i)=>sourceRow(g[1],g[2],...stats[i])).join('')+'</div></section>'+
      '<section class="tcw-card tcw-learning-stats"><h2>Katılım</h2><div><span>Oyun <b>'+num(s.games)+'</b></span><span>Oyun süresi <b>'+num(s.minutes)+' dk</b></span><span>Tamamlanan konu <b>'+num(s.studyCompleted)+'</b></span><span>Tamamlanan durak <b>'+num(s.levels)+'</b></span></div></section>'+
      details('Zorlanılan konular',topics.length,topics.length?'<div class="tcw-simple-list">'+topics.map((t,i)=>'<button data-topic="'+i+'"><span><b>'+esc(t.topic)+'</b><small>'+esc(t.level)+' · '+num(t.students)+' öğrenci</small></span><span>'+num(t.wrong)+' yanlış</span></button>').join('')+'</div>':'<p class="tcw-muted">Kayıtlı konu verisi yok.</p>')+
      details('Tekrar bekleyen kelimeler',words.length,words.length?'<p class="tcw-muted">Öğrencilerin güncel tekrar listelerinden.</p><div class="tcw-simple-list">'+words.map(w=>'<div><span><b>'+esc(w.en)+'</b><small>'+esc(w.tr)+'</small></span><span>'+num(w.students)+' öğrenci</span></div>').join('')+'</div>':'<p class="tcw-muted">Tekrar bekleyen kelime yok.</p>')+
      details('Etkinliği olmayan öğrenciler',inactive.length,inactive.length?'<div class="tcw-simple-list">'+inactive.map(p=>'<button data-student="'+esc(p.id)+'"><b>'+esc(name(p))+'</b><span aria-hidden="true">›</span></button>').join('')+'</div>':'<p class="tcw-muted">Bu dönemde tüm öğrencilerin etkinliği var.</p>')+
      details('Oyun bazında yanlışlar',errors.length,errors.length?'<div class="tcw-simple-list">'+errors.map(g=>'<div><span><b>'+esc(gameLabels[g.game]||g.game)+'</b><small>'+num(g.plays)+' oyun</small></span><span>'+num(g.wrong)+' yanlış</span></div>').join('')+'</div>':'<p class="tcw-muted">Kayıtlı oyun verisi yok.</p>')+'</div>';
  }

  function shareView() {
    const options=report.students.map(p=>'<option value="'+esc(p.id)+'">'+esc(name(p))+'</option>').join('');
    return '<div class="tcw-share"><section class="tcw-card"><div class="tcw-card-head"><h2>'+icon('clipboard')+' Veli özeti</h2></div><p class="tcw-muted">Öğrencinin seçili dönemdeki çalışmasını ve ödev durumunu paylaş.</p>'+
      (options?'<label class="tcw-field">Öğrenci<select data-tcw-parent>'+options+'</select></label><div class="tcw-actions"><button class="tcw-primary" data-tcw="parent">Veli özeti hazırla</button>'+
      '<button class="tcw-secondary" data-tcw="batch">Toplu veli özeti'+(!hasPremium()?' · Premium Pro':'')+'</button></div>':'<p class="tcw-muted">Özet hazırlamak için sınıfa öğrenci ekle.</p>')+'</section>'+
      '<section class="tcw-card"><div class="tcw-card-head"><h2>'+icon('report')+' Sınıf raporu</h2></div><p class="tcw-muted">Sınıf özetini veya tüm öğrenci satırlarını içeren ayrıntılı çıktıyı al.</p><div class="tcw-actions"><button class="tcw-secondary" data-tcw="summary-print">Sınıf özeti</button>'+
      '<button class="tcw-secondary" data-tcw="pdf">Ayrıntılı PDF'+(!hasHistory()?' · Premium Pro':'')+'</button><button class="tcw-secondary" data-tcw="csv">Excel (CSV)'+(!hasPremium()?' · Premium Pro':'')+'</button></div></section></div>';
  }

  function render() {
    if (!page || !report) return;
    if(detail?.classList.contains('tcw-inline'))detail.close();
    const panel = {overview, students:studentsView, learning, share:shareView}[state.tab];
    body.innerHTML = panel();
    for (const button of page.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed',String(button.dataset.tab===state.tab));
  }

  function showTab(tab, filter = 'all') {
    if (!report) return;
    detail?.close();
    state.tab=tab;
    if (tab==='students') state.filter=filter;
    render();
    page.scrollTo(0,0);
  }

  function dialog(title, inline = false) {
    detail?.close();
    const d = document.createElement('dialog');
    d.className = 'tcw-dialog';
    d.setAttribute('aria-label',title);
    d.innerHTML = '<div class="tcw-dialog-head"><h2>'+esc(title)+'</h2><button type="button" class="tcw-close" aria-label="Kapat" autofocus>×</button></div><div class="tcw-dialog-content"></div>';
    const origin = document.activeElement;
    d.querySelector('.tcw-close').onclick=()=>d.close();
    d.addEventListener('click',e=>{ if (e.target===d) { const r=d.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close(); } });
    d.addEventListener('close',()=>{
      d.remove();
      if (detail !== d) return;
      detail=null;
      selected=null;
      document.body.classList.remove('tcw-mobile-detail');
      body?.classList.remove('tcw-split');
      body?.querySelector('[aria-current="true"]')?.removeAttribute('aria-current');
      origin?.focus({preventScroll:true});
      paintRefresh();
    },{once:true});
    detail=d;
    if(inline){
      d.classList.add('tcw-inline');
      body.classList.add('tcw-split');
      body.append(d);
      d.show();
    }else{
      body?.classList.remove('tcw-split');
      document.body.append(d);
      d.showModal();
    }
    return {d,content:d.querySelector('.tcw-dialog-content')};
  }

  function trendChart(person) {
    const trend = person.trend || [];
    if (!trend.length) return '<p class="tcw-muted">Grafik için kayıtlı cevap yok.</p>';
    const points=trend.map((row,i)=>{
      const total=Number(row.correct||0)+Number(row.wrong||0);
      return {x:trend.length===1?50:3+94*i/(trend.length-1),y:94-88*Number(row.correct||0)/Math.max(1,total),label:date(row.date)+' · '+percent(Math.round(100*Number(row.correct||0)/Math.max(1,total)))};
    });
    return '<div class="tcw-trend" role="img" aria-label="'+esc(points.map(p=>p.label).join(', '))+'">'+
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#11835e" stroke-width="2" vector-effect="non-scaling-stroke" points="'+points.map(p=>p.x+','+p.y).join(' ')+'"/></svg>'+
      points.map(p=>'<i style="left:'+p.x+'%;top:'+p.y+'%" title="'+esc(p.label)+'"></i>').join('')+'</div>'+
      '<div class="tcw-trend-dates"><span>'+esc(date(trend[0].date))+'</span><span>'+esc(date(trend.at(-1).date))+'</span></div>';
  }

  function openStudent(id, initial = 'growth') {
    const person=report?.students.find(p=>p.id===id);
    if (!person) return;
    const inline=desktop.matches&&initial!=='parent';
    if(inline&&state.tab!=='students')showTab('students');
    const {d,content}=dialog(name(person),inline);
    body.querySelector('[aria-current="true"]')?.removeAttribute('aria-current');
    body.querySelector('[data-student="'+CSS.escape(id)+'"]')?.setAttribute('aria-current','true');
    selected=id;
    d.classList.add('tcw-student-dialog');
    document.body.classList.add('tcw-mobile-detail');
    let evaluation, tab=initial;
    let loading=false;
    const panel = document.createElement('div');
    const meta = document.createElement('p');
    meta.className='tcw-muted';
    meta.textContent=classLabel(current)+' · Son '+report.days+' gün';
    const nav = document.createElement('nav');
    nav.className='tcw-tabs tcw-student-tabs';
    nav.setAttribute('aria-label','Öğrenci ayrıntıları');
    nav.innerHTML=Object.entries({growth:'Gelişim',evaluation:'Değerlendirme',parent:'Veli özeti'}).map(([key,label])=>'<button type="button" data-student-tab="'+key+'">'+label+'</button>').join('');
    content.append(meta,nav,panel);
    const renderDetail=()=>{
      if(!d.open)return;
      for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.studentTab===tab));
      if(tab==='growth'){
        const periodActivity = person.lastActivity ? date(person.lastActivity,true) : 'Son ' + num(report.days) + ' günde yok';
        const loginText = person.lastLogin ? date(person.lastLogin,true) : 'Kayıt yok';
        const sessionNote = person.lastActivity && person.lastLogin && Date.parse(person.lastActivity) > Date.parse(person.lastLogin) ? ' (açık oturumla devam)' : '';
        panel.innerHTML='<div class="tcw-student-metric"><span>Doğruluk</span><strong>'+percent(person.accuracy)+'</strong>'+trendChart(person)+'</div>'+
          '<div class="tcw-detail-grid"><span>Ödev <b>'+num(person.homeworkDone)+'/'+num(person.homeworkExpected)+'</b></span><span>Oyun süresi <b>'+num(person.minutes)+' dk</b></span><span>Toplam XP <b>'+num(person.xp)+'</b></span><span>Çalışma serisi <b>'+num(person.streak)+' gün</b></span></div>'+
          '<p class="tcw-muted">Dönem içi son etkinlik: <b>'+esc(periodActivity)+'</b> · Hesaba son giriş: <b>'+esc(loginText)+'</b>'+esc(sessionNote)+'</p>'+
          '<section class="tcw-card tcw-detail-sources"><div class="tcw-card-head"><h3>Çalışma alanları</h3></div><div class="tcw-sources">'+groups.map(g=>{const [ok,bad]=sourceStats(person,g[0]);return sourceRow(g[1],g[2],ok,bad);}).join('')+'</div></section>'+
          (person.weak?.length?'<p class="tcw-muted">Tekrar bekleyen kelimeler · '+esc(person.weak.join(', '))+'</p>':'')+
          '<button type="button" class="tcw-primary tcw-wide" data-parent-preview>Veli özeti hazırla</button>';
      } else if(tab==='parent'){
        panel.innerHTML=reportPreview(parentLines(person))+'<div class="tcw-actions"><button type="button" class="tcw-primary" data-export-parent>PDF oluştur</button>'+(!native()?'<button type="button" class="tcw-secondary" data-print-parent>Yazdır</button>':'')+'</div><p class="tcw-export-status" role="status"></p>';
      } else {
        panel.innerHTML='<div class="tcw-student-metric"><span>Ders içi performans</span><strong>'+num(person.points)+'</strong></div>'+
          (evaluation ? evaluationMarkup(evaluation) : '<p class="tcw-muted" role="status">'+(loading?'Değerlendirmeler yükleniyor…':'Kayıtlar alınamadı.')+'</p>'+
            (loading?'':'<button class="tcw-secondary" data-retry-evaluation>Tekrar dene</button>'))+
          '<button class="tcw-secondary" data-edit-rubric>Rubrik değerlendir</button>';
      }
    };
    const loadEvaluation=async()=>{
      if(loading)return;
      loading=true;
      renderDetail();
      try { evaluation=await request('evaluation',{classId:current.id,studentId:id}); }
      catch { evaluation=null; }
      finally { loading=false; renderDetail(); }
    };
    const changeTab=next=>{
      tab=next;
      if(tab==='evaluation'&&!evaluation)void loadEvaluation();
      else renderDetail();
    };
    nav.addEventListener('click',e=>{const b=e.target.closest('[data-student-tab]');if(b)changeTab(b.dataset.studentTab);});
    panel.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-parent-preview'))changeTab('parent');
      if(b.hasAttribute('data-retry-evaluation'))void loadEvaluation();
      if(b.hasAttribute('data-export-parent'))void preparePdf(b,[parentLines(person)],'veli-ozeti-'+person.username,panel.querySelector('[role=status]'));
      if(b.hasAttribute('data-print-parent'))print([parentLines(person)]);
      if(b.hasAttribute('data-edit-rubric'))rubricForm(d,person,()=>{evaluation=null;void loadEvaluation();});
    });
    changeTab(initial);
  }

  function evaluationMarkup(data) {
    const exams = data.placement || [];
    const history = data.history || [];
    const scoreList = row => Object.entries(fields).filter(([key])=>row[key]!=null).map(([key,label])=>label+' '+num(row[key])).join(' · ');
    return '<h3>Rubrik geçmişi ve sınav notları</h3>'+(history.length?'<div class="tcw-evaluation-list">'+history.map(row=>
      '<div><b>'+esc(date(row.report_date))+'</b><p>'+esc(scoreList(row))+'</p><small>'+esc([row.genel_score!=null?'Genel '+num(row.genel_score):'',row.exam_score!=null?'Sınav '+num(row.exam_score):''].filter(Boolean).join(' · '))+'</small></div>').join('')+'</div>':'<p class="tcw-muted">Kayıtlı değerlendirme yok.</p>')+
      '<h3>Seviye tespit sonuçları</h3>'+(exams.length?exams.map(x=>'<details class="tcw-card tcw-disclosure"><summary><b>'+esc(x.level||'Seviye sınavı')+'</b><span>'+esc(date(x.completedAt))+'</span></summary><div>'+
      (x.correct!=null ? '<p>Doğru cevap '+num(x.correct)+(x.total!=null?' / '+num(x.total):'')+'</p>':'')+
      (x.writing?'<p><b>Yazma örneği</b><br>'+esc(x.writing)+'</p>':'')+(x.speaking?'<p><b>Konuşma örneği</b><br>'+esc(x.speaking)+'</p>':'')+'</div></details>').join(''):'<p class="tcw-muted">Kayıtlı seviye sınavı yok.</p>');
  }

  function rubricForm(studentDialog, person, saved) {
    const form=document.createElement('form');
    form.className='tcw-rubric';
    form.innerHTML='<h3>Rubrik değerlendir</h3>'+Object.entries(fields).map(([key,label])=>'<label class="tcw-field">'+label+'<input name="'+key+'" type="number" min="0" max="100" required></label>').join('')+
      '<div class="tcw-actions"><button type="submit" class="tcw-primary">Kaydet</button><button type="button" class="tcw-secondary" data-cancel>Vazgeç</button></div><p role="status"></p>';
    studentDialog.querySelector('.tcw-rubric')?.remove();
    studentDialog.querySelector('.tcw-dialog-content').append(form);
    form.querySelector('input').focus();
    form.querySelector('[data-cancel]').onclick=()=>form.remove();
    form.onsubmit=async e=>{
      e.preventDefault();
      const button=form.querySelector('[type=submit]');
      button.disabled=true;
      try {
        const result=await request('teacherPortalRubric',{studentId:person.id,...Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]))},undefined,'diji-api');
        if(!form.isConnected)return;
        invalidate();
        form.replaceChildren();
        form.textContent='Değerlendirme kaydedildi. Genel ortalama '+num(result.average)+'.';
        saved();
      } catch(error){form.querySelector('[role=status]').textContent=error.message;}
      finally {button.disabled=false;}
    };
  }

  function parentLines(p) {
    return [name(p)+' · Veli özeti',classLabel(current)+' · '+date(report.from)+' – '+date(report.to),
      'Doğruluk: '+(p.accuracy==null?'Yeterli kayıt yok':percent(p.accuracy)),
      'Ödev: '+num(p.homeworkDone)+' teslim / '+num(p.homeworkExpected)+' beklenen',
      'Oyun: '+num(p.games)+' · Oyun süresi: '+num(p.minutes)+' dk',
      'Son etkinlik: '+(p.lastActivity?date(p.lastActivity,true):'Bu dönemde kayıt yok'),
      ...groups.map(([key,label])=>{const [ok,bad]=sourceStats(p,key);return label+': '+num(ok)+' doğru · '+num(bad)+' yanlış';}),
      ...(p.weak?.length?['Tekrar bekleyen kelimeler: '+p.weak.join(', ')]:[])];
  }

  function classLines(full = false) {
    const s=report.summary;
    return ['Sınıf raporu · '+classLabel(current),date(report.from)+' – '+date(report.to),
      'Aktif öğrenci: '+num(s.active)+' / '+num(report.studentCount),
      'Doğruluk: '+percent(s.accuracy),
      'Ödev: '+num(s.homeworkDone)+' teslim / '+num(s.homeworkExpected)+' beklenen',
      'Oyun: '+num(s.games)+' · Oyun süresi: '+num(s.minutes)+' dk · Tamamlanan durak: '+num(s.levels),
      'Ders Çalış: '+num(s.studyRuns)+' deneme · '+num(s.studyCompleted)+' tamamlanan konu',
      ...[[s.gameCorrect,s.gameWrong],[s.studyCorrect,s.studyWrong],[s.schoolCorrect,s.schoolWrong],[s.learningCorrect,s.learningWrong]].map(([ok,bad],i)=>groups[i][1]+': '+num(ok)+' doğru · '+num(bad)+' yanlış'),
      ...(report.weakTopics || []).map(t=>'Konu · '+t.topic+' · '+num(t.students)+' öğrenci · '+num(t.wrong)+' yanlış'),
      ...(report.weakWords || []).map(w=>'Kelime · '+w.en+' · '+num(w.students)+' öğrenci · '+num(w.wrong)+' yanlış'),
      ...(full?['Öğrenci ayrıntıları',...report.students.flatMap(p=>parentLines(p).filter((_,i)=>i!==1))]:[])];
  }

  const reportPreview = lines => '<div class="tcw-preview"><h3>'+esc(lines[0])+'</h3>'+lines.slice(1).map(line=>'<p>'+esc(line)+'</p>').join('')+'</div>';
  function print(sections) {
    printable?.remove();
    printable=document.createElement('div');
    printable.id='tcwPrint';
    printable.innerHTML=sections.map(reportPreview).join('');
    document.body.append(printable);
    const root=printable;
    window.addEventListener('afterprint',()=>root.remove(),{once:true});
    requestAnimationFrame(()=>window.print());
  }

  async function saveFile(blob, filename) {
    const file = new File([blob],filename,{type:blob.type});
    if (navigator.canShare?.({files:[file]}) && navigator.share && (window.matchMedia('(pointer: coarse)').matches || window.Capacitor?.isNativePlatform?.())) {
      try { await navigator.share({files:[file]}); return; }
      catch (error) { if(error.name==='AbortError')return; }
    }
    const href=URL.createObjectURL(blob), a=document.createElement('a');
    a.href=href;
    a.download=filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(href),60000);
  }

  function pdfEngine() {
    if(window.jspdf?.jsPDF)return Promise.resolve(window.jspdf.jsPDF);
    pdfLibrary ??= new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='vendor/jspdf-2.5.1.min.js';
      script.onload=()=>window.jspdf?.jsPDF?resolve(window.jspdf.jsPDF):reject(Error('PDF aracı açılamadı.'));
      script.onerror=()=>{script.remove();reject(Error('PDF aracı yüklenemedi.'));};
      document.head.append(script);
    }).catch(error=>{pdfLibrary=null;throw error;});
    return pdfLibrary;
  }

  async function preparePdf(button, sections, filename, status) {
    button.disabled=true;
    status.textContent='PDF hazırlanıyor…';
    const account=owner;
    try {
      const PDF=await pdfEngine();
      if(account!==session()||!status.isConnected)return;
      const pdf=new PDF({unit:'mm',format:'a4',compress:true});
      const canvas=document.createElement('canvas');
      canvas.width=1000;
      canvas.height=1414;
      const ctx=canvas.getContext('2d');
      let pageNumber=0, y=0;
      const addPage=()=>{
        if(pageNumber)pdf.addPage();
        pageNumber++;
        ctx.fillStyle='#fff';
        ctx.fillRect(0,0,1000,1414);
        ctx.fillStyle='#332343';
        ctx.font='bold 26px system-ui';
        ctx.fillText('DijiMedu',58,65);
        ctx.fillStyle='#676074';
        ctx.font='18px system-ui';
        ctx.fillText(String(pageNumber),910,1360);
        y=115;
      };
      const commit=()=>pdf.addImage(canvas.toDataURL('image/jpeg',.9),'JPEG',0,0,210,297);
      for (const lines of sections) {
        if(pageNumber)commit();
        addPage();
        for (const [index,line] of lines.entries()) {
          const font=index===0?'bold 32px system-ui':'23px system-ui';
          ctx.font=font;
          const wrapped=[];
          let part='';
          for(const word of String(line).split(/\s+/)){
            const next=part?part+' '+word:word;
            if(part&&ctx.measureText(next).width>875){wrapped.push(part);part=word;}
            else part=next;
          }
          wrapped.push(part);
          for(const text of wrapped){
            if(y>1310){commit();addPage();}
            ctx.font=font;
            ctx.fillStyle='#241d32';
            ctx.fillText(text,58,y,875);
            y+=index===0?56:34;
          }
        }
      }
      commit();
      const file=pdf.output('blob');
      const safeName=filename.replace(/[^\p{L}\p{N}._-]/gu,'-');
      const download=document.createElement('button');
      download.type='button';
      download.className='tcw-primary';
      download.textContent='PDF’yi indir veya paylaş';
      download.onclick=()=>void saveFile(file,safeName+'.pdf').catch(()=>{status.textContent='PDF paylaşılamadı. Tekrar hazırla.';});
      status.replaceChildren(download);
    } catch(error) {status.textContent=error.message;}
    finally {button.disabled=false;}
  }

  function preview(title, sections, {filename='sinif-raporu', pdf = false} = {}) {
    const {content}=dialog(title);
    content.innerHTML=(sections.length===1?reportPreview(sections[0]):'<p>'+num(sections.length)+' öğrenci için ayrı veli özeti hazırlanacak.</p>')+
      '<div class="tcw-actions">'+(pdf?'<button class="tcw-primary" data-pdf>PDF oluştur</button>':'')+
      (!native()?'<button class="tcw-secondary" data-print>Yazdır</button>':'')+'</div><p class="tcw-export-status" role="status"></p>';
    const printButton=content.querySelector('[data-print]');
    if(printButton)printButton.onclick=()=>print(sections);
    const button=content.querySelector('[data-pdf]');
    if(button)button.onclick=()=>void preparePdf(button,sections,filename,content.querySelector('[role=status]'));
  }

  function exportCsv() {
    const cell=value=>{
      let content=String(value??'');
      if(/^[\s]*[=+@-]|^[\t\r\n]/.test(content))content="'"+content;
      return '"'+content.replace(/"/g,'""')+'"';
    };
    const rows=[['Öğrenci','Kullanıcı adı','Dönem başlangıcı','Dönem bitişi','Doğruluk (%)','Doğru','Yanlış','Teslim','Beklenen teslim','Oyun','Oyun süresi (dk)','Performans puanı','Toplam XP','Son etkinlik']];
    report.students.forEach(p=>rows.push([name(p),p.username,date(report.from),date(report.to),p.accuracy,p.totalCorrect,p.totalWrong,p.homeworkDone,p.homeworkExpected,p.games,p.minutes,p.points,p.xp,date(p.lastActivity,true)]));
    const blob=new Blob(['\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    void saveFile(blob,'sinif-'+current.classNo+'-'+current.branch+'.csv').catch(()=>window.yoToast?.('CSV indirilemedi. Tekrar dene.'));
  }

  function plans() {
    if(window.DMSatis?.ogretmenPlanlari)return window.DMSatis.ogretmenPlanlari('ogretmen-sinifim');
    const {content}=dialog('Öğretmen Premium Pro');
    content.textContent='Paket detayları şu an açılamadı. Sayfayı yenileyip tekrar dene.';
  }

  async function manageRoster(group) {
    const {d,content}=dialog('Öğrencileri yönet');
    content.textContent='Sınıf listesi yükleniyor…';
    const activity=new Map((report?.students || []).map(p=>[p.id,p.lastActivity]));
    const days=state.days;
    try {
      const {students}=await request('roster',{classId:group.id});
      if(!d.open)return;
      content.innerHTML='<p><strong>'+esc(classLabel(group))+'</strong></p>'+
        '<label>Göster <select data-filter><option value="">Tüm öğrenciler</option><option value="mine">Benim oluşturduklarım</option></select></label>'+
        '<fieldset style="margin:12px 0;padding:0;border:0"><legend>Çıkarılacak kayıtları seçin</legend>'+
        students.map(s=>'<label data-mine="'+(s.createdByTeacher?'1':'0')+'" style="display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #ddd">'+
          '<input type="checkbox" value="'+esc(s.id)+'"><span><b>'+esc(s.username)+'</b>'+
          (s.createdByTeacher?' · Sizin oluşturduğunuz kayıt':'')+
          '<br><small>Son giriş: '+date(s.lastLogin,true)+' · Son '+num(days)+' günde etkinlik: '+date(activity.get(s.id),true)+'</small></span></label>').join('')+
        '</fieldset><p data-empty hidden>Bu listede öğrenci yok.</p><p role="status"></p>'+
        '<button class="tcw-primary" data-remove disabled>Sınıftan çıkar</button>';
      const rows=[...content.querySelectorAll('[data-mine]')], filter=content.querySelector('[data-filter]');
      const button=content.querySelector('[data-remove]'), message=content.querySelector('[role=status]');
      const checked=()=>rows.filter(row=>row.querySelector('input').checked);
      function update() {
        for(const row of rows){
          const visible=!filter.value || row.dataset.mine==='1';
          row.style.display=visible?'flex':'none';
          if(!visible)row.querySelector('input').checked=false;
        }
        content.querySelector('[data-empty]').hidden=rows.some(row=>row.style.display!=='none');
        const count=checked().length;
        button.disabled=!count || count>75;
        button.textContent=count?'Sınıftan çıkar ('+num(count)+')':'Sınıftan çıkar';
        message.textContent=count>75?'Bir defada en fazla 75 kayıt seçebilirsiniz.':'';
      }
      content.onchange=update;
      update();
      button.onclick=async()=>{
        const chosen=checked();
        if(!window.confirm(chosen.map(row=>row.querySelector('b').textContent).join(', ')+' sınıftan çıkarılsın mı? Hesapları ve çalışmaları korunur.'))return;
        button.disabled=true;
        content.querySelector('fieldset').disabled=true;
        filter.disabled=true;
        try {
          await request('removeFromClass',{classId:group.id,studentIds:chosen.map(row=>row.querySelector('input').value)});
          if(owner===session()){
            if(d.open)d.close();
            document.dispatchEvent(new Event('dm:teacher-classroom-changed'));
          }
        } catch(error) {
          message.textContent=error.message;
          filter.disabled=false;
          content.querySelector('fieldset').disabled=false;
          button.disabled=false;
        }
      };
    } catch(error) {content.textContent=error.message;}
  }

  function manage() {
    const {content}=dialog('Sınıfı Yönet');
    content.innerHTML='<p class="tcw-muted">'+(current?esc(classLabel(current))+' · '+num(current.students?.length)+' öğrenci':'Henüz sınıf oluşturmadın.')+'</p>'+
      '<div class="tcw-simple-list"><button data-manage="classes"><b>Sınıfları düzenle / oluştur</b><span aria-hidden="true">›</span></button>'+
      (current?'<button data-manage="roster"><b>Öğrencileri yönet</b><span aria-hidden="true">›</span></button><button data-manage="invite"><b>Davet bağlantısı</b><span aria-hidden="true">›</span></button>'+
      (current.classNo<=8?'<button data-manage="students"><b>Öğrenci hesabı oluştur</b><span aria-hidden="true">›</span></button>':''):'')+'</div>';
    content.onclick=e=>{
      const action=e.target.closest('[data-manage]')?.dataset.manage;
      if(!action)return;
      detail.close();
      if(action==='roster')void manageRoster(current);
      if(action==='invite')window.dmTeacherInvites.open(current.code);
      if(action==='classes')window.dmTeacherClassesOpen({classId:current?.id});
      if(action==='students')window.dmTeacherPortal.addStudents(current);
    };
  }

  function compare() {
    if(!hasHistory())return plans();
    const {d,content}=dialog('Şube karşılaştırması');
    const dateRange=state.days;
    const selectedReport=report;
    content.innerHTML='<p class="tcw-muted" role="status">Şube raporları yükleniyor…</p>';
    const run=async()=>{
      const result=[];
      const all=classes.classes;
      for(let i=0;i<all.length&&d.open;i+=4){
        const batch=await Promise.allSettled(all.slice(i,i+4).map(c=>c.id===selectedReport.class.id?Promise.resolve(selectedReport):request('report',{classId:c.id,days:dateRange})));
        batch.forEach((row,j)=>result.push({class:all[i+j],data:row.status==='fulfilled'?row.value:null}));
      }
      if(!d.open)return;
      content.innerHTML='<p class="tcw-muted">Son '+num(dateRange)+' gün</p><div class="tcw-simple-list">'+result.map(({class:c,data:r})=>'<div><span><b>'+esc(classLabel(c))+'</b><small>'+
        (r ? num(r.summary.active)+'/'+num(r.studentCount)+' aktif öğrenci' : 'Rapor yüklenemedi')+'</small></span><span>'+(r?percent(r.summary.accuracy):'—')+'</span></div>').join('')+'</div>'+
        (result.some(row=>!row.data)?'<button class="tcw-secondary" data-compare-retry>Yeniden yükle</button>':'');
      const retry=content.querySelector('[data-compare-retry]');
      if(retry)retry.onclick=()=>{retry.disabled=true;void run();};
    };
    void run();
  }

  async function openAssessments() {
    const {d,content}=dialog('Sınav ve rubrik sonuçları');
    const pupils=[...report.students].sort((a,b)=>name(a).localeCompare(name(b),'tr'));
    const classId=current.id;
    content.innerHTML='<p class="tcw-muted" role="status">Sonuçlar yükleniyor…</p>';
    try{
      const result=await request('assessments',{classId});
      if(!d.open)return;
      const byId=new Map(result.students.map(student=>[student.studentId,student]));
      content.innerHTML='<p class="tcw-muted">'+esc(classLabel(current))+' · Her öğrencinin son değerlendirmesi</p>'+
        (pupils.length?'<div class="tcw-simple-list">'+pupils.map(p=>{
          const r=byId.get(p.id);
          const rawLevel=r?.level?String(r.level).trim():'';
          const levelText=rawLevel?(/^seviye\b/i.test(rawLevel)?rawLevel:'Seviye: '+rawLevel):'';
          const scores=r?[r.exam!=null?'Sınav: '+num(r.exam):'',r.rubric!=null?'Rubrik: '+num(r.rubric):'',levelText].filter(Boolean).join(' · '):'';
          return '<button type="button" class="tcw-assessment-row" data-assessment="'+esc(p.id)+'"><span><b>'+esc(name(p))+'</b><small>'+esc(scores||'Kayıt yok')+'</small></span><span>'+esc(date(r?.examDate||r?.rubricDate||r?.placementDate))+'</span></button>';
        }).join('')+'</div>':'<p class="tcw-muted">Bu sınıfta öğrenci yok.</p>');
      content.onclick=e=>{const id=e.target.closest('[data-assessment]')?.dataset.assessment;if(id)openStudent(id,'evaluation');};
    }catch(error){
      if(!d.open)return;
      content.innerHTML='<p role="alert">'+esc(error.message)+'</p><button class="tcw-secondary">Tekrar dene</button>';
      content.querySelector('button').onclick=()=>void openAssessments();
    }
  }

  function onClick(e) {
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.tab)return showTab(b.dataset.tab);
    if(b.dataset.filter){state.filter=b.dataset.filter;render();return;}
    if(b.dataset.student)return openStudent(b.dataset.student);
    if(b.dataset.topic!==undefined&&report){
      const t=report.weakTopics[Number(b.dataset.topic)];
      if(!t)return;
      const {content}=dialog(t.topic);
      content.innerHTML='<div class="tcw-preview"><p>Ders Çalış · '+esc(t.level)+'</p><p>'+num(t.students)+' öğrenci · '+num(t.wrong)+' yanlış / '+num(t.total)+' cevap</p></div>';
      return;
    }
    const action=b.dataset.tcw;
    if(action==='close'){close();previousFocus?.focus({preventScroll:true});return;}
    if(action==='manage')return manage();
    if(action==='refresh')return void load(true);
    if(!report)return;
    if(['students','attention','missing','active'].includes(action))return showTab('students',action==='students'?'all':action);
    if(action==='learning')return showTab('learning');
    if(action==='parent')return openStudent(body.querySelector('[data-tcw-parent]').value,'parent');
    if(action==='summary-print')return preview('Sınıf özeti',[classLines()],{pdf:true});
    if(action==='pdf')return hasHistory()?preview('Ayrıntılı sınıf raporu',[classLines(true)],{pdf:true}):plans();
    if(action==='batch')return hasPremium()?preview('Toplu veli özeti',report.students.map(parentLines),{pdf:true,filename:'toplu-veli-ozeti'}):plans();
    if(action==='csv')return hasPremium()?exportCsv():plans();
    if(action==='compare')return compare();
    if(action==='performance')return window.dmTeacherWorkspace.openOwnedTool('performance',{classId:current?.id});
    if(action==='assessments')return void openAssessments();
    if(action==='board'){
      const {d,content}=dialog('Tahtaya yansıt · '+classLabel(current));
      d.classList.add('tcw-board');
      const allStudents=filtered();
      content.innerHTML='<label class="tcw-board-privacy"><input type="checkbox" data-board-privacy checked><span><b>Gizlilik / Pozitif Görünüm</b><small>Etkinliği olmayan ve takip gereken öğrencileri tahtada gizler</small></span></label><div data-board-list></div>';
      const toggle=content.querySelector('[data-board-privacy]');
      const host=content.querySelector('[data-board-list]');
      const drawBoard=()=>{
        const positive=toggle.checked;
        const pool=positive?allStudents.filter(p=>p.lastActivity&&!attention(p)):allStudents;
        const visible=pool.slice(0,15).map((p,i)=>({...p,fullName:(i+1)+'. '+name(p)}));
        host.innerHTML=visible.length?roster({items:visible,hideAttention:positive}):'<p class="tcw-muted tcw-no-list">Bu dönemde pozitif görünümde gösterilecek aktif öğrenci yok. Tüm listeyi görmek için yukarıdaki anahtarı kapatabilirsin.</p>';
        for(const row of host.querySelectorAll('button[data-student]')){
          row.onclick=()=>openStudent(row.dataset.student);
        }
      };
      toggle.onchange=drawBoard;
      drawBoard();
    }
  }

  function onChange(e) {
    const target=e.target;
    if(target.matches('[data-tcw-class]')){
      state.classId=target.value;
      state.search='';
      state.filter='all';
      void load();
    } else if(target.matches('[data-tcw-days]')){
      if(target.value==='30'&&!hasHistory()){target.value=String(state.days);plans();return;}
      state.days=Number(target.value);
      void load();
    } else if(target.matches('[data-tcw-sort]')&&report){
      state.sort=target.value;
      const list=body.querySelector('[data-tcw-list]');
      if(list)list.innerHTML=roster({items:filtered(),ranks:state.sort!=='name'});
    }
  }

  function onInput(e) {
    if(!e.target.matches('[data-tcw-search]')||!report)return;
    state.search=e.target.value;
    body.querySelector('[data-tcw-list]').innerHTML=roster({items:filtered(),ranks:state.sort!=='name'});
  }

  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&detail?.classList.contains('tcw-inline')){detail.close();return;}
    if(e.key==='Escape'&&page&&!detail&&!document.querySelector('.dmc-veil,.tp-shade,.dm-owned-veil,.dmp,dialog[open]')){
      close();
      previousFocus?.focus({preventScroll:true});
    }
  });
  desktop.addEventListener('change',()=>{if(detail?.classList.contains('tcw-student-dialog')&&selected)openStudent(selected);});
  document.addEventListener('dm:teacher-performance',e=>{
    const person=report?.students.find(p=>p.id===e.detail?.studentId);
    if(person)person.points=e.detail.points;
    invalidate();
  });
  document.addEventListener('dm:login',()=>{
    if(owner===session())return;
    if(page)close();
    snapshot = state = null;
  });
  document.addEventListener('dm:logout',()=>{
    if(page)close();
    snapshot = state = null;
  });
  document.addEventListener('dm:teacher-classroom-changed',invalidate);
  window.dmTeacherClassroom={open,close};
  window.dmTeacherLeagueOpen=()=>open();
  window.dmTeacherLeagueClose=close;
  window.dmTeacherReportsOpen=classId=>open({classId,tab:'learning'});
})();
