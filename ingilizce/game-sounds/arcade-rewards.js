(() => {
  'use strict';
  const account = () => typeof aktifOgrenciAdi === 'undefined' ? '' : String(aktifOgrenciAdi || '');
  const token = () => sessionStorage.getItem('ing_ogr_token') || localStorage.getItem('ing_token') || '';
  const storageKey = owner => 'dm_arcade_pending:' + owner.toLocaleLowerCase('tr');
  const read = key => {
    try { return JSON.parse(localStorage.getItem(key) || '{}'); }
    catch { return {}; }
  };
  const memory = new Map(), listeners = new Map();
  const queued = key => (memory.get(key) ?? read(key));
  function save(key, pending) {
    memory.set(key,pending);
    try { localStorage.setItem(key,JSON.stringify(pending)); memory.delete(key); }
    catch { /* Keep pending rewards available while this tab is open. */ }
  }
  let timer, inFlight = false, due = 0;
  async function request(islem, session, payload) {
    const response = await fetch(apiURL,{
      method:'POST',
      body:JSON.stringify({islem,t:session,...payload}),
      keepalive:islem==='arcadeXpClaim',
      signal:AbortSignal.timeout?.(12000)
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw Error(result.mesaj || 'Oyun ödülü kaydedilemedi.');
    return result;
  }
  async function start(game,level,options={}) {
    const owner = account(), session = token();
    if (!owner || !session || window.dmGuestMode || window.dmTeacherPortalMode) {
      throw Error('Ödüllü oyun için öğrenci hesabına giriş yap.');
    }
    const data = await request('arcadeRoundStart',session,{...options,game,level});
    if (owner!==account() || session!==token()) throw Error('Öğrenci oturumu değişti.');
    if (typeof data.ticket!=='string' || !data.run) throw Error('Oyun oturumu doğrulanamadı.');
    if(data.yo&&Number.isFinite(data.gold)){
      window.dmApplyRewardState?.(data.yo,owner);
      document.dispatchEvent(new Event('dm:state'));
    }
    return {...data,owner,game};
  }
  function schedule(delay = 800) {
    clearTimeout(timer);
    timer = setTimeout(flush, Math.max(delay, due - Date.now()));
  }
  async function flush() {
    const owner = account(), session = token();
    if (!owner || !session || inFlight || navigator.onLine === false) return;
    const key = storageKey(owner), pending = queued(key);
    const ids = [];
    let size = 0;
    for (const [id,entry] of Object.entries(pending)) {
      size += new TextEncoder().encode(JSON.stringify(entry)).byteLength;
      if (ids.length >= 20 || (ids.length && size > 48000)) break;
      ids.push(id);
    }
    if (!ids.length) return;
    inFlight = true;
    try {
      const result = await request('arcadeXpClaim',session,{entries:ids.map(id=>pending[id])});
      const current = queued(key);
      for (const id of ids) {
        if (JSON.stringify(current[id]) === JSON.stringify(pending[id])) delete current[id];
      }
      save(key,current);
      const rejected = new Set(result.rejectedIndices || []);
      if (owner === account() && session === token() && result.yo) {
        window.dmApplyRewardState?.(result.yo,owner);
        if (result.xp>0 && ids.some(id=>pending[id].ticket)) window.yoToast?.('+'+result.xp+' XP hesabına ve ligine eklendi.');
        if (rejected.size) window.yoToast?.('Bazı oyun ödülleri sunucuda doğrulanamadı.');
        window.dmProgression?.refresh?.(true);
        document.dispatchEvent(new Event('dm:state'));
      }
      ids.forEach((id,index)=>{
        const callback = listeners.get(id);
        listeners.delete(id);
        try { callback?.(result.eligible!==false && !rejected.has(index)); }
        catch { /* A game may have closed while the reward was saving. */ }
      });
      due = 0;
    } catch {
      due = Date.now() + 30000;
    } finally {
      inFlight = false;
      if (Object.keys(queued(storageKey(account()))).length) schedule();
    }
  }
  function record(game,result) {
    const owner = account();
    if (!owner || !token() || window.dmGuestMode || window.dmTeacherPortalMode) return;
    const key = storageKey(owner), pending = queued(key);
    const id = [game,result.level,result.step ?? 'chapter'].join(':');
    pending[id] = {...result,game};
    save(key,pending);
    schedule();
  }
  function complete(round, result, onSaved) {
    if (!round?.owner || !round.ticket) return;
    const key = storageKey(round.owner), pending = queued(key);
    const id = [round.game,round.run].join(':');
    if (onSaved) listeners.set(id,onSaved);
    pending[id] = {...result,game:round.game,ticket:round.ticket};
    save(key,pending);
    if (!inFlight && due <= Date.now()) void flush();
    else schedule(0);
  }
  async function kafaWallet() {
    const owner=account(),session=token();
    if(!owner||!session||window.dmGuestMode||window.dmTeacherPortalMode)throw Error('Kişisel hesabına giriş yap.');
    const data=await request('kafaMarket',session,{});
    if(owner!==account()||session!==token())throw Error('Öğrenci oturumu değişti.');
    return data.gold;
  }
  window.dmArcadeRewards = {record,start,complete,kafaWallet};
  addEventListener('online', () => schedule(0));
  addEventListener('pageshow', () => schedule());
  document.addEventListener('dm:login', () => { due = 0; schedule(); });
})();
