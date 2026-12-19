/* DijiMedu: content-ready spring entrances. Presentation only; no data/request changes. */
(function () {
  'use strict';
  if (window.dmContentSpringInstalled || !window.MutationObserver ||
      !window.Element || !Element.prototype.animate) return;
  window.dmContentSpringInstalled = true;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const surfaces = '.tab-content,#dmDuelHome,#rtProfileBackdrop,#tpTeacherHome,#tpDashboard,#parentApp,dialog.dm-team-sheet';
  // Allowlist real dashboard/content components. Never animate arbitrary DOM, inputs,
  // question choices, game scenes, the fixed dock or the smartboard canvas.
  const cards = [
    '.fd-card','.dm-adventure-node','.urx-summary','.urx-stop','.rt-v3-summary','.rt-v3-stop',
    '.dm-route-card','.su-level-card','.su-lesson-hero',
    '.gg-shelf-card','.gg-list-row','.gg-classroom-card','.az-gcard','.dm-toy-card',
    '.dm-dv3-arena-hero','.dm-dv3-card','.dm-dv3-rank-row',
    '.dm-team-card','.dm-team-request-card','.dm-team-summary','.dm-team-summary-v2','.dm-team-roster-row',
    '.dm-team-list-row','.dm-team-ranking-row','.fr-people-row',
    '.dm-open-place:not(.dm-open-empty)','.dm-lig-place','.dm-lig-row','.dm-lig-journey',
    '.dm-centre-b-hero','.dm-bm-tile','.dm-bm-row','.bd-progress-hero','.bd-activity-summary',
    '.dm-papi-shop-card','.dm-weekly-card','.dm-report-card',
    '.dm-teacher-hero','.tp-home-hero','.tp-home-card','.tp-dash-hero','.tp-dash-tiles > *',
    '.tp-pupil-row','.tp-report-stats','.dmr-hero','.dmr-card',
    '#parentApp .pc-goal-card','#parentApp .pc-tile','#parentApp .pc-hw-card',
    '#parentApp .pc-program-hero','#parentApp .pc-summary'
  ].join(',');
  const blocked = [
    '[hidden]','[inert]','[aria-hidden="true"]','[aria-busy="true"]',
    '.dm-vp-root','.dm-sr-overlay','.ld-layer','#halatCekmeOverlay',
    'dialog:not(.dm-team-sheet)','[role="dialog"]:not(.dm-team-sheet)','.dm-member-overlay','.pc-cardflip',
    '.pc-loading','.dm-team-card-loading','.dm-lig-message'
  ].join(',');
  const seen = new WeakSet(), observed = new WeakSet(), pending = new Set();
  const semantic = new Map(), running = new Set();
  let frame = 0;
  const noMotion = () => motion.matches || document.hidden ||
    document.documentElement.classList.contains('dm-game-playing');
  function animate(el, frames, duration) {
    if (!el || noMotion()) return;
    try {
      const a = el.animate(frames, { duration, easing: 'linear', fill: 'none' });
      running.add(a);
      const done = () => running.delete(a);
      a.addEventListener('finish', done, {once:true});
      a.addEventListener('cancel', done, {once:true});
    } catch (_) { /* Unsupported motion never hides content. */ }
  }
  function cancelAll() {
    for (const a of running) a.cancel();
    running.clear();
  }
  function visible(el) {
    if (!el.isConnected || el.closest(blocked) || !el.getClientRects().length) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight &&
      r.right > 0 && r.left < window.innerWidth && getComputedStyle(el).visibility === 'visible';
  }
  function key(el, root) {
    const kind = Array.from(el.classList).find(c => cards.includes('.' + c)) || el.tagName;
    const identity = el.dataset.ligPerson || el.dataset.id || el.dataset.stop || el.dataset.user ||
      el.getAttribute('aria-label') || el.querySelector('h2,h3,h4,.dm-open-name,.dm-lig-person b,strong,b')?.textContent ||
      el.textContent;
    if (!identity || !identity.trim()) return '';
    const period = root.querySelector('[data-lig-mode][aria-pressed="true"]')?.dataset.ligMode || '';
    const league = root.querySelector('[data-lig-code][aria-pressed="true"]')?.dataset.ligCode || '';
    return [root.id || root.className || 'tab', kind, period, league, identity.trim().replace(/\s+/g,' ').slice(0,120)].join('|');
  }
  function remember(k) {
    if (!k) return false;
    if (semantic.has(k)) return true;
    semantic.set(k, true);
    if (semantic.size > 900) semantic.delete(semantic.keys().next().value);
    return false;
  }
  const cardFrames = [
    {translate:'0 20px',scale:'.94 .9',opacity:.32,offset:0},
    {translate:'0 -6px',scale:'1.016 1.025',opacity:1,offset:.38},
    {translate:'0 2px',scale:'.995 .99',opacity:1,offset:.68},
    {translate:'0 0',scale:'1',opacity:1,offset:1}
  ];
  const calmFrames = [
    {translate:'0 8px',scale:'.985',opacity:.65,offset:0},
    {translate:'0 -1px',scale:'1.003',opacity:1,offset:.58},
    {translate:'0 0',scale:'1',opacity:1,offset:1}
  ];
  function reveal(el, root) {
    const low = document.documentElement.classList.contains('dm-low-end');
    const calm = low || root.matches('#tpTeacherHome,#tpDashboard,#parentApp');
    const step = el.querySelector(':scope > .dm-open-step,:scope > .dm-lig-step');
    if (step && el.matches('.dm-open-place,.dm-lig-place') && !calm) {
      const h = Math.min(95,step.getBoundingClientRect().height);
      animate(step, [
        {scale:'1 .08',transformOrigin:'center bottom',offset:0},
        {scale:'1 1.07',transformOrigin:'center bottom',offset:.47},
        {scale:'1 .98',transformOrigin:'center bottom',offset:.75},
        {scale:'1',transformOrigin:'center bottom',offset:1}
      ], 480);
      for (const part of el.children) if (part !== step) animate(part, [
        {translate:'0 '+h+'px',scale:'.86',opacity:0,offset:0},
        {translate:'0 -7px',scale:'1.06',opacity:1,offset:.47},
        {translate:'0 2px',scale:'.99',opacity:1,offset:.76},
        {translate:'0 0',scale:'1',opacity:1,offset:1}
      ], 480);
    } else {
      // Individual transform properties preserve an existing transform/shine.
      animate(el, calm ? calmFrames : cardFrames, calm ? 240 : 420);
    }
  }
  function flush() {
    frame = 0;
    const batch = [...pending]; pending.clear();
    if (noMotion()) { cancelAll(); return; }
    let budget = document.documentElement.classList.contains('dm-low-end') ? 5 : 12;
    const animatedParents = new Set();
    for (const el of batch) {
      if (seen.has(el) || !visible(el)) continue;
      const root = el.closest(surfaces);
      if (!root || root.matches('.tab-content:not(.active)')) continue;
      if (el.querySelector('[aria-busy="true"],.pc-loading,.dm-team-card-loading')) continue;
      seen.add(el);
      const duplicate = remember(key(el,root));
      if (duplicate || budget <= 0) continue;
      let parent = el.parentElement, nested = false;
      while(parent && parent !== root) {
        if(animatedParents.has(parent)) {nested=true;break;}
        parent=parent.parentElement;
      }
      if (nested) continue;
      animatedParents.add(el); budget--; reveal(el, root);
    }
  }
  function schedule(el) {
    if (!el || el.nodeType !== 1 || noMotion() || el.closest('.tab-content:not(.active),[hidden],[inert]')) return;
    // Batch DOM insertions into one frame, not one layout per observer record.
    if (el.matches(cards)) pending.add(el);
    for (const item of el.querySelectorAll(cards)) pending.add(item);
    if (pending.size && !frame) frame = requestAnimationFrame(flush);
  }
  const surfaceObserver = new MutationObserver(records => {
    if(noMotion()) {cancelAll();return;}
    for(const record of records) schedule(record.target);
  });
  function register(el) {
    if (observed.has(el)) return;
    observed.add(el);
    surfaceObserver.observe(el,{attributes:true,attributeFilter:['class','hidden','style','aria-hidden','open']});
    schedule(el);
  }
  function discover(el) {
    if (el.matches(surfaces)) register(el);
    for (const root of el.querySelectorAll(surfaces)) register(root);
  }
  function start() {
    discover(document.body);
    new MutationObserver(records => {
      if(noMotion()) return;
      for(const record of records) {
        for(const node of record.addedNodes) {
          if(node.nodeType!==1) continue;
          discover(node);
          if(node.closest(surfaces)) schedule(node);
        }
        // Async renderers may fill an already mounted card rather than replace it.
        const owner = record.target.nodeType===1 && record.target.closest(cards);
        if(owner && !seen.has(owner)) schedule(owner);
      }
    }).observe(document.body,{childList:true,subtree:true});
    const onPreference = () => { if(noMotion()) cancelAll(); };
    motion.addEventListener?.('change',onPreference);
    document.addEventListener('visibilitychange',onPreference);
    new MutationObserver(onPreference).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
