// Une y traduce el juego para navegadores antiguos (Chrome 61 y posteriores). `npm run construir`
import{build}from'esbuild';import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';
const c={minify:true,target:'chrome61',charset:'utf8',legalComments:'inline',logLevel:'warning'};
for(const[e,s]of[['tele','app'],['movil','movil'],['reposado','reposado'],['llegada','llegada/llegada']])await build({...c,entryPoints:[`src/${e}.js`],bundle:true,format:'iife',outfile:s+'.js'});
await build({...c,entryPoints:['net/peerjs.min.js'],outfile:'peerjs.js'});
for(const[h,s,r=s]of[['index.html','app.js'],['movil.html','movil.js'],['reposado.html','reposado.js'],['llegada/index.html','llegada.js','llegada/llegada.js']]){const v=createHash('sha1').update(readFileSync(r)).digest('hex').slice(0,8);writeFileSync(h,readFileSync(h,'utf8').replace(new RegExp(s.replace('.','\\.')+'\\?v=\\w+'),s+'?v='+v))}
