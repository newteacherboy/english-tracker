/* Presentation only. bottom-nav.js owns navigation, order and selection. */
(() => {
  'use strict';

  const destinations = ['tab-duel-home', 'tab-dunya', 'tab-aktiviteler', 'tab-meduakis', 'tab-rankings', 'tab-profile-menu'];
  const pressedIcons = new WeakMap();

  function animatePress(event) {
    const button = event.target.closest('.bn-item[data-ekran]');
    const icon = button?.querySelector('.dm-nv2-art');
    if (!icon?.animate || button.disabled || button.getAttribute('aria-disabled') === 'true' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pressedIcons.get(icon)?.cancel();
    pressedIcons.set(icon, icon.animate([
      { transform: 'translateY(2px) scale(.88)' },
      { transform: 'translateY(-7px) rotate(-7deg) scale(1.12)', offset: .42 },
      { transform: 'translateY(1px) rotate(3deg) scale(.98)', offset: .77 },
      { transform: 'none' }
    ], { duration: 440, easing: 'ease-out' }));
  }

  const panelIds = ['tab-dunya', 'tab-aktiviteler', 'tab-meduakis', 'dmDuelHome', 'rtProfileBackdrop'];

  function syncSelection(nav) {
    const profile = document.getElementById('rtProfileBackdrop');
    const duel = document.getElementById('dmDuelHome');
    let target = '';

    if (profile && !profile.hidden) {
      target = 'tab-profile-menu';
    } else if (duel && !duel.hidden) {
      target = 'tab-duel-home';
    } else {
      const screen = document.querySelector('.dc-fullscreen-overlay.active:not([hidden])');
      target = screen?.id || '';
      if (target === 'tab-meduakis' && screen.querySelector('.dm-arena-ranks')) {
        target = 'tab-rankings';
      }
    }

    for (const button of nav.querySelectorAll('.bn-item[data-ekran]')) {
      const selected = button.dataset.ekran === target;
      button.toggleAttribute('data-menu-selected', selected);
    }
  }

  function paint() {
    const nav = document.getElementById('bottomNavMobile');
    if (!nav || window.dmTeacherPortalMode || document.documentElement.classList.contains('dm-teacher-portal')) {
      nav?.classList.remove('dm-nv2-on');
      return;
    }

    for (const button of nav.querySelectorAll('.bn-item[data-ekran]')) {
      const target = button.dataset.ekran;
      const icon = button.querySelector('.bn-icon');
      const index = destinations.indexOf(target);
      if (!icon || index < 0) continue;

      if (!icon.querySelector('.dm-nv2')) {
        icon.insertAdjacentHTML('beforeend', '<span class="dm-nv2" aria-hidden="true"><span class="dm-nv2-art" style="--dock-icon-column:' + (index * 100 / 6) + '%"></span></span>');
      }
      if (target === 'tab-profile-menu') {
        const plan = String(window.dmAndroidPlan?.plan || window.dmSubscription?.plan || window.dmMembership?.plan || '').toLowerCase();
        const label = 'Profil · ' + (/premium/.test(plan) ? 'Premium Pro' : plan === 'pro' ? 'Pro' : 'Free');
        if (button.dataset.membershipLabel !== label) {
          button.dataset.membershipLabel = label;
          button.setAttribute('aria-label', label);
          button.title = label;
        }
      }
    }
    nav.classList.add('dm-nv2-on');
    syncSelection(nav);
  }

  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      paint();
    });
  }

  const tracked = new WeakSet();
  const panelObserver = new MutationObserver(schedule);

  function watchPanels() {
    for (const id of panelIds) {
      const panel = document.getElementById(id);
      if (!panel || tracked.has(panel)) continue;
      tracked.add(panel);
      panelObserver.observe(panel, { attributes: true, attributeFilter: ['class', 'hidden'] });
      if (id === 'tab-meduakis') {
        panelObserver.observe(panel.querySelector('#maEkran') || panel, { childList: true });
      }
    }
  }

  function start() {
    watchPanels();
    new MutationObserver(records => {
      const panelChanged = records.some(record => [...record.addedNodes, ...record.removedNodes]
        .some(node => panelIds.includes(node.id)));
      if (!panelChanged) return;
      watchPanels();
      schedule();
    }).observe(document.body, { childList: true });

    paint();
    const nav = document.getElementById('bottomNavMobile');
    if (nav) {
      nav.addEventListener('click', animatePress, true);
      new MutationObserver(records => {
        const navigationChanged = records.some(record =>
          [...record.addedNodes, ...record.removedNodes].some(node =>
            node.nodeType === 1 && !node.classList.contains('dm-nv2')));
        if (navigationChanged) schedule();
      }).observe(nav, { childList: true, subtree: true });
    }
    for (const event of ['dm:login', 'dm:logout', 'dm:avatar-change', 'dm:duel-home-close', 'visibilitychange']) {
      document.addEventListener(event, schedule);
    }
    window.addEventListener('dm:plan', schedule);
    window.addEventListener('pageshow', schedule);
  }

  window.dmBottomNavV2 = { paint };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
