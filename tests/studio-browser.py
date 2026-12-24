"""Offline browser checks. All network requests are intercepted."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]/'ingilizce'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox'])
 for width in (375,1280):
  p=b.new_page(viewport={'width':width,'height':812})
  p.set_default_timeout(3000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def intercept(route):
   if route.request.url.endswith('/billing'):
    route.fulfill(json={'role':'teacher','plan':'premium_pro','purchasePlan':'free','canBuy':False,'ok':True})
   else: route.fulfill(body='<main id="app"></main>',content_type='text/html')
  p.route('**/*',intercept)
  p.goto('https://fixture.invalid/')
  for f in ['teacher-homework-studio','teacher-gift','dm-satis']:
   p.add_script_tag(path=str(base/(f+'.js')))
  p.evaluate("""()=>{
   window.calls=[];
   window.ctx={isOwner:()=>true,onBack:()=>{},request:async(op,data)=>{
    calls.push({op,data});
    if(op==='list')return {today:'2026-12-24',classes:[{grade:5,branch:'A'}],catalog:[{level:'A1',category:'grammar',topic_name:'Family',id:'unit'}],
     annual:[{code:'P03',weeks:[{hafta:1,aciklama:'Family life'}]}]};
    if(op==='status')return {period:'2026-12-01',students:[{id:'s',label:'Ada'}]};
    if(op==='grant')return {gift:{name:'Ada',start:'2026-12-24',end:'2026-12-29'}};
    return {ok:true}
   }};
   window.stopHomework=DMHomeworkStudio(app,ctx)
  }""")
  p.get_by_label('Konu seçimi').select_option('annual')
  p.get_by_label('1. hafta').select_option('unit')
  p.get_by_text('Programı kaydet').click()
  assert p.evaluate("calls.some(c=>c.op==='create'&&c.data.approval&&c.data.topics[0]==='unit'&&c.data.code==='P03')")
  assert p.evaluate('document.body.scrollWidth<=innerWidth')
  p.evaluate("()=>{stopHomework();window.confirm=()=>true;return DMTeacherGift(app,ctx).then(()=>true)}")
  p.locator('select').select_option('s')
  p.get_by_text('Hediye ver',exact=True).click()
  p.get_by_text('Ada · Bu ayın hediyesi verildi').wait_for()
  assert p.evaluate("calls.filter(c=>c.op==='grant').length===1")
  p.evaluate("""()=>{window.dmTeacherPortalMode=true;sessionStorage.setItem('dm_tp_session',JSON.stringify({teacherToken:'test'}));return DMSatis.ogretmenPlanlari()}""")
  p.locator('.dmp-buy').wait_for()
  assert p.locator('.dmp-buy').is_disabled() and not p.locator('[data-period]').count()
  assert 'NaN' not in p.locator('.dmp').inner_text()
  assert not errors,errors
  print(width,'homework, gift, annual offer OK')
  p.close()
 b.close()
