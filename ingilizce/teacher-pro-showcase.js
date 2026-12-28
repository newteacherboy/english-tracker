/* Öğretmen Premium Pro: günlük ilk gösterimde sıradaki tasarımı aç. */
(() => {
  'use strict';
  if (window.DMTeacherProShowcase) return;

  const STORAGE_KEY = 'dm_teacher_pro_launch_v2';
  const BILLING_API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';

  function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  const memory = new Map();
  function state(scope) {
    const key = STORAGE_KEY + ':' + scope;
    try { return JSON.parse(localStorage.getItem(key)) || memory.get(key) || {}; }
    catch { return memory.get(key) || {}; }
  }
  function remember(scope, variant) {
    const key = STORAGE_KEY + ':' + scope;
    const value = {day: todayKey(), last: variant};
    memory.set(key,value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
  function seenToday(scope) { return state(scope).day === todayKey(); }

  async function isNonPremiumTeacher(credential) {
    if (!credential) return false;
    try {
      const r = await fetch(BILLING_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-diji-token': credential },
        body: JSON.stringify({ action: 'status' }),
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok) return false;
      const d = await r.json();
      if (d?.ok !== true || d?.role !== 'teacher') return false;
      return (d.purchasePlan || d.plan) && ![d.purchasePlan,d.plan].includes('premium_pro');
    } catch {
      return false;
    }
  }

  async function openVariant(variant, {isValid, onExplore}) {
    if(!isValid())return false;
    return window.dmDailyShowcase({isValid:()=>!!window.dmTeacherPortalMode&&!!document.getElementById('tpTeacherHome'),onExplore});
  }

  let pending = false;
  async function maybeShow({credential,scope,isValid,onExplore}) {
    if (!credential || !scope || pending || seenToday(scope)) return;
    const ready = () => isValid() && !seenToday(scope) && !document.querySelector('dialog[open]');
    if (!ready()) return;
    pending = true;
    try {
      if (!await isNonPremiumTeacher(credential) || !ready()) return;
      const variant = state(scope).last === 'a' ? 'b' : 'a';
      const opened = await openVariant(variant, {isValid: ready, onExplore});
      if (opened) remember(scope, variant);
      return opened;
    } finally { pending=false; }
  }

  async function showRandom({isValid, onExplore}) {
    if (pending) return false;
    pending = true;
    try {
      const variant = Math.random() < 0.5 ? 'a' : 'b';
      return await openVariant(variant, {isValid, onExplore});
    } finally { pending = false; }
  }

  window.DMTeacherProShowcase={maybeShow,showRandom,seenToday};
})();
