require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,outfile:'dist/game.js'})
