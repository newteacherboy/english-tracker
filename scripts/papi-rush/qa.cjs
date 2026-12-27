const {chromium}=require('playwright')
;(async()=>{
process.env.FONTCONFIG_PATH='/tmp';process.env.FONTCONFIG_FILE='/tmp/fonts.conf';const b=await chromium.launch({executablePath:await require('@sparticuz/chromium').executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:375,height:667}})
p.on('pageerror',e=>console.log(e.message))
const fs=require('fs')
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))})
await p.setViewportSize({width:348,height:670})
const js=require('esbuild').buildSync({stdin:{contents:fs.readFileSync('run.js','utf8').replaceAll('window.frameElement','window.mock').replace('function pack(k){','const plan=[];function pack(k){').replace('function reset(){','function reset(){plan.length=0;').replace('prev=category','plan.push({pos,category,route});prev=category').replaceAll('requestAnimationFrame(frame)','')+fs.readFileSync('bot.txt','utf8').replace('run(1/90)','run(1/90);ticks++').replace('errors.slice(0,4)','ticks,controls'),resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text

await p.setContent(fs.readFileSync('screen.html','utf8').split('<script>')[0].replace('FONT',fs.readFileSync('m.woff').toString('base64')))
await p.evaluate(()=>window.mock={dataset:{},rush:{initial:{bests:{},wallet:0,owned:[0],skin:0,selected:1,records:{},remaining:null}}})
await p.addScriptTag({content:js})
let verifier=(await import('data:text/javascript;base64,'+fs.readFileSync('engine.js').toString('base64'))).verifyRun
for(let [n,mode,d,c,col,ticks,ctrl] of await p.evaluate(()=>bot())){
 const a=verifier(n,1,ctrl,ticks)
 if(!a||a.meters!==d||a.coins!==c||!a.won)throw Error('Replay mismatch '+n);console.log(n,mode,d,c,a&&a.stars,(a&&a.meters===d&&a.coins===c&&a.won===(mode==='celebrate'))?'ok':'ERR')
}
}finally{await b.close()}})()
