const fs=require('fs'),es=require('esbuild')
const js=es.buildSync({entryPoints:['run.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('rush.html',fs.readFileSync('screen.html','utf8').replace('FONT',fs.readFileSync('m.woff').toString('base64')).replace('GAME',()=>js.replace(/<\/script/gi,'<\\/script')))
fs.appendFileSync('rush.html','\n<!--\n'+fs.readFileSync('./three-LICENSE','utf8')+'\n'+fs.readFileSync('OFL.txt','utf8').replaceAll('--','—')+'\n-->')
