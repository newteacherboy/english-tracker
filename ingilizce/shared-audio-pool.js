/* Shared Web Audio pool: prevents iOS/Android WKWebView hardware AudioContext
   exhaustion (6-context limit) and auto-recovers from 'interrupted'/'suspended'
   states after AdMob ads, phone notifications, speechSynthesis or app switches. */
(function () {
  'use strict';
  if (window.__dmSharedAudioPool) return;
  const NativeAC = window.AudioContext || window.webkitAudioContext;
  if (typeof NativeAC !== 'function') return;

  let shared = null;
  let resumeTimer = 0;

  function ensureContext() {
    if (shared && shared.state !== 'closed') return shared;
    try {
      shared = new NativeAC();
      if (typeof shared.addEventListener === 'function') {
        shared.addEventListener('statechange', () => {
          if (shared && (shared.state === 'interrupted' || shared.state === 'suspended') && !document.hidden) {
            clearTimeout(resumeTimer);
            resumeTimer = setTimeout(tryResume, 120);
          }
        });
      }
    } catch {
      return null;
    }
    return shared;
  }

  function tryResume() {
    if (!shared || shared.state === 'closed') return;
    if (shared.state === 'suspended' || shared.state === 'interrupted') {
      try {
        const p = shared.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {}
    }
  }

  function onGesture() {
    if (!shared) return;
    if (shared.state === 'closed') ensureContext();
    tryResume();
  }

  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(ev => {
    try { window.addEventListener(ev, onGesture, { capture: true, passive: true }); } catch {}
  });
  try {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        if (shared && shared.state === 'closed') ensureContext();
        tryResume();
      }
    });
    window.addEventListener('pageshow', () => { if (!document.hidden) tryResume(); });
    window.addEventListener('focus', () => { if (!document.hidden) tryResume(); });
  } catch {}

  function createPooledHandle() {
    const first = ensureContext();
    if (!first) return new NativeAC();
    if (!document.hidden) tryResume();
    const target = Object.create(NativeAC.prototype);
    return new Proxy(target, {
      get(_t, prop) {
        if (prop === 'close' || prop === 'suspend') {
          return () => Promise.resolve();
        }
        const ctx = ensureContext();
        if (!ctx) return undefined;
        if (prop === 'resume') {
          return () => {
            try { return ctx.resume(); } catch { return Promise.resolve(); }
          };
        }
        const val = ctx[prop];
        return typeof val === 'function' ? val.bind(ctx) : val;
      },
      set(_t, prop, value) {
        const ctx = ensureContext();
        if (!ctx) return true;
        if (prop === 'onstatechange') {
          if (typeof value === 'function' && typeof ctx.addEventListener === 'function') {
            ctx.addEventListener('statechange', value);
          }
          return true;
        }
        try { ctx[prop] = value; } catch {}
        return true;
      },
      has(_t, prop) {
        const ctx = ensureContext();
        return ctx ? prop in ctx : false;
      },
      getPrototypeOf() {
        return NativeAC.prototype;
      }
    });
  }

  function PooledAudioContext(options) {
    if (options && typeof options === 'object' && options.sampleRate) {
      return new NativeAC(options);
    }
    return createPooledHandle();
  }
  PooledAudioContext.prototype = NativeAC.prototype;
  try {
    Object.defineProperty(PooledAudioContext, Symbol.hasInstance, {
      value(inst) {
        return !!inst && (inst instanceof NativeAC || Object.getPrototypeOf(inst) === NativeAC.prototype);
      }
    });
  } catch {}

  window.AudioContext = PooledAudioContext;
  if ('webkitAudioContext' in window) window.webkitAudioContext = PooledAudioContext;
  window.__dmSharedAudioPool = {
    get: ensureContext,
    resume: tryResume,
    NativeAudioContext: NativeAC
  };
})();
