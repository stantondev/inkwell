// node rig.mjs scene[,scene] [samples] [variant]  -> out/<scene>-<variant>.png
import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';
const R=path.dirname(new URL(import.meta.url).pathname);const [names,samples='60',vars='day',scale='1']=process.argv.slice(2);
const T={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)})}).listen(0);
const port=srv.address().port,dp=9400+Math.floor(Math.random()*400),prof=`${R}/prof${dp}`;
const c=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist',`--remote-debugging-port=${dp}`,'--user-data-dir='+prof,'about:blank'],{stdio:'ignore'});
await new Promise(r=>setTimeout(r,2500));
const t=(await(await fetch(`http://127.0.0.1:${dp}/json`)).json()).find(x=>x.type==='page');const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let n=0;const w={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.method==='Runtime.exceptionThrown')console.log('ERR',d.params.exceptionDetails.exception?.description?.slice(0,600));if(d.method==='Runtime.consoleAPICalled'&&/error|warn|log/.test(d.params.type))console.log(d.params.type,d.params.args.map(a=>a.value||a.description).join(' ').slice(0,400));w[d.id]?.(d)};
const s=(m,p={})=>new Promise(r=>{w[++n]=r;ws.send(JSON.stringify({id:n,method:m,params:p}))});
await s('Runtime.enable');fs.mkdirSync(R+'/out',{recursive:true});
for(const v of vars.split(','))for(const name of names.split(',')){const t0=Date.now();if(process.env.SKIP&&fs.existsSync(`${R}/fin/${name}-${v}.png`))continue;await s('Page.navigate',{url:`http://127.0.0.1:${port}/stage.html?s=${name}&n=${samples}&v=${v}&k=${scale}&x=${process.env.X||'0,0'}&sg=${process.env.SG||4}`});
let done;for(let i=0;i<900;i++){await new Promise(r=>setTimeout(r,500));const r=(await s('Runtime.evaluate',{expression:'window.__done||""',returnByValue:true})).result?.result?.value;if(r){done=r;break}}
if(!done||!done.startsWith('data:')){console.log(name,'FAILED',(done||'').slice(0,300));continue}
fs.writeFileSync(`${R}/${process.env.OUT||'out'}/${name}-${v}.png`,Buffer.from(done.split(',')[1],'base64'));console.log(name,v,((Date.now()-t0)/1000).toFixed(1)+'s')}
ws.close();c.kill();srv.close();setTimeout(()=>{fs.rmSync(prof,{recursive:true,force:true});process.exit(0)},600);
