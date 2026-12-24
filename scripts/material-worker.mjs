import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','ingilizce');
const url='https://nxfqlutulxqzqgwewssd.supabase.co';
const worker=url+'/functions/v1/teacher-material-worker';
const oidc=async()=>{
 const endpoint=process.env.ACTIONS_ID_TOKEN_REQUEST_URL,token=process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
 if(!endpoint||!token)throw Error('GitHub workflow identity missing');
 const u=new URL(endpoint);u.searchParams.set('audience',worker);
 const r=await fetch(u,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('GitHub workflow identity unavailable');
 const body=await r.json();if(!body.value)throw Error('GitHub workflow identity unavailable');return body.value;
};
const rpc=async(name,body={})=>{
 const operation=name==='dm_material_claim'?'claim':name==='dm_material_finish'?'finish':null;
 if(!operation)throw Error('Unsupported worker operation');
 const r=await fetch(worker,{method:'POST',headers:{Authorization:'Bearer '+await oidc(),'content-type':'application/json'},body:JSON.stringify({operation,...body}),signal:AbortSignal.timeout(35000)});
 if(!r.ok)throw Error('Worker '+operation+' failed ('+r.status+')');return r.json();
};
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ttf':'font/ttf','.pdf':'application/pdf','.svg':'image/svg+xml','.css':'text/css'};
const server=createServer(async(req,res)=>{
 try{
  if(req.method!=='GET')throw Error();
  const target=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!target.startsWith(root+path.sep)||!types[path.extname(target)])throw Error();
  res.setHeader('content-type',types[path.extname(target)]);
  res.end(await readFile(target));
 }catch{res.statusCode=404;res.end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const host='http://127.0.0.1:'+server.address().port;
let browser;
try{
 for(let i=0;i<5;i++){
  const job=await rpc('dm_material_claim');if(!job){console.log('Pilot material queue: no due jobs');break;}
  browser??=await chromium.launch({headless:true,args:['--no-sandbox']});
  let context;
  try{
   // Public lesson data only, no teacher session token sent to renderer.
   let lessonData=null;
   if(job.kind==='lesson-book'){
    const s=job.snapshot;
    if(!Array.isArray(s.chosen)||!s.chosen.length||s.chosen.length>12)throw Error('Ders konu sınırı 12.');
    lessonData=[];
    for(const topic of s.chosen){
     const u=new URL(url+'/functions/v1/diji-api');u.search=new URLSearchParams({islem:'dersKonuDetayGetir',seviye:s.level,kategori:s.category,konu:topic});
     const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Ders kaynağı yanıt vermedi.');
     const data=await r.json();if(!data||typeof data!=='object'||Array.isArray(data)||data.ok===false)throw Error('Ders verisi okunamadı.');
     lessonData.push({topic:{seviye:s.level,kategori:s.category,konuAdi:topic},data});
    }
   }
   context=await browser.newContext();
   // Allow local project assets and the app's existing public storage assets ONLY.
   await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin===host||u.protocol==='blob:'||u.protocol==='data:'||(u.origin===new URL(url).origin&&u.pathname.startsWith('/storage/v1/object/public/'))||u.origin==='https://app.dijimedu.com')return route.continue();
    return route.abort();
   });
   const page=await context.newPage();await page.goto(host+'/material-worker.html',{waitUntil:'load',timeout:30000});
   const files=await Promise.race([page.evaluate(async ({job,lessonData})=>{
    const blobs=await window.DMMaterialRenderer.render(job,lessonData);
    return Promise.all(blobs.map(async(blob,index)=>{
     if(blob.size>8000000)throw Error('PDF boyutu sınırı aşıldı.');
     const raw=new Uint8Array(await blob.arrayBuffer());let text='';
     for(let i=0;i<raw.length;i+=8192)text+=String.fromCharCode(...raw.subarray(i,i+8192));
     return {name:index?'DijiMedu-Cevap-Anahtari.pdf':'DijiMedu-Materyal.pdf',data:btoa(text)};
    }));
   },{job,lessonData}),new Promise((_,reject)=>{const timer=setTimeout(()=>reject(Error('PDF üretim süresi doldu.')),180000);timer.unref()})]);
   if(!await rpc('dm_material_finish',{job_id:job.id,lease_id:job.lease,output:files}))throw Error('İş kaydı tamamlanamadı.');
   console.log('Material PDF ready',job.id);
  }catch(error){
   // Limit error text and avoid embedding request URLs/keys or snapshot data.
   console.error('Material job failed',job.id,error.name);
   await rpc('dm_material_finish',{job_id:job.id,lease_id:job.lease,failure:'PDF üretilemedi. Kaynakları ve şablonu kontrol edin.'}).catch(()=>{});
  }finally{await context?.close()}
 }
}finally{await browser?.close();server.close()}
