// Lance les deux Workers en local avec une base de test en mémoire.
// node tests/serveur-local.mjs  →  site public : http://localhost:8701  ·  admin : http://localhost:8702
// http://localhost:8701/__fastforward = saute les 3 minutes d attente (test uniquement).
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
function stmt(sql){ let args=[]; const o={ bind(...a){args=a;return o;},
  async first(){ return db.prepare(sql).get(...args)??null; }, async all(){ return {results: db.prepare(sql).all(...args)}; },
  async run(){ db.prepare(sql).run(...args); return {}; }, _run(){ db.prepare(sql).run(...args);} }; return o; }
const env={DB:{ prepare:stmt, async batch(l){ for(const s of l) s._run(); return []; } }};
globalThis.fetch = async ()=>{ throw new Error('offline'); };
const pub=(await import('../../client/worker.js')).default;
const adm=(await import('../worker.js')).default;
for (const [w,port] of [[pub,8701],[adm,8702]]) {
  http.createServer(async (req,res)=>{
    const chunks=[];for await(const c of req)chunks.push(c);
    const body=chunks.length?Buffer.concat(chunks):undefined;
    if(req.url.startsWith('/__fastforward')){db.prepare('UPDATE cards SET ready_at=0').run();res.end('ok');return;}
    const r=await w.fetch(new Request('http://localhost:'+port+req.url,{method:req.method,headers:req.headers,body:req.method==='GET'||req.method==='HEAD'?undefined:body}),env);
    const h={};r.headers.forEach((v,k)=>{h[k]=v});res.writeHead(r.status,h);res.end(Buffer.from(await r.arrayBuffer()));
  }).listen(port);
}
console.log('up');
