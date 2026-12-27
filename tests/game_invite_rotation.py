from playwright.sync_api import sync_playwright
from pathlib import Path
import os
ROOT = Path(__file__).resolve().parents[1] / 'ingilizce'
from datetime import datetime,timezone
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    p=b.new_page(viewport={'width':390,'height':844})
    p.on('pageerror',lambda err:print('ERROR',err.stack[:380]))
    viewed=set()
    def serve(r):
        u=r.request.url
        if 'maden-invite.css' in u:r.fulfill(path=ROOT / 'maden-invite.css',content_type='text/css')
        elif u=='https://test.local/':r.fulfill(body='<meta charset="utf-8"><div id="tab-dunya" class="active">Home</div><div id="tab-aktiviteler"><div class="dc-focus-card"><div class="az-grid2x2"><button class="az-gcard" id="papizzleActivity">Papizzle</button><button class="az-gcard" id="kelimeGoluSolo">Kelime Golü</button></div></div></div>',content_type='text/html')
        elif 'game-release-view' in u:
            body=r.request.post_data_json
            if body['op']=='shown': viewed.add(body['games'][0])
            r.fulfill(json={'ok':True,'game':next((g for g in body['games'] if g not in viewed),None),'seen':list(viewed)},headers={'Access-Control-Allow-Origin':'*'})
        elif 'supabase' in u:r.abort()
        else:r.fulfill(body='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="green"/></svg>',content_type='image/svg+xml')
    p.route('**/*',serve)
    p.goto('https://test.local/')
    p.clock.install(time=datetime(2026,12,26,12,tzinfo=timezone.utc))
    p.evaluate("""()=>{
    window.aktifOgrenciAdi='test';localStorage.ing_token='token';window.dmMeduPro={};
    window.dmMaden={launchAt:Date.now()+4*86400000,card(){
    let c=document.createElement('div');c.dataset.ggSource='papi-maden';
    c.innerHTML='<img src="mine"><span class="farm-launch-copy"><strong>Papi Kristal Madeni</strong></span><button class="launch-premium-pro">Erken</button>';
    c.querySelector('button').onclick=()=>window.played=true;return c;}};
    }""")
    p.add_script_tag(path=ROOT / 'activity-ui.js')
    assert p.evaluate("dmGameAnnouncementCatalog({automatic:true}).some(g=>g.id==='papizzleActivity')")
    p.add_script_tag(path=ROOT / 'launch-invite.js')
    def tick(ms=16000):
        p.clock.fast_forward(ms)
        p.wait_for_timeout(200)
        return p.locator('dialog[open]').count()
    assert tick()
    assert 'Erken erişim' in p.locator('dialog').inner_text()
    for width,height in [(390,844),(320,568),(844,390),(1280,720)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(430)
        assert max(p.evaluate("['.zi-close','.zi-go','.zi-later'].map(s=>Math.round(document.querySelector(s).getBoundingClientRect().bottom))")) <= height
    p.locator('.zi-go').click()
    assert p.evaluate('played')
    p.evaluate("document.dispatchEvent(new Event('dm:login'))")
    assert not tick()
    p.evaluate("""()=>{window.dmAndroidPlan={plan:'premium_pro'};window.aktifOgrenciAdi='second';document.dispatchEvent(new Event('dm:login'))}""")
    assert tick(130000) and 'Hemen oyna' in p.locator('dialog').inner_text()
    p.keyboard.press('Escape')
    assert not tick()
    p.evaluate("dmTeacherPortalMode=true;document.dispatchEvent(new Event('dm:login'))")
    assert not tick(86401000)
    p.evaluate("dmTeacherPortalMode=false;document.dispatchEvent(new Event('dm:login'))")
    assert tick()
    print('next',p.locator('dialog').get_attribute('data-game'))
    assert p.locator('dialog').get_attribute('data-game')!='papi-maden'
    p.evaluate("document.dispatchEvent(new Event('dm:logout'))")
    assert not p.locator('dialog[open]').count()
    p.evaluate("""()=>{
    window.dmZirve={launchAt:Date.now()-86400000,card(){
    const card=dmMaden.card();card.dataset.ggSource='new-launch';
    card.querySelector('strong').textContent='Yeni Oyun';
    card.querySelector('button').className='farm-launch-play';return card;}};
    document.body.insertAdjacentHTML('beforeend','<dialog id="busy" open>wait</dialog>');
    }""")
    assert tick(86402000)==1
    assert not p.locator('#dmMadenInvite').count()
    p.evaluate("document.querySelector('#busy').remove()")
    assert tick(31000)
    assert p.locator('dialog').get_attribute('data-game')=='new-launch'
    assert not p.locator('.zi-reward').count()
    assert 'YAYINDA' in p.locator('dialog').inner_text()
    assert p.locator('.zi-go span').text_content()=='Şimdi oyna'
    p.wait_for_timeout(200)
    assert 'new-launch' in viewed
    p.locator('.zi-later').click()
    p.evaluate("localStorage.removeItem('dm:game-invite:v1:second'); document.dispatchEvent(new Event('dm:login'))")
    assert tick(86402000)
    assert p.locator('dialog').get_attribute('data-game')!='new-launch'
    p.locator('.zi-later').click()
    p.evaluate("void (window.dmGameAnnouncementCatalog=(()=>{const catalog=dmGameAnnouncementCatalog;return args=>catalog(args).filter(g=>g.id==='papizzleActivity')})())")
    assert tick(86402000)
    assert p.locator('dialog').get_attribute('data-game')=='papizzleActivity'
    assert p.locator('.zi-media svg image').count()
    print('OK')
    p.locator('.zi-later').click()
    p.evaluate("""()=>{
      const game={id:'next-game',label:'Sonraki oyun',art:'art.webp',at:Date.now()+3600000,early:true,play:()=>window.opened=true};
      window.dmGameAnnouncementCatalog=()=>[game];
      window.aktifOgrenciAdi='third';document.dispatchEvent(new Event('dm:login'));
    }""")
    assert tick(130000) and 'YAKINDA' in p.locator('dialog').inner_text()
    p.locator('.zi-later').click()
    assert tick(86402000) and 'YAYINDA' in p.locator('dialog').inner_text()
    p.locator('.zi-go').click()
    assert p.evaluate('opened')
    assert not tick(86402000)
    print('Release OK')
