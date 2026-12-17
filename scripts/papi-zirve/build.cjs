const {readFileSync:read,writeFileSync:write}=require('fs');
(async()=>{
 const css=[800,900].map(weight=>['latin-ext','latin'].map((r,j)=>'@font-face{font-family:Nunito;font-style:normal;font-weight:'+weight+';font-display:swap;src:url(data:font/woff2;base64,'+read('node_modules/@fontsource/nunito/files/nunito-'+r+'-'+weight+'-normal.woff2').toString('base64')+') format("woff2");unicode-range:'+(j?'U+0000-00FF,U+0131,U+2000-20FF,U+2122':'U+0100-0130,U+0132-024F,U+1E00-1EFF')+'}').join('\n')).join('\n')
 const js=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,format:'iife',minify:true,target:'es2020',write:false,define:{__TEST__:process.argv.includes('qa')?'true':'false'}}).outputFiles[0].text;
 const lic=['three','@fontsource/nunito'].map(n=>read('node_modules/'+n+'/LICENSE','utf8')).join('\n');
 const html=read('game.html','utf8').replace('##STYLES##',()=>css+'\n'+read('style.css','utf8').replace(/IMG\((.*?)\)/g,(_,x)=>'url("'+x+'.webp?v=1")')).replace('##SCRIPT##',()=>js.replaceAll('</script','<\\/script')).replace('##LIC##',()=>lic);
 write('../../ingilizce/papi-zirve/'+(process.argv.includes('qa')?'qa.html':'index.html'),html);console.log(html.length);
})()
