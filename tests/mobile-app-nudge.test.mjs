import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const CODE = fs.readFileSync(path.join(ROOT, 'ingilizce/mobile-app-nudge.js'), 'utf8');

function loadModule(overrides = {}) {
  const storeMap = new Map(Object.entries(overrides.storage || {}));
  const localStorage = {
    getItem: k => (storeMap.has(k) ? storeMap.get(k) : null),
    setItem: (k, v) => storeMap.set(k, String(v)),
    removeItem: k => storeMap.delete(k),
  };
  const appended = [];
  const sandbox = {
    URLSearchParams,
    setTimeout: overrides.setTimeout || (() => 1),
    location: { search: overrides.search || '' },
    navigator: {
      userAgent: overrides.ua || 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      platform: overrides.platform || 'iPhone',
      maxTouchPoints: overrides.maxTouchPoints ?? 5,
      standalone: overrides.standalone ?? false,
    },
    localStorage,
    matchMedia: () => ({ matches: overrides.displayStandalone ?? false }),
    document: {
      readyState: 'complete',
      visibilityState: 'visible',
      head: { append: el => appended.push(el) },
      body: { append: el => appended.push(el) },
      getElementById: () => null,
      querySelectorAll: () => [],
      createElement: tag => ({
        tag,
        id: '',
        innerHTML: '',
        textContent: '',
        setAttribute() {},
        addEventListener() {},
        querySelector: () => ({ onclick: null }),
        remove() {},
      }),
      addEventListener() {},
      removeEventListener() {},
    },
    ...(overrides.windowExtras || {}),
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(CODE, sandbox);
  return { api: sandbox.dmMobileAppNudge, storeMap, appended };
}

test('detects iOS, iPadOS, Android and rejects desktop browsers', () => {
  const { api } = loadModule();
  assert.equal(api.detectMobileOS('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)', 'iPhone', 5), 'ios');
  assert.equal(api.detectMobileOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5), 'ios');
  assert.equal(api.detectMobileOS('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 'Linux armv8l', 5), 'android');
  assert.equal(api.detectMobileOS('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/125.0', 'Win32', 0), null);
});

test('never triggers inside native Capacitor app, PWA standalone, or smartboard mode', () => {
  const { api } = loadModule();
  assert.equal(api.isNativeOrStandalone({ dmNativeRuntime: true }), true);
  assert.equal(api.isNativeOrStandalone({ dmShellBuild: 2 }), true);
  assert.equal(api.isNativeOrStandalone({ dmSmartboardMode: true }), true);
  assert.equal(api.isNativeOrStandalone({ Capacitor: { isNativePlatform: () => true } }), true);
  assert.equal(api.isNativeOrStandalone({ navigator: { standalone: true } }), true);
  assert.equal(api.isNativeOrStandalone({ navigator: { standalone: false } }), false);
});

test('weekly cooldown is 7 days and store URLs match Diji Medu App Store & Google Play', () => {
  const { api } = loadModule();
  assert.equal(api.WEEK_MS, 7 * 24 * 60 * 60 * 1000);
  assert.ok(api.APP_STORE_URL.includes('id6828143078'));
  assert.ok(api.PLAY_STORE_URL.includes('com.dijimedu.ingilizce'));
});

test('mobile-app-nudge.js is wired into ingilizce/index.html with zero-overflow CSS guards', () => {
  const html = fs.readFileSync(path.join(ROOT, 'ingilizce/index.html'), 'utf8');
  assert.match(html, /mobile-app-nudge\.js/);
  assert.match(CODE, /overflow-x:\s*hidden\s*!important/);
  assert.match(CODE, /max-height:\s*calc\(100dvh\s*-\s*28px\)/);
  assert.match(CODE, /all:\s*unset/);
});
