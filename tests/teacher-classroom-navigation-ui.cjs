'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { devices, webkit } = require('playwright');

const app = path.resolve(__dirname, '../ingilizce');
const origin = 'https://diji.test';
const json = (route, data) => route.fulfill({ json: data });

async function serveFixture(route) {
  const req = route.request();
  const url = new URL(req.url());
  if (url.origin === origin && url.pathname.startsWith('/ingilizce/')) {
    const file = path.resolve(app, url.pathname.slice('/ingilizce/'.length) || 'index.html');
    if (file.startsWith(app + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return route.fulfill({ path: file });
    }
  }
  if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('supabase')) {
    return route.fulfill({ contentType: 'application/javascript', body: "window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};" });
  }
  if (url.hostname.endsWith('.supabase.co')) {
    const body = JSON.parse(req.postData() || '{}');
    if (url.pathname.endsWith('/teacher-classes')) {
      return json(route, body.action === 'list'
        ? { ok: true, plan: 'free', classes: [{ id: 'class-5a', classNo: 5, branch: 'A' }] }
        : { ok: true, days: 7, studentCount: 0, students: [], summary: {} });
    }
    const op = body.islem || url.searchParams.get('islem');
    const replies = {
      ogretmenBilgim: { kullanici: 'TeacherOne', yonetici: false },
      teacherPortalStudents: { items: [] },
      seviyeDurumu: { ok: true, level: 40, units: [], done: [] },
      ekVeriGetir: { deger: '{}' }
    };
    return json(route, replies[op] ?? (op ? { ok: true } : [{ ogrenci: 'Önizleme', Sinif: 1 }]));
  }
  return route.abort('blockedbyclient');
}

async function main() {
  // All requests are supplied by the test. The proxy prevents network fallback.
  const browser = await webkit.launch({ proxy: { server: 'http://127.0.0.1:9' } });
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    await page.route('**/*', serveFixture);
    await page.addInitScript(() => {
      sessionStorage.setItem('dm_tp_session', JSON.stringify({
        teacherToken: 'teacher-test-token',
        name: 'TeacherOne',
        participant: { token: 'preview-test-token', name: 'Önizleme' },
        route: 'panel'
      }));
      new MutationObserver(() => document.querySelector('.kur-perde .kur-x')?.click())
        .observe(document, { childList: true, subtree: true });
    });
    page.setDefaultTimeout(8000);
    await page.goto(origin + '/ingilizce/?ogretmen=1');
    const dock = page.locator('#tpTeacherDock');
    const classroom = page.locator('#dmTeacherClassroom');
    for (const route of ['home', 'games', 'study', 'panel']) {
      await dock.locator('[data-route="panel"]').tap();
      await dock.locator('[data-route="league"]').tap();
      await classroom.getByText('Aktif öğrenci', { exact: true }).waitFor();
      for (const name of ['Öğrenciler', 'Öğrenme', 'Paylaş', 'Özet']) {
        const tab = classroom.getByRole('button', { name, exact: true });
        await tab.tap();
        assert.equal(await tab.getAttribute('aria-pressed'), 'true');
      }
      const destination = dock.locator('[data-route="' + route + '"]');
      await destination.tap();
      await classroom.waitFor({ state: 'detached' });
      await page.waitForFunction(route => document.querySelector('#tpTeacherDock [aria-current="page"]')?.dataset.route === route, route);
    }
    await dock.locator('[data-route="league"]').tap();
    await classroom.getByRole('button', { name: 'Sınıfı Yönet' }).tap();
    const modal = page.getByRole('dialog', { name: 'Sınıfı Yönet' });
    await modal.waitFor();
    const destination = dock.locator('[data-route="home"]');
    assert.equal(await destination.evaluate(button => {
      const r = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), false, 'An open dialog owns touches until it is closed');
    await modal.getByRole('button', { name: 'Kapat', exact: true }).tap();
    await modal.waitFor({ state: 'detached' });
    await destination.tap();
    await classroom.waitFor({ state: 'detached' });
    console.log('PASS WebKit classroom tabs, management dialog, and all four dock destinations');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
