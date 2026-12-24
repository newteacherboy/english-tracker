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
 for n in [1,2]:
  p.select_option('#mode',index=n);assert p.evaluate('check() && rows.length===4')
 b.close()
