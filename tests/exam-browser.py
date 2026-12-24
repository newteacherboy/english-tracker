from playwright.sync_api import sync_playwright
from pathlib import Path
from docx import Document
import subprocess,tempfile,os
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':375,'height':812})
 p.on('pageerror',lambda e:print('ERROR',e))
 p.add_init_script('window.demoPractice='+subprocess.check_output(['node','scripts/exam-seed.cjs','--json']).decode())
 p.goto((Path(__file__).resolve().parents[1]/'ingilizce/teacher-exam.html').as_uri())
 p.evaluate("window.print=()=>{}")
 p.set_default_timeout(2500)
 for g in range(5,13):
  p.select_option('#grade',str(g))
  for ex in ['1','2']:
   p.select_option('#exam',ex)
   for i in range(1,6):
    p.select_option('#scenario',str(i))
    assert p.evaluate('check() && document.body.scrollWidth<=375 && rows.every(r=>r.q.length===3 && r.q.every(Boolean))'),(g,ex,i)
    p.select_option('#version','B')
    assert p.evaluate('check()')
    assert p.evaluate('!sets.A.some(a=>sets.B.some(b=>a.q[0]===b.q[0]))')
    p.select_option('#version','A')
  print(g,'ok',flush=True)
  for button in ['teacher','student']:
   p.click('#'+button)
   path=tmp+'/check.pdf'
   p.pdf(path=path,prefer_css_page_size=True)
   t=subprocess.check_output(['pdftotext',path,'-']).decode()
   assert ('Örnek:' in t)==(button=='teacher'),(g,t[:200])
   print(button,t.count('\f'))
 for id in ['word','answers','save']:
  with p.expect_download() as f:p.click('#'+id)
  path=tmp+'/'+id;f.value.save_as(path)
  if id!='save':assert ('Örnek:' in ' '.join(x.text for x in Document(path).paragraphs))==(id=='answers')
 p.select_option('#grade','6')
 p.set_input_files('#restore',tmp+'/save')
 p.wait_for_function('document.querySelector("#grade").value==="12"')
 p.on('dialog',lambda d:d.accept())
 p.set_input_files('#blueprint',{'name':'test.csv','mimeType':'text/csv','buffer':b'kod;adet\nE12.1.R1;1\nE12.2.R1;1'})
 p.wait_for_function('rows.length===2 && check()')
 p.select_option('#version','B')
 assert p.evaluate('rows.length===2 && check()')
 p.click('#dept summary')
 p.click('#official')
 assert p.evaluate('rows.length>2 && check()')
 for n in [1,2]:
  p.select_option('#mode',index=n);assert p.evaluate('check() && rows.length===4')
 # Exercise the MP3 encoder with a silent mono PCM fixture. No microphone is opened.
 import io,wave
 buf=io.BytesIO()
 with wave.open(buf,'wb') as f:
  f.setparams((1,2,8000,0,'NONE',''));f.writeframes(bytes(8000))
 mp3=p.evaluate('async bytes=>Array.from(new Uint8Array(await (await examMp3(new Blob([new Uint8Array(bytes)],{type:"audio/wav"}))).arrayBuffer()))',list(buf.getvalue()))
 assert len(mp3)>1000 and mp3[0]==255
 # Real iframe entry, without any embedded demo questions.
 wrapper=b.new_page()
 base=Path(__file__).resolve().parents[1]/'ingilizce'
 wrapper.route('https://fixture.invalid/**',lambda route:route.fulfill(path=str(base/route.request.url.split('invalid/')[1])))
 wrapper.set_content('<iframe src="https://fixture.invalid/teacher-exam.html"></iframe>')
 shell=wrapper.frames[1]
 assert shell.locator('#student').is_disabled()
 bank=p.evaluate('demoPractice')
 shell.evaluate('''async bank=>{
  window.bankRequest=()=>{};

  await sync('list',{}, {admin:false,items:[{grade:5,code:'ENG.5.1.R2',state:'approved',body:['Test prompt','Test answer','A;B'],level:1}],practice:bank})
 }''',bank)
 assert shell.evaluate('check() && !document.getElementById("student").disabled')
 shell.select_option('#exam','1')
 assert shell.evaluate('rows.some(r=>r.approved && r.q[0]==="Test prompt")')
 shell.select_option('#difficulty',index=2)
 assert shell.evaluate('rows.every(r=>!r.approved)')
 b.close()
