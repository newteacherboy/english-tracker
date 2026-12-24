import os,subprocess,tempfile,threading,http.server,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'ingilizce'
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox'])
 p=b.new_page()
 p.goto(f'http://127.0.0.1:{httpd.server_port}/material-worker.html')
 p.add_script_tag(url=f'http://127.0.0.1:{httpd.server_port}/teacher-material-identity.js')
 results=p.evaluate("""async()=>{
 const factory=await DMTeacherWorksheetPDF.engine();
 const logoCanvas=document.createElement('canvas');logoCanvas.width=logoCanvas.height=32;logoCanvas.getContext('2d').fillRect(0,0,32,32);
 const identity={enabled:true,showSchool:true,showTeacher:true,school:'Örnek Okul',teacher:'Çağla Öğretmen',logo:logoCanvas.toDataURL('image/jpeg'),showLogo:true};
 const words=[['apple','elma'],['pear','armut'],['plum','erik'],['peach','şeftali']].map(([en,tr],i)=>({en,tr,id:'t'+i,unit:1}));
 const pool=DMTeacherWorksheetQuestions.makeTypedPool(words,{grade:5,selectedTypes:['enTr']});
 const config={grade:5,selectedUnits:[1],unitTitle:()=> 'Health',questions:pool.slice(0,4),images:new Map()};
 const worksheet=DMTeacherWorksheetPDF.compose({...config,materialIdentity:identity},factory);
 const free=DMTeacherWorksheetPDF.compose(config,factory);
 const theme={grade:2,title:'Test Theme',unit:1,examples:[]};
 const themeLayout=DMTeacherThemePack.compose({theme,selected:new Set(),data:{words:[],glossary:[],phrases:[],practice:[]},customKey:['Test answer'],materialIdentity:identity},factory);
 const topic=DMTeacherLessonBook.normalize({seviye:'A1',kategori:'grammar',konuAdi:'Simple Present'},{anlatimHTML:'<p>Use the simple present for routines.</p>',ornekler:[{en:'I walk.',tr:'Yürürüm.'}],testJSON:[{soru:'I ___ every day.',secenekler:['walk','walks'],dogru:0}]},new Set(['lesson','examples','test','key']));
 const lesson=DMTeacherLessonBook.compose({topics:[topic],level:'A1',category:'grammar',selected:new Set(['lesson','examples','test','key']),bilingual:true,compact:true,materialIdentity:identity},factory);
 const cert=DMMaterialIdentity.certificate(factory,identity,['Ada Çelik','Ömer Işık'],{type:'achievement',date:'24.12.2026',group:'5-A'},null);
 const zip=await DMMaterialIdentity.zipCertificates(factory,identity,['Ada Çelik','Ömer Işık'],{type:'achievement'},null,()=>true);
 const blobs=[zip,worksheet.blob(worksheet.student),worksheet.blob(worksheet.key),free.blob(free.student),themeLayout.blob(),lesson.blob(),cert];
 return Promise.all(blobs.map(async blob=>Array.from(new Uint8Array(await blob.arrayBuffer()))));
 }""")
 import zipfile,io
 with zipfile.ZipFile(io.BytesIO(bytes(results.pop(0)))) as archive:
  assert archive.testzip() is None and len(archive.namelist())==2
  for i,n in enumerate(archive.namelist()):
   text=subprocess.check_output(['pdftotext','-','-'],input=archive.read(n)).decode()
   assert ['Ada Çelik','Ömer Işık'][i] in text and ['Ömer Işık','Ada Çelik'][i] not in text
 for i,data in enumerate(results):
  path=Path(tmp)/f'{i}.pdf';path.write_bytes(bytes(data))
  t=subprocess.check_output(['pdftotext',str(path),'-']).decode()
  if i==2: assert 'Örnek Okul' not in t
  else: assert 'Örnek Okul' in t and 'Çağla Öğretmen' in t,(i,t[:300])
  if i==5:
   assert 'Ada Çelik' in t and 'Ömer Işık' in t
   info=subprocess.check_output(['pdfinfo',str(path)]).decode()
   assert 'Pages:           2' in info,info
  print(i,len(data), 'verified',flush=True)
 b.close()
httpd.shutdown()
