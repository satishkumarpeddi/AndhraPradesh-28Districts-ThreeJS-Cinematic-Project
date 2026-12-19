// Bundles src/ into ONE self-contained output/explainer.html (offline, double-click to open).
import {build} from 'esbuild';
import fs from 'fs';
await build({entryPoints:['src/scenes/main.js'],bundle:true,minify:true,format:'iife',outfile:'output/bundle.js',logLevel:'warning'});
const shell=fs.readFileSync('scripts/shell.html','utf8');
const js=fs.readFileSync('output/bundle.js','utf8').replace(/<\/script/g,'<\\/script');
fs.writeFileSync('output/explainer.html',shell.replace('/*JS*/',()=>js));
fs.unlinkSync('output/bundle.js');
console.log('output/explainer.html written',(fs.statSync('output/explainer.html').size/1e6).toFixed(1),'MB');
