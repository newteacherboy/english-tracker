const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const code=fs.readFileSync(__dirname+'/../ingilizce/email-verification.js','utf8'),html=fs.readFileSync(__dirname+'/../ingilizce/hesap-dogrula.html','utf8');
(async()=>{
for(const [userAgent,mode] of [['iPhone','store'],['Android','store'],['iPad','stop'],['Android','invalid'],['iPhone','missing'],['Android','native'],['iPhone','native'],['Windows','desktop'],['Android','retry'],['iPhone','pending'],['Macintosh','ipad'],['Android','hide'],['iPhone','offline'],['Android','installed']]){
let timer,redirect='',calls=0,events={},session={},el={};
for(let m of html.matchAll(/id="(\w+)"( hidden)?/g))el[m[1]]={hidden:!!m[2]};
let win={navigator:{userAgent,platform:'MacIntel',maxTouchPoints:mode==='ipad'?5:0},history:{replaceState(){win.location.hash=''}},location:{hash:mode==='missing'?'':'#token='+'a'.repeat(72),replace(s){redirect=s}},URLSearchParams,
localStorage:{setItem(k,v){session[k]=v}},sessionStorage:{removeItem(){}},addEventListener(k,f){events[k]=f},setInterval(f){timer=f},clearInterval(){timer=null},
document:{getElementById:k=>el[k],addEventListener(k,f){events[k]=f},querySelector:()=>({classList:{add(){}}}),createElement:()=>({}),head:{append(){}}},
async fetch(url,o){calls++;assert.equal(JSON.parse(o.body).islem,'emailDogrula');if(mode==='offline'||mode==='retry'&&calls===1)throw Error();const ok=!['invalid','pending'].includes(mode);return {ok,json:async()=>ok?{ok:true,token:'fixture',ogrenci:'Test',emailVerified:true}:{ok:false}}}};
win.window=win;if(mode==='native')win.Capacitor={isNativePlatform:()=>true};if(mode==='installed')win.androidBridge={postMessage(){}};
vm.runInNewContext(code,win);await new Promise(setImmediate);assert.equal(win.location.hash,'');if(mode==='retry')await el.verify.onclick();
if(mode==='stop')el.stop.onclick();if(mode==='hide'){win.document.hidden=true;events.visibilitychange()}
for(let i=0;i<3;i++){if(timer)assert.equal(redirect,'');timer?.()}
if(['native','desktop','installed'].includes(mode)){assert.equal(redirect,'./');assert.equal(session.ing_token,'fixture')}
else {assert(!session.ing_token);if(['store','retry','ipad'].includes(mode)){assert.equal(new URL(redirect).hostname,userAgent==='Android'?'play.google.com':'apps.apple.com');assert(!redirect.includes('token'))}else assert.equal(redirect,'')}
assert.equal(calls,mode==='missing'?0:mode==='retry'?2:1);console.log('PASS',userAgent,mode)
}})()
