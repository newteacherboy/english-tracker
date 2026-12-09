/* Presentation only. bottom-nav.js owns navigation, order and selection. */
(() => {
  'use strict';

  const destinations = ['tab-duel-home', 'tab-dunya', 'tab-aktiviteler', 'tab-meduakis', 'tab-rankings', 'tab-profile-menu'];
  const navSvgs = {
    'tab-duel-home': '<svg class="dm-nv2-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/></svg>',
    'tab-dunya': '<svg class="dm-nv2-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>',
    'tab-aktiviteler': '<svg class="dm-nv2-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="17.99" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="6"/></svg>',
    'tab-meduakis': '<svg class="dm-nv2-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    'tab-rankings': '<svg class="dm-nv2-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98-.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    'tab-profile-menu': '<svg class="dm-nv2-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
  };
  const duelSparkles = '<svg class="dm-nv2-sparkle dm-nv2-sparkle-1" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z"/></svg><svg class="dm-nv2-sparkle dm-nv2-sparkle-2" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z"/></svg>';
  const pressedIcons = new WeakMap();

  function animatePress(event) {
    const button = event.target.closest('.bn-item[data-ekran]');
    const icon = button?.querySelector('.dm-nv2');
    if (!icon?.animate || button.disabled || button.getAttribute('aria-disabled') === 'true' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pressedIcons.get(icon)?.cancel();
    pressedIcons.set(icon, icon.animate([
      { transform: 'translateY(2px) scale(.92)' },
      { transform: 'translateY(-3px) scale(1.06)', offset: .45 },
      { transform: 'none' }
    ], { duration: 260, easing: 'ease-out' }));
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

      icon.querySelectorAll('.dm-nav-art, img').forEach(el => {
        el.style.setProperty('display', 'none', 'important');
      });

      if (!icon.querySelector('.dm-nv2')) {
        const svg = navSvgs[target] || '';
        const isDuel = target === 'tab-duel-home';
        const inner = isDuel
          ? '<span class="dm-nv2-shine" aria-hidden="true"></span><span class="dm-nv2-gloss" aria-hidden="true"></span>' + svg
          : svg;
        icon.insertAdjacentHTML('beforeend', '<span class="dm-nv2' + (isDuel ? ' dm-nv2-duel' : '') + '" aria-hidden="true">' + inner + '</span>' + (isDuel ? duelSparkles : ''));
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
      nav.addEventListener('click', e => {
        animatePress(e);
        const btn = e.target.closest('.bn-item[data-ekran]');
        if (btn && !btn.disabled && btn.getAttribute('aria-disabled') !== 'true') {
          for (const other of nav.querySelectorAll('.bn-item[data-ekran]')) {
            other.toggleAttribute('data-menu-selected', other === btn);
          }
          schedule();
        }
      }, true);
      new MutationObserver(records => {
        const navigationChanged = records.some(record =>
          [...record.addedNodes, ...record.removedNodes].some(node =>
            node.nodeType === 1 && !node.classList.contains('dm-nv2') && !node.classList.contains('dm-nv2-sparkle')));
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
