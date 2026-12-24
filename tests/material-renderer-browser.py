import os,subprocess,tempfile,threading,http.server,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'ingilizce'
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox'])
 p=b.new_page()
 p.on('pageerror',lambda e:print('page error',e))
 p.goto(f'http://127.0.0.1:{httpd.server_port}/material-worker.html')
 results=p.evaluate("""async()=>{
 const words=[['apple','elma'],['pear','armut'],['plum','erik'],['peach','şeftali'],['grape','üzüm'],['orange','portakal']].map(([en,tr],i)=>({en,tr,id:'t'+i,unit:1}));
 const pool=DMTeacherWorksheetQuestions.makeTypedPool(words,{grade:5,selectedTypes:['enTr']});
 const jobs=[
 {kind:'worksheet',snapshot:{grade:5,units:[1],pool,questions:pool.slice(0,4),selectedTypes:['enTr'],count:4}},
 {kind:'lesson-book',snapshot:{level:'A1',category:'grammar',chosen:['Simple Present'],selected:['lesson','examples','test','key'],bilingual:true,compact:true}},
 {kind:'theme-pack',snapshot:{grade:2,unit:1,selected:['grammar','phrases','reading','practice'],paper:'mono',limit:12,questionCount:8}}
 ];
 const lessonData=[{topic:{seviye:'A1',kategori:'grammar',konuAdi:'Simple Present'},data:{anlatimHTML:'<p>Use the simple present for routines.</p>',ornekler:[{en:'I walk.',tr:'Yürürüm.'}],testJSON:[{soru:'I ___ every day.',secenekler:['walk','walks'],dogru:0}]}}];
 const out=[];
 for(const job of jobs){
  job.identity={enabled:true,school:"Test Okulu",showSchool:true};
  const blobs=await DMMaterialRenderer.render(job,lessonData);
  for(const blob of blobs){
   const bytes=new Uint8Array(await blob.arrayBuffer());
   out.push({kind:job.kind,data:Array.from(bytes),size:blob.size})
  }
 }
 return out;
 }""")
 for i,r in enumerate(results):
  f=Path(tmp)/f'{i}.pdf';f.write_bytes(bytes(r['data']))
  text=subprocess.check_output(['pdftotext',str(f),'-']).decode()
  assert 'Test Okulu' in text, text[-200:]
  assert text.strip() and r['size']>1000
  print(r['kind'],r['size'],text[:60].replace('\n',' '),flush=True)
 assert len(results)>=4
 b.close()
httpd.shutdown()
