'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('index.html loads perf-mode.css and perf-mode.js early in head', () => {
  const html = fs.readFileSync('ingilizce/index.html', 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.match(head, /perf-mode\.css/);
  assert.match(head, /perf-mode\.js/);
  const css = fs.readFileSync('ingilizce/perf-mode.css', 'utf8');
  assert.match(css, /html\.dm-mobile-perf[\s\S]*backdrop-filter:\s*none\s*!important/);
  assert.match(css, /html\.dm-game-playing[\s\S]*animation-play-state:\s*paused\s*!important/);
});

test('perf-mode.js caps DPR on Android/mobile while keeping desktop cap', () => {
  const code = fs.readFileSync('ingilizce/perf-mode.js', 'utf8');
  const runWithEnv = (ua, dpr, cores, mem, coarse, device = {}) => {
    const classes = new Set();
    const docEl = {
      classList: {
        add: (...c) => c.forEach(x => classes.add(x)),
        toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
        contains: c => classes.has(c)
      }
    };
    const sandbox = {
      window: {
        devicePixelRatio: dpr,
        matchMedia: () => ({ matches: coarse })
      },
      navigator: { userAgent: ua, hardwareConcurrency: cores, deviceMemory: mem, ...device },
      document: {
        documentElement: docEl,
        readyState: 'loading',
        addEventListener: () => {},
        dispatchEvent: () => {}
      },
      localStorage: { getItem: () => null },
      requestAnimationFrame: () => 1
    };
    sandbox.window.window = sandbox.window;
    vm.runInNewContext(code, sandbox);
    return { perf: sandbox.window.dmPerf, classes };
  };

  const androidLow = runWithEnv('Mozilla/5.0 (Linux; Android 13; SM-A145F)', 2.75, 4, 4, true);
  assert.equal(androidLow.perf.isAndroid, true);
  assert.equal(androidLow.perf.isLowEnd, true);
  assert.equal(androidLow.perf.maxDpr(2), 1);
  assert.equal(androidLow.classes.has('dm-mobile-perf'), true);
  assert.equal(androidLow.classes.has('dm-low-end'), true);
  assert.equal(androidLow.perf.browserMode, false);
  assert.equal(androidLow.perf.gameDpr(1920, 1080, 1), 1);

  const iosHigh = runWithEnv('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)', 3, 6, 6, true);
  assert.equal(iosHigh.perf.isMobile, true);
  assert.equal(iosHigh.perf.isLowEnd, false);
  assert.equal(iosHigh.perf.maxDpr(2), 1.25);

  const desktop = runWithEnv('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 2, 12, 16, false);
  assert.equal(desktop.perf.isMobile, false);
  assert.equal(desktop.perf.maxDpr(2), 2);
  assert.equal(desktop.classes.has('dm-mobile-perf'), false);
  assert.equal(desktop.perf.browserMode, true);
  assert.equal(desktop.perf.gameDpr(1920, 1080, 2), 2 / 3);
  assert.equal(desktop.perf.gameDpr(3840, 2160, 1), 1 / 3);

  const board = runWithEnv('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 2, 4, 4, true);
  assert.equal(board.perf.browserMode, true, 'touch-capable Windows boards use the desktop browser profile');

  const ipadDesktop = runWithEnv('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', 2, 6, 4, true,
    { platform: 'MacIntel', maxTouchPoints: 5 });
  assert.equal(ipadDesktop.perf.browserMode, false);
  assert.equal(ipadDesktop.perf.gameDpr(1920, 1080, 1.25), 1.25);

  const androidDesktop = runWithEnv('Mozilla/5.0 (X11; Linux x86_64)', 2, 6, 4, true,
    { userAgentData: { mobile: false, platform: 'Android' } });
  assert.equal(androidDesktop.perf.browserMode, false);
});

test('admin and teacher tile scripts no longer attach root subtree MutationObservers', () => {
  const files = [
    'ingilizce/admin-ads.js',
    'ingilizce/admin-gift.js',
    'ingilizce/admin-online.js',
    'ingilizce/admin-push.js',
    'ingilizce/question-reports.js',
    'ingilizce/teacher-splash-control.js'
  ];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /\.observe\(\s*(?:doc|document)\.(?:documentElement|body)\s*,\s*\{[^}]*subtree\s*:\s*true/, f + ' still observes root with subtree:true');
  }
});

test('3D WebGL games apply mobile GPU profile, pause when hidden, and disable mobile backdrop-filter', () => {
  const kale = fs.readFileSync('ingilizce/kale-savaslari-3d/game.js', 'utf8');
  assert.match(kale, /IS_LOW_END/);
  assert.match(kale, /if\s*\(document\.hidden\)/);

  const goal = fs.readFileSync('ingilizce/word-goal-3d/game.js', 'utf8');
  assert.match(goal, /IS_LOW_END/);
  assert.match(goal, /!loaded\|\|document\.hidden/);

  const farm = fs.readFileSync('ingilizce/papi-farm/farm-renderer.js', 'utf8');
  assert.match(farm, /shadowSize=isMobile\?512:1024/);
  assert.match(farm, /!meta\|\|document\.hidden/);

  for (const cssFile of [
    'ingilizce/kale-savaslari-3d/style.css',
    'ingilizce/word-goal-3d/style.css',
    'ingilizce/papi-farm/farm.css'
  ]) {
    const css = fs.readFileSync(cssFile, 'utf8');
    assert.match(css, /@media\s*\(pointer:\s*coarse\)[\s\S]*backdrop-filter:\s*none\s*!important/, cssFile);
  }
});

test('2D Canvas games use dmPerf.maxDpr and papi-dalga-sorfu avoids per-frame getBoundingClientRect', () => {
  for (const f of [
    'ingilizce/papi-dalga-sorfu.js',
    'ingilizce/papi-sapan-firtinasi.js',
    'ingilizce/kelime-rallisi.js'
  ]) {
    const src = fs.readFileSync(f, 'utf8');
    assert.match(src, /dmPerf\?\.maxDpr/, f + ' missing dmPerf.maxDpr');
  }
  const surf = fs.readFileSync('ingilizce/papi-dalga-sorfu.js', 'utf8');
  const stepBody = surf.slice(surf.indexOf('function step(ts)'), surf.indexOf('function moveLane('));
  assert.doesNotMatch(stepBody, /getBoundingClientRect/, 'papi-dalga-sorfu step() should not call getBoundingClientRect every frame');
});

test('baby-papi-webgl pauses on hidden tab or active game', () => {
  const src = fs.readFileSync('ingilizce/baby-papi-webgl.js', 'utf8');
  assert.match(src, /dm-game-playing/);
  assert.match(src, /visibilitychange/);
});
