const es=require('esbuild'),qa=process.argv.includes('qa')
es.buildSync({entryPoints:['main.js'],bundle:true,minify:true,define:{__TEST__:String(qa)},outfile:qa?'../../test.js':'../../ingilizce/papi-kristal/game.js'})
es.buildSync({entryPoints:['verify.js'],bundle:true,format:'esm',minify:true,outfile:'../../supabase/functions/papi-kristal/engine.js'})
