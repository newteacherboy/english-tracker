# Run with Python Playwright + Chromium. No network access or real tokens required.
from pathlib import Path
import os
app=Path(__file__).resolve().parents[1]/'ingilizce'
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=['--disable-gpu'])
 ctx=b.new_context(viewport={'width':375,'height':812})
 s=dict(seq=0,seen=-1,recent=True,target=dict(screen='home'))
 events=[]
 def serve(r):
  if r.request.method=='GET':return r.fulfill(body='<body style="padding-top:90px"><div class="ds-header"><select><option>1</option><option>2</option></select></div><div class="ds-tiles"><button data-board-route="exams">E</button><button data-studio-target="annual-plans">P</button><button class="ds-0">Games</button><button class="ds-1">Slides</button><button class="ds-3">Study</button></div><button data-route="home">Home</button><button data-route="league">Private</button></body>',content_type='text/html')
  x=r.request.post_data_json;op=x['operation'];t=x['payload']
  if op in ('set','panel_route'):
   assert x['revision']==s['seq']
   events.append([op,t]);s.update(seq=s['seq']+1,target=t)
   if op=='panel_route':s.update(seen=s['seq'])
  if op=='ack':s.update(seen=x['revision'],error=t['error'])
  r.fulfill(json=s)
 ctx.set_default_timeout(2500);ctx.route('**/*',serve)
 board,p=[ctx.new_page() for _ in range(2)]
 for page in (board,p):
  page.on('pageerror',lambda exc: print('ERROR',exc))
  page.on('console',lambda x:print(x.text[:160]))
  page.goto('https://nxfqlutulxqzqgwewssd.supabase.co/')
  page.add_script_tag(path=str(app/'tahta/remote.js'))
  page.evaluate("window.visits=[];window.go=async (screen,target)=>visits.push(target);true")
 board.evaluate("dmBoardRemote.board({pairingId:'test',teacherToken:'board'},go)")
 p.evaluate("dmBoardRemote.panel('test','phone',go,async()=>window.revoked=true,()=>true)")
 p.wait_for_timeout(900)
 p.wait_for_selector('text=Tahta bağlı',timeout=2500)
 p.click('.ds-0');p.click('.ds-1')
 board.wait_for_function("visits.at(-1)?.screen==='presentations'",timeout=4500)
 p.evaluate("""for(let slide of [1,2])document.dispatchEvent(new CustomEvent('dm:board-view',{detail:{screen:'presentations',book:'5',unit:2,slide}}))""")
 board.wait_for_function("visits.at(-1)?.slide===2",timeout=4500)
 p.click('[data-route=league]');p.click('text=Duraklat');p.click('.ds-3');p.wait_for_timeout(1100)
 assert len(events)==4,events
 p.click('text=Devam Et');p.focus('select');p.keyboard.press('ArrowDown')
 board.wait_for_function("visits.at(-1)?.classId==='2'",timeout=4500)
 board.click('.ds-3')
 p.wait_for_function("visits.at(-1)?.screen==='study'",timeout=5000)
 p.click('[data-board-route=exams]')
 board.wait_for_function("visits.at(-1)?.screen==='exams'",timeout=4500)
 board.click('[data-studio-target=annual-plans]')
 p.wait_for_function("visits.at(-1)?.screen==='annual-plans'",timeout=4500)
 p.click('text=Kes');assert p.evaluate('revoked && !document.querySelector("#dmPanelSync")')
 print('PASS',events)
 ctx.close()
 ctx=b.new_context()
 def route(r):
  url=r.request.url.split('?')[0].split('/')[-1]
  data={'board.js':(app/'teacher-board/board.js').read_text(),'answer-cue.js':'export function playAnswerCue(){}','board-data.js':'export const boardEditions={},answersForBook=async()=>({}),mediaForBook=async()=>null','book-media.js':'','primary-scripts.js':'export function attachScript(){}','grade2.js':"""export function attachGrade2({shell}){let b=document.createElement('button');b.className='g2-step';b.onclick=()=>window.steps++;shell.append(b)}"""}
  r.fulfill(content_type='text/javascript' if url.endswith('.js') else 'text/css' if url.endswith('.css') else 'text/html',body=data.get(url,' '))
 ctx.route('**/*',route)
 p=ctx.new_page()
 p.on('pageerror',lambda err:print('ERROR',err))
 p.goto('https://test.local/')
 p.evaluate("""async()=>{
  window.steps=0;window.views=[];document.addEventListener('dm:board-view',e=>views.push(e.detail))
  const m=await import('./board.js')
  const pages=[11,12].map(number=>({number,areas:[],width:308,height:435}))
  const catalog={grade:2,themes:[{id:1,title:'School',pages}]}
  await m.openBoard({isCurrent:()=>true,request:async op=>op==='teacherBoardCatalog'?catalog:{url:document.createElement('canvas').toDataURL()}})
  window.d=document.querySelector('dialog')
  await d.followPanel({book:'2',unit:1,slide:1})
 }""")
 print(p.evaluate('[views,d.innerText.slice(-140),d.querySelectorAll(".g2-step").length]'))
 p.evaluate("d.followPanel({book:'2',unit:1,slide:1,reveal:'step'})")
 assert p.evaluate("steps===1&&views.length===0")
 p.evaluate("d.querySelector('[data-action=next]').click()")
 p.wait_for_selector('.g2-step',state='attached',timeout=2000)
 p.evaluate("d.querySelector('.g2-step').click()")
 print(p.evaluate('views'))
 assert p.evaluate("views[0].slide===2&&views[1].reveal==='step'&&steps===2")
 print('PASS')
 b.close()
