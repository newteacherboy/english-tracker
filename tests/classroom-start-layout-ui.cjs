const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES
  ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const root = path.resolve(__dirname, '../ingilizce');
const site = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const gameStyles = ['classroom-setup', 'cumle-yarisi', 'halat-cekme', 'kelime-golu', 'papi-cards',
  'word-wheel', 'game-viewport', 'game-launch', 'activity-ui', 'eight-game-fullscreen'];
const styles = [...site.matchAll(/<link\b[^>]*href="([^"?]+)\.css[^"]*"[^>]*>/g)]
  .map(match => match[1]).filter(name => gameStyles.includes(name))
  .map(name => '<link rel="stylesheet" href="' + name + '.css">').join('');
const scripts = ['halat-cekme', 'cumle-yarisi', 'kelime-golu',
  'activity-ui', 'lazy-games', 'game-launch', 'game-viewport'];
const games = [
  { id:'castleWarsActivity', frame:'#dmCastleWarsOverlay iframe', card:'#setup-overlay .modal', close:'#btn-modal-exit', start:'#btn-start' },
  { id:'tugOfWarActivity', card:'.dm-hc-setup-card', close:'[data-hc-setup-close]', start:'[data-hc-start]' },
  { id:'papiCardsActivity', card:'.pc-setup-card', close:'[data-pc-setup-close]', start:'.pc-start' },
  { id:'wordWheelActivity', card:'.ww-setup-card', close:'[data-ww-setup-close]', start:'.ww-main' },
  { id:'sentenceRaceActivity', card:'.dm-sr-setup', close:'.dm-cs-close', start:'[data-start]' },
  { id:'kelimeGoluDuo', card:'.kg-setup', close:'[data-kg-setup-close]', start:'[data-start]' },
  { id:'papi-balikci-sinif', frame:'dialog iframe', card:'#setup', close:'#setup-close', start:'#start' }
];

const fixture = '<!doctype html><html class="dm-teacher-portal dm-native-ios" data-dm-theme="day"><head>' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' + styles +
  '<style>body{margin:0}html{--dm-ios-top-safe:var(--test-safe,0px)}</style></head><body>' +
  '<section id="tab-aktiviteler" class="active"><div class="dc-focus-card"><div class="az-grid2x2"></div></div></section>' +
  '<script>window.aktifOgrenciAdi="Teacher";window.dmTeacherPortalMode=true;window.dmMeduPro={api:async()=>({})};' +
  'window.dmTeacherPortal={beforeGame:async()=>true};' +
  'window.masterKelimeHavuzu=Array.from({length:1000},(_,i)=>({sinif:1+Math.floor(i/100),unite:1+Math.floor(i/10)%10,' +
  'unit_name:"Life in the Neighbourhood",ingilizce:"English word "+i,turkce:"Türkçe kelime "+i}));</script>' +
  scripts.map(name => '<script src="' + name + '.js"></script>').join('') + '</body></html>';

async function bounds(card, closeSelector, startSelector) {
  return card.evaluate((el, { closeSelector, startSelector }) => {
    const edges = target => {
      const { x, y, width, height, bottom, right } = target.getBoundingClientRect();
      return { x, y, width, height, bottom, right };
    };
    return {
      card:edges(el), close:edges(el.querySelector(closeSelector)), start:edges(el.querySelector(startSelector)),
      scroll:[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight],
      shadow:getComputedStyle(el.querySelector('.dm-cs-title')).textShadow,
      viewport:[innerWidth,innerHeight]
    };
  }, { closeSelector, startSelector });
}

(async()=>{
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.route('https://classroom.test/**', async route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      if (!name) return route.fulfill({contentType:'text/html',body:fixture});
      const asset = path.join(root, name);
      return fs.existsSync(asset) ? route.fulfill({path:asset}) : route.fulfill({status:404,body:''});
    });
    for (const [width,height,safe] of [[320,568,20],[390,844,47],[667,375,0],[844,390,0],[1180,768,0]]) {
      await page.setViewportSize({width,height});
      const engines = [];
      const trackEngine = request => {
        const file = new URL(request.url()).pathname.slice(1);
        if (['papi-cards.js','word-wheel.js','solo-arcade.js','mola-vakti.js'].includes(file)) engines.push(file);
      };
      page.on('request', trackEngine);
      await page.goto('https://classroom.test/');
      assert.deepEqual(engines,[],'the classroom shelf must show without game engine requests');
      await page.evaluate(safe => document.documentElement.style.setProperty('--test-safe',safe+'px'),safe);
      for (const game of games) {
        await page.locator('.gg-overview [data-gg-source="'+game.id+'"]').click();
        const context = game.frame ? page.frameLocator(game.frame) : page;
        const card = context.locator(game.card);
        const close = card.locator(game.close);
        await close.waitFor({state:'visible'});
        if (game.frame && game.id === 'castleWarsActivity') {
          await card.locator('#opt-grade').selectOption({index:1});
          assert.equal(await card.locator(game.start).isDisabled(),height>width);
        }
        if (game.id === 'tugOfWarActivity') {
          const gradeChoice = card.locator('[data-hc-grade-select]');
          if (await gradeChoice.isVisible()) await gradeChoice.selectOption('2');
          else await card.locator('[data-hc-grade="2"]').click();
          assert.equal(await gradeChoice.inputValue(),'2');
          const unitChoice = card.locator('[data-hc-units] label').nth(1);
          await unitChoice.click();
          assert(await unitChoice.locator('input').isChecked());
        }
        if (game.id === 'wordWheelActivity') {
          await card.locator('[data-mode="2"]').click();
          await card.locator('.ww-name2').waitFor({state:'visible'});
        }
        if (game.id === 'papi-balikci-sinif') await card.locator('#unit-picks button').first().waitFor({state:'visible'});
        if (['papiCardsActivity','wordWheelActivity','sentenceRaceActivity','kelimeGoluDuo'].includes(game.id)) {
          await card.locator('.dm-picker-grid[data-kind="grade"] button').last().waitFor({state:'attached'});
        }
        const layout = await bounds(card,game.close,game.start);
        const [vw,vh] = layout.viewport;
        const detail = game.id+' @ '+width+'×'+height+' '+JSON.stringify(layout);
        for (const rect of [layout.card, layout.close, layout.start]) {
          assert(rect.x>=-1 && rect.y>=-1 && rect.right<=vw+1 && rect.bottom<=vh+1 && rect.height>0,detail);
        }
        assert(layout.card.y >= (game.frame ? 0 : safe)-1,detail);
        assert(layout.close.x>layout.card.x+layout.card.width/2 && layout.close.y<layout.card.y+28,detail);
        assert(layout.scroll.every(value=>value<=1),detail);
        if (game.id === 'sentenceRaceActivity') assert.equal(layout.shadow,'none',detail);
        if (game.id === 'papi-balikci-sinif' && width === 844) {
          await card.locator('#grade-picks button').first().click();
          await card.locator('#unit-picks button').first().click();
          await card.locator(game.start).click();
          const fish = context.locator('.arena .fish').first();
          await fish.waitFor({state:'visible'});
          assert(await context.locator('.arena canvas').evaluate(canvas=>canvas.width>0&&canvas.height>0));
          await fish.dispatchEvent('pointerdown',{button:0,pointerType:'touch',bubbles:true});
          await context.getByText('Olta atıldı…',{exact:true}).waitFor({state:'visible'});
          await context.locator('#settings').click();
          await card.waitFor({state:'visible'});
          assert.equal(await context.locator('.arena canvas').count(),0);
        }
        await close.click();
        if (game.frame) await page.locator(game.frame).waitFor({state:'detached'});
        else await card.waitFor({state:'detached'});
      }
      assert.deepEqual(engines,['papi-cards.js','word-wheel.js']);
      page.off('request',trackEngine);
      console.log('PASS seven teacher game setups at '+width+'×'+height);
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
