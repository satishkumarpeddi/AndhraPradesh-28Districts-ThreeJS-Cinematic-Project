// Local render: output/explainer.html -> output/andhra_pradesh.mp4 using your GPU + ffmpeg.
// Usage: node scripts/render.js --quality 2160 --audio assets/audio/voice.mp3 [--start 0 --end <video length, default: all>]
import {chromium} from 'playwright';
import {spawn} from 'child_process';
import path from 'path';
import {pathToFileURL} from 'url';
const a={quality:'1080',audio:null,out:'output/andhra_pradesh.mp4',start:0,end:null};
for(let i=2;i<process.argv.length;i+=2)a[process.argv[i].slice(2)]=process.argv[i+1];
const FPS=30;
const b=await chromium.launch({args:['--ignore-gpu-blocklist','--enable-gpu-rasterization','--use-angle=default']});
const pg=await b.newPage({viewport:{width:1280,height:900}});
await pg.goto(pathToFileURL(path.resolve('output/explainer.html')).href+'?q='+a.quality);
await pg.waitForFunction('window.__ready===true',null,{timeout:180000});
const LEN=await pg.evaluate('window.__len'),INTRO=await pg.evaluate('window.__intro');
if(a.end===null)a.end=LEN;
const args=['-y','-framerate',String(FPS),'-f','image2pipe','-vcodec','mjpeg','-i','-'];
if(a.audio)args.push('-i',a.audio);
args.push('-c:v','libx264','-crf','12','-preset','slow','-pix_fmt','yuv420p');
// the voice-over starts after the silent India opening (INTRO s); trim/offset it when rendering a sub-range
if(a.audio)args.push('-af',`adelay=${Math.round(INTRO*1000)}:all=1,atrim=start=${+a.start},asetpts=PTS-STARTPTS`,'-c:a','aac','-b:a','192k','-shortest');
args.push(a.out);
const ff=spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']});
ff.on('error',e=>{console.error('Could not start ffmpeg (is it installed and on PATH?):',e.message);process.exit(1);});
ff.stdin.on('error',()=>{});
const n0=Math.floor(+a.start*FPS),n1=Math.floor(+a.end*FPS),t0=Date.now();
for(let i=n0;i<n1;i++){
  const d=await pg.evaluate(t=>{window.__render(t);return document.querySelector('#stage canvas').toDataURL('image/jpeg',0.97);},i/FPS);
  if(!ff.stdin.write(Buffer.from(d.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r));
  const k=i-n0+1;if(k%30===0){const el=(Date.now()-t0)/1000;console.log(`frame ${k}/${n1-n0}  ${(el/k).toFixed(2)}s/frame  ETA ${((n1-n0-k)*el/k/60).toFixed(1)} min`);}
}
await b.close();ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('done ->',a.out);
