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
  let needsKick = true;

  function kickOutput(ctx) {
    if (!ctx || ctx.state === 'closed') return;
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {}
  }

  function ensureContext() {
    if (shared && shared.state !== 'closed') return shared;
    try {
      shared = new NativeAC();
      needsKick = true;
      if (typeof shared.addEventListener === 'function') {
        shared.addEventListener('statechange', () => {
          if (!shared) return;
          if (shared.state === 'interrupted' || shared.state === 'suspended') {
            needsKick = true;
            if (!document.hidden) {
              clearTimeout(resumeTimer);
              resumeTimer = setTimeout(tryResume, 120);
            }
          }
        });
      }
    } catch {
      return null;
    }
    return shared;
  }

  function rebuildContext(fromGesture = false) {
    try { shared?.close?.(); } catch {}
    shared = null;
    const fresh = ensureContext();
    if (fresh) {
      if (fromGesture) kickOutput(fresh);
      try {
        const p = fresh.resume?.();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (shared === fresh && fresh.state === 'running') {
              kickOutput(fresh);
              needsKick = false;
            }
          }).catch(() => {});
        }
      } catch {}
    }
    return fresh;
  }

  function tryResume(fromGesture = false) {
    if (!shared || shared.state === 'closed') {
      if (fromGesture) ensureContext();
      else return;
    }
    if (!shared) return;
    if (shared.state === 'interrupted' && fromGesture) {
      // iOS WKWebView sometimes stays permanently stuck in 'interrupted' after TTS/video/ads
      // even when resume() resolves without throwing.
      kickOutput(shared);
      try {
        const target = shared;
        const p = target.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (shared !== target) return;
            if (target.state === 'running') {
              kickOutput(target);
              needsKick = false;
            } else {
              rebuildContext(true);
            }
          }).catch(() => {
            if (shared === target) rebuildContext(true);
          });
        }
      } catch {
        rebuildContext(true);
      }
      return;
    }
    if (shared.state === 'suspended' || shared.state === 'interrupted') {
      if (fromGesture) kickOutput(shared);
      try {
        const target = shared;
        const p = target.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (shared !== target) return;
            if (target.state === 'running') {
              if (fromGesture || needsKick) {
                kickOutput(target);
                needsKick = false;
              }
            } else if (fromGesture && target.state === 'interrupted') {
              rebuildContext(true);
            }
          }).catch(() => {});
        }
      } catch {}
    } else if (fromGesture && needsKick && shared.state === 'running') {
      kickOutput(shared);
      needsKick = false;
    }
  }

  function onGesture() {
    if (document.hidden) return;
    if (!shared || shared.state === 'closed') ensureContext();
    tryResume(true);
  }

  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(ev => {
    try { window.addEventListener(ev, onGesture, { capture: true, passive: true }); } catch {}
  });
  try {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        needsKick = true;
      } else {
        if (shared && shared.state === 'closed') ensureContext();
        needsKick = true;
        tryResume(false);
      }
    });
    window.addEventListener('pageshow', () => { if (!document.hidden) { needsKick = true; tryResume(false); } });
    window.addEventListener('focus', () => { if (!document.hidden) { needsKick = true; tryResume(false); } });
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
            try {
              const target = ctx;
              const p = target.resume();
              if (p && typeof p.then === 'function') {
                return p.then(() => {
                  if (shared === target && target.state === 'interrupted') {
                    rebuildContext(false);
                  } else if (shared === target && target.state === 'running' && needsKick) {
                    kickOutput(target);
                    needsKick = false;
                  }
                }).catch(() => {
                  if (shared === target && target.state === 'interrupted') rebuildContext(false);
                });
              }
              return Promise.resolve();
            } catch {
              return Promise.resolve();
            }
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
