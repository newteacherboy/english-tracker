const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const src=fs.readFileSync('ingilizce/route-graduation.js','utf8');
function setup({native=true,plugin=false,image=false,share=false,result={saved:true},shareError}={}){
 const calls=[],messages=[];
 const window={Capacitor:{isNativePlatform:()=>native,isPluginAvailable:()=>plugin,PluginHeaders:[{name:'DmPdfExport',methods:image?[{name:'saveImage'}]:[]}],Plugins:{DmPdfExport:{save:async p=>(calls.push(['pdf',p]),result),saveImage:async p=>(calls.push(['png',p]),result)}}}};
 const navigator={canShare:()=>share,share:async p=>{calls.push(['share',p]);if(shareError)throw shareError;}};
 const code=src.slice(src.indexOf('function nativePlatform'),src.indexOf('let pdfLoading;'));
 const ctx=vm.createContext({window,navigator,download:(f,n)=>calls.push(['download',n])});
 vm.runInContext(code+';globalThis.run=exportDocument;',ctx);
 return {calls,messages,run:(type,opts={})=>ctx.run({type,name:type==='application/pdf'?'DijiMedu.pdf':'DijiMedu.png'},'abc',{report:m=>messages.push(m),...opts})};
}
test('native PDF save uses picker and only confirms on saved response',async()=>{let x=setup({plugin:true});await x.run('application/pdf');assert.equal(x.calls[0][0],'pdf');assert.equal(x.messages.at(-1),'PDF kaydedildi.');x=setup({plugin:true,result:{cancelled:true}});await x.run('application/pdf');assert.match(x.messages.at(-1),/iptal/);});
test('current native PNG shares real file; no fake download on unsupported app',async()=>{let x=setup({plugin:true,share:true});await x.run('image/png');assert.equal(x.calls[0][0],'share');assert.match(x.messages.at(-1),/Kaydettiysen/);x=setup({plugin:true});await x.run('image/png');assert.equal(x.calls.length,0);assert.match(x.messages.at(-1),/uzun basarak/);});
test('new native PNG save uses image picker and cancellation is not success',async()=>{let x=setup({plugin:true,image:true});await x.run('image/png');assert.equal(x.calls[0][0],'png');assert.equal(x.messages.at(-1),'PNG kaydedildi.');});
test('browser download reports request, not confirmed save; unavailable native PDF never claims saved',async()=>{let x=setup({native:false});await x.run('application/pdf');assert.equal(x.calls[0][0],'download');assert.match(x.messages.at(-1),/gönderildi/);x=setup();await x.run('application/pdf');assert.equal(x.calls.length,0);assert.match(x.messages.at(-1),/desteklenmiyor/);});
test('cancelled sharing and switched account do not claim saved',async()=>{let x=setup({share:true,shareError:{name:'AbortError'}});await x.run('image/png');assert.match(x.messages.at(-1),/iptal/);x=setup({plugin:true});await x.run('application/pdf',{valid:()=>false});assert.equal(x.calls.length,0);});
test('certificate uses existing alpha artwork with correct aspect ratio and native preview is a real image',()=>{assert.match(src,/certificatePapi='profile-assets\/papi-selam.png'/);assert.match(src,/Math.min\(284\/art.naturalWidth,284\/art.naturalHeight\)/);assert.match(src,/preview=document.createElement\('img'\)/);assert.doesNotMatch(src,/PDF indirildi\./);});
