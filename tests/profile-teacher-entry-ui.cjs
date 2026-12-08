const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '../ingilizce');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const tag = (file, type = 'script') => type === 'style'
  ? `<link rel="stylesheet" href="/${file}">`
  : `<script src="/${file}"></script>`;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.DIJI_CHROMIUM, args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(6000);
    const nav = index.match(/<div class="bottom-nav-mobile" id="bottomNavMobile"[\s\S]*?<\/div>/)[0];
    const startupStyle = index.match(/<style>\s*html\.dm-teacher-portal #dmBootSplash[\s\S]*?<\/style>/)[0];
    let releaseTeacher;
    const teacherAuth = new Promise(resolve => { releaseTeacher = resolve; });
    await page.route('https://*.supabase.co/**', async route => {
      if (route.request().method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: {
          'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type'
        } });
      }
      const { islem } = route.request().postDataJSON();
      if (islem === 'teacherPortalEnter') await teacherAuth;
      const data = {
        teacherPortalStatus: { teacherAccount: true, state: 'approved', codeReady: true, branchStatus: 'english' },
        teacherPortalEnter: { name: 'Fixture', token: 'teacher-token' },
        teacherPortalParticipant: { name: 'Fixture', token: 'classroom-token' }
      }[islem];
      return route.fulfill({ json: { ok: true, ...data }, headers: { 'access-control-allow-origin': '*' } });
    });
    await page.route('https://entry.test/**', route => {
      const url = new URL(route.request().url());
      const viewport = '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
      let markup;
      if (url.pathname === '/student') {
        const styles = ['oyna-v2.css','bottom-nav.css','bilgi-islands.css','approved-centre.css',
          'profile-v2.css','duel-arena.css','student-panels.css','bottom-nav-v2.css','play-navigation.css'].map(file=>tag(file,'style')).join('');
        markup = `<!doctype html>${viewport}<style>@layer glArcade,dmNoticeSurface,bilgiIslands;
          #panel-alani{position:fixed;inset:0;transform:translateZ(0);z-index:100000019}
          #bottomNavMobile{display:flex;position:fixed}
          </style>${styles}<body><main id="panel-alani">${nav}
          <section id="tab-dunya" class="dc-fullscreen-overlay active"></section></main>
          ${tag('bottom-nav.js')}${tag('bottom-nav-v2.js')}`;
      } else if (url.pathname === '/' && url.searchParams.has('ogretmen')) {
        markup = `<!doctype html><html class="dm-teacher-portal tp-home-starting">${viewport}${startupStyle}${tag('teacher-portal.css','style')}
          <body><main id="panel-alani">Öğrenci açılış metni</main>
          <aside id="legacyPrompt" style="position:fixed;inset:0;z-index:2147483646">Eski giriş metni</aside>
          <script>dmTeacherPortalMode=true;dmTeacherWorkspace={homeStylesReady:new Promise(resolve=>{
            window.showStyledHome=()=>{document.querySelector('#tpTeacherHome').dataset.styled='1';
              document.querySelector('#legacyPrompt').remove();resolve(true);};
          })};</script>${tag('teacher-portal.js')}`;
      } else if (url.pathname === '/') {
        markup = `<!doctype html>${viewport}<body><button id="enter" onclick="dmTeacherPortal.openPersonalTeacherPanel()">Öğretmen Paneline Geç</button>
          <script>localStorage.setItem('ing_token','personal-token');</script>${tag('teacher-portal.js')}`;
      } else {
        const file = path.join(root, url.pathname.slice(1));
        return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
      }
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: markup });
    });

    for (const destination of ['tab-dunya','tab-duel-home']) {
      await page.goto('https://entry.test/student');
      if (destination === 'tab-duel-home') await page.locator('[data-ekran="tab-duel-home"]').click();
      const profile = page.locator('#bottomNavMobile [data-ekran="tab-profile-menu"]');
      await profile.click();
      const shortcuts = page.locator('.dm-shortcut-sheet');
      await shortcuts.waitFor();
      const layers = await profile.evaluate(button => {
        const dock = button.closest('#bottomNavMobile');
        const rect = button.getBoundingClientRect();
        const sheet = document.querySelector('.dm-shortcut-sheet').getBoundingClientRect();
        return { body: dock.parentElement === document.body, above: sheet.bottom <= dock.getBoundingClientRect().top,
          clickable: button.contains(document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2)) };
      });
      assert.deepEqual(layers, { body: true, above: true, clickable: true });
      await shortcuts.locator('[data-shortcut-close]').click();
      assert.equal(await shortcuts.count(), 0);
      assert(await page.locator('#rtProfileBackdrop').isVisible());
      await profile.click();
      await shortcuts.waitFor();
      await profile.click();
      assert.equal(await shortcuts.count(), 0);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('#bottomNavMobile').parentElement.id === 'panel-alani');
    }

    await page.goto('https://entry.test/');
    const entering = page.waitForRequest(request => request.method()==='POST'
      && request.url().includes('supabase.co') && request.postDataJSON()?.islem==='teacherPortalEnter');
    await page.locator('#enter').click();
    await entering;
    assert.equal(await page.locator('#dmTeacherPreview').count(),0);
    releaseTeacher();
    await page.waitForURL('**/?ogretmen=1');
    await page.locator('#tpTeacherHome').waitFor({state:'attached'});
    assert(await page.locator('html').evaluate(el => el.classList.contains('tp-home-starting')));
    assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el,'::after').position),'fixed');
    await page.evaluate(() => showStyledHome());
    await page.waitForFunction(() => !document.documentElement.classList.contains('tp-home-starting'));
    assert(await page.locator('#tpTeacherHome[data-styled="1"]').isVisible());
    assert.equal(await page.locator('#dmTeacherPreview').count(),0);
    console.log('PASS mobile Profile shortcuts and approved teacher entry');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
