// Follow the same selection state as bottom-nav-v2. Leave transform free
// for character poses, badge effects and the existing press feedback.
(() => {
  'use strict';
  const nav = document.getElementById('bottomNavMobile');
  if (!nav || !Element.prototype.animate || !CSS.supports('translate','0 1px')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const screens = {
    'tab-duel-home': ['dmDuelHome', [
      '.dm-dv3-hero-top, .dm-dv3-history', '.dm-dv3-inline-grid .dm-dv3-shelf-game',
      '.dm-dv3-cta, .dm-dv3-friend', '.dm-dv3-ranking'
    ]],
    'tab-dunya': ['tab-dunya', [
      '.rt-wallet button', '.rt-medal-unit', '.rt-agenda-actions button', '.rt-medal-stop'
    ]],
    'tab-meduakis': ['tab-meduakis', [
      '.dm-team-ranking-tabs button', '.dm-team-summary, .dm-team-entry',
      '.dm-team-score-bar', '.dm-team-buttons button', '.dm-team-task',
      '.dm-team-activity', '.dm-team-ranking-row'
    ]],
    'tab-rankings': ['tab-meduakis', [
      '.dm-open-period button, .dm-open-filters button', '.dm-open-place, .dm-lig-place',
      '.dm-lig-row', '.dm-lig-more, .dm-open-more'
    ]],
    'tab-profile-menu': ['rtProfileBackdrop', [
      '.dm-bm-toolbar button', '.dm-centre-b-portrait', '.dm-centre-b-hero button:not(.dm-centre-b-portrait button)',
      '.dm-bm-tile', '.dm-bm-row'
    ]]
  };
  let current, frame, timer;
  const running = new Set();
  const content = new MutationObserver(() => {
    if (!frame) frame = requestAnimationFrame(scan);
  });
  let root, groups, seen;
  function stopWatching() {
    content.disconnect();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function scan() {
    frame = 0;
    if (!root || reduced.matches || window.dmTeacherPortalMode) return;
    const batch = [];
    groups.forEach((selector, group) => {
      if (seen.has(group)) return;
      for (const el of root.querySelectorAll(selector)) {
        if (batch.length >= 24) break;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || r.bottom <= 0 || r.top >= innerHeight ||
            r.right <= 0 || r.left >= innerWidth) continue;
        seen.add(group);
        batch.push([el, Math.min(180, group * 38 + batch.length * 9)]);
      }
    });
    for (const [el, delay] of batch) {
      const animation = el.animate([
        {translate:'0 13px', opacity:0.45, easing:'ease-out'},
        {translate:'0 -3px', opacity:1, offset:0.7, easing:'ease-in-out'},
        {translate:'0 0', opacity:1}
      ], {duration:380, delay, fill:'backwards'});
      running.add(animation);
      animation.onfinish = animation.oncancel = () => running.delete(animation);
    }
    if (seen.size === groups.length) stopWatching();
  }
  function select() {
    const key = nav.querySelector('.bn-item[data-menu-selected]')?.dataset.ekran;
    const next = reduced.matches || window.dmTeacherPortalMode ||
      document.documentElement.classList.contains('dm-teacher-portal') ? null : screens[key];
    const panel = next && document.getElementById(next[0]);
    if (next === current && panel === root) return;
    stopWatching();
    for (const a of running) a.cancel();
    running.clear();
    current = next;
    root = panel;
    if (!root) return;
    groups = next[1];
    seen = new Set();
    // Include asynchronous rankings and route mounts only during entry.
    content.observe(root, {childList:true, subtree:true, attributes:true, attributeFilter:['hidden']});
    timer = setTimeout(stopWatching, 2000);
    frame = requestAnimationFrame(scan);
  }
  new MutationObserver(select).observe(nav, {subtree:true, attributes:true, attributeFilter:['data-menu-selected']});
  new MutationObserver(select).observe(document.body, {childList:true});
  reduced.addEventListener('change', select);
  select();
})();
