const fs=require('fs'),path=require('path');
const read=p=>fs.readFileSync(p,'utf8'),data=(p,mime)=>'data:'+mime+';base64,'+fs.readFileSync(p).toString('base64');
const modules=fs.existsSync('node_modules/three')?'node_modules/':'../../../node_modules/';const fontBase=modules+'@fontsource/nunito/files/';
const fonts=[800,900].map(w=>['latin-ext','latin'].map((s,j)=>'@font-face{font-family:Nunito;font-weight:'+w+';src:url('+data(fontBase+'nunito-'+s+'-'+w+'-normal.woff2','font/woff2')+') format("woff2");font-display:swap;unicode-range:'+(j?'U+0000-00FF,U+0131,U+2000-20FF,U+2122':'U+0100-0130,U+0132-024F,U+1E00-1EFF')+'}').join('\n')).join('\n');
const css=fonts+'\n'+read('style.css').replace('##MAP##','"'+'map.webp'+'"')
const js=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,format:'iife',write:false,target:'es2020',define:{__TEST__:String(process.argv.includes('qa')),__MAP__:JSON.stringify('map.webp'),__CART__:JSON.stringify(fs.existsSync('cart.webp')?data('cart.webp','image/webp'):'')}}).outputFiles[0].text;
const html=read('game.html').replace('##CSS##',()=>css).replace('##JS##',()=>js.replaceAll('</script','<\\/script'))
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync(process.argv.includes('qa')?'qa.html':'dist/index.html',html+'\n<!--\n'+read(modules+'three/LICENSE')+'\n'+read(modules+'@fontsource/nunito/LICENSE')+'\n-->')
