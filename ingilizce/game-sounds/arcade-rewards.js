(() => {
  'use strict';
  const account = () => typeof aktifOgrenciAdi === 'undefined' ? '' : String(aktifOgrenciAdi || '');
  const token = () => sessionStorage.getItem('ing_ogr_token') || localStorage.getItem('ing_token') || '';
  const storageKey = owner => 'dm_arcade_pending:' + owner.toLocaleLowerCase('tr');
  const read = key => {
    try { return JSON.parse(localStorage.getItem(key) || '{}'); }
    catch { return {}; }
  };
  let timer, inFlight = false, due = 0;
  function schedule(delay = 800) {
    clearTimeout(timer);
    timer = setTimeout(flush, Math.max(delay, due - Date.now()));
  }
  async function flush() {
    const owner = account(), session = token();
    if (!owner || !session || inFlight || navigator.onLine === false) return;
    const key = storageKey(owner), pending = read(key);
    const ids = Object.keys(pending).slice(0,20);
    if (!ids.length) return;
    inFlight = true;
    try {
      const response = await fetch(apiURL,{
        method:'POST',
        body:JSON.stringify({islem:'arcadeXpClaim',t:session,entries:ids.map(id=>pending[id])}),
        keepalive:true,
        signal:AbortSignal.timeout(12000)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw Error(result.mesaj || 'Oyun XP’si kaydedilemedi.');
      const current = read(key);
      for (const id of ids) delete current[id];
      localStorage.setItem(key, JSON.stringify(current));
      if (owner === account() && session === token() && result.yo) window.dmApplyRewardState?.(result.yo,owner);
      due = 0;
    } catch {
      due = Date.now() + 30000;
    } finally {
      inFlight = false;
      if (Object.keys(read(storageKey(account()))).length) schedule();
    }
  }
  function record(game,result) {
    const owner = account();
    if (!owner || !token() || window.dmGuestMode || window.dmTeacherPortalMode) return;
    const key = storageKey(owner), pending = read(key);
    const id = [game,result.level,result.step ?? 'chapter'].join(':');
    pending[id] = {...result,game};
    try { localStorage.setItem(key,JSON.stringify(pending)); }
    catch { return; }
    schedule();
  }
  window.dmArcadeRewards = {record};
  addEventListener('online', () => schedule(0));
  addEventListener('pageshow', () => schedule());
  document.addEventListener('dm:login', () => { due = 0; schedule(); });
})();
