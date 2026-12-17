const pw=require("playwright");
module.exports=async function(width=404,height=840){
 const c=(await import('@sparticuz/chromium')).default;
 const b=await pw.chromium.launch({headless:true,args:[...c.args,'--enable-unsafe-swiftshader'],executablePath:await c.executablePath()});
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true});
 p.on('console',m=>{if(!m.text().includes("ReadPixels")) console.log(m.text().slice(0,1000))});
 p.on('pageerror',e=>console.log("ERROR",e.stack));
 return {b,p}
}
if(require.main===module)(async()=>{let {b,p}=await module.exports(); console.log(await p.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))); await b.close()})()
