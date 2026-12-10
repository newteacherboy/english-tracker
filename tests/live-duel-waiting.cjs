'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../ingilizce');
const questions = Array.from({length: 6}, () => ({t:'meaning', p:'cat', o:['kedi','köpek'], a:0, lim:10}));
const match = {ok:true, id:'game-1', status:'matched', side:'guest', opponent:'Ece', questions};
const result = {...match, status:'finished', outcome:'win', me:{hp:100, xp:300, gold:50, correct:6, total:6}, them:{hp:0, correct:0, total:6}};

async function scenario(browser, mode, lostInvite, useRealtime) {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let accepts = 0, submits = 0, polls = 0, ready = false;
  await page.route('https://duel.test/**', route => {
    const {pathname} = new URL(route.request().url());
    if (pathname !== '/') return route.fulfill({path:path.join(root, pathname)});
    return route.fulfill({contentType:'text/html; charset=utf-8', body:`<!doctype html><html><head>
      <style>@layer glArcade,dmNoticeSurface,bilgiIslands;</style>
      <link rel="stylesheet" href="/live-duel.css"><link rel="stylesheet" href="/duel-result.css">
      <link rel="stylesheet" href="/exact-redesign.css"></head>
      <body><div id="games" style="position:fixed;inset:0;z-index:2147483647"></div>
      <nav id="bottomNavMobile" class="dm-nv2-on">Alt menü</nav>
      <script src="/navigation-history.js"></script><script src="/duel-result.js"></script>
      <script src="/live-duel.js"></script></body></html>`});
  });
  await page.addInitScript(() => {
    localStorage.setItem('ing_token','fixture');
    window.aktifOgrenciAdi = 'Deniz';
    window.testEvents = {};
    window.supabaseClient = {
      channel(name) {
        return {
          on(_, {event}, handler) { testEvents[name+':'+event] = handler; return this; },
          subscribe(handler) { handler?.('SUBSCRIBED'); return this; },
          send() { return Promise.resolve('ok'); }
        };
      },
      removeChannel() {}
    };
  });
  await page.route('**/rest/v1/rpc/**', route => {
    const op = new URL(route.request().url()).pathname.split('/').pop();
    if (op === 'dm_duel_inbox') return route.fulfill({json:{ok:true,offer:{id:match.id,name:'Ece',leftMs:28000,mode}}});
    if (op === 'dm_duel_live_accept') {
      accepts++;
      if (lostInvite && accepts === 1) return route.abort('failed');
      return route.fulfill({json:{...match,mode}});
    }
    if (op === 'dm_duel_finish') {
      submits++;
      assert.equal(route.request().postDataJSON().p_answers.length, questions.length);
      if (submits === 1) return route.abort('failed');
      return route.fulfill({json:{...match,mode}});
    }
    if (op === 'dm_duel_result') {
      polls++;
      return route.fulfill({json:{...(ready ? result : match),mode}});
    }
    return route.fulfill({json:{}});
  });
  try {
    await page.goto('https://duel.test/');
    await page.evaluate(() => {
      document.getElementById('games').style.zIndex = '1';
      const open = dmLiveDuel.openInvite('game-1');
      window.opened = open;
    });
    await page.locator('.ld-invite-yes').click();
    const vs = page.locator('dialog.ld-vs:modal');
    await vs.waitFor();
    await page.evaluate(() => { document.getElementById('games').style.zIndex = '2147483647'; });
    assert(await page.evaluate(() => document.elementFromPoint(195,422).closest('.ld-vs') !== null));
    assert(await page.locator('#bottomNavMobile').isHidden());
    await page.locator('dialog.ld-battle:modal').waitFor();
    if (mode === 'classic') {
      for (let i=1; i<=questions.length; i++) {
        await page.locator('[data-round]').filter({hasText:new RegExp('^Tur '+i+'/6$')}).waitFor();
        await page.locator('.ld-opt-btn[data-i="0"]').click();
      }
    } else {
      await page.locator('[data-quit]').click();
      await page.locator('.ld-confirm [data-leave]').click();
    }
    const wait = page.locator('dialog.ld-wait:modal');
    await wait.waitFor();
    await wait.getByText(/Bağlantı bekleniyor/).waitFor();
    await wait.locator('[data-result-retry]').click();
    await wait.getByText(/Ece henüz oynuyor/).waitFor();
    await page.keyboard.press('Escape');
    assert(await wait.isVisible(), 'Bekleme ekranı kendi kendine kapanmamalı');
    await page.waitForFunction(() => typeof testEvents['dm-duel-lobby:result-ready'] === 'function');
    ready = true;
    if (useRealtime) await page.evaluate(() => testEvents['dm-duel-lobby:result-ready']({payload:{id:'game-1'}}));
    const final = page.locator('dialog.ld-result:modal');
    await final.waitFor({timeout:9000});
    await final.getByText('+300 XP').waitFor();
    assert.equal(submits, 2);
    assert.equal(accepts, lostInvite ? 2 : 1);
    assert(polls >= 1);
    await final.locator('[data-close]').click();
    assert(await page.locator('#bottomNavMobile').isVisible());
    assert.deepEqual(errors, []);
    console.log('PASS', mode, useRealtime ? 'realtime result' : 'polling result');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    await scenario(browser,'classic',true,true);
    await scenario(browser,'race',false,false);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
