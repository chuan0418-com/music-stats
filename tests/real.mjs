// 用真實匯出檔驗證：node tests/real.mjs <zip...>
import fs from 'node:fs';import path from 'node:path';
globalThis.self=globalThis;for (const f of ['t2s','core','engine']) (0,eval)(fs.readFileSync(new URL(`../public/${f}.js`,import.meta.url),'utf8'));
let last;const h=Engine.create((m)=>{if(m.type==='result')last=m;else if(m.type==='error')console.log(m)});
const files=await Promise.all(process.argv.slice(2).map(async p=>new File([await fs.openAsBlob(p)],path.basename(p))));
const t=Date.now();await h({type:'add',files});console.log('ms',Date.now()-t,last.report);
const d=last.data;console.log('songs',d.songs.length,JSON.stringify(d.sources));
for(const y in d.years){const v=d.years[y];console.log(y,v.n,Math.round(v.ms/3.6e6),'fresh',v.fresh,v.top.n,d.songs[v.loop.id].title,v.loop.n)}
const show=s=>[s.title,s.artist,new Date(s.first).toLocaleString('sv'),s.on,s.n.join('/')].join(' | ');
console.log(d.songs.slice().sort((a,b)=>b.n.reduce((x,y)=>x+y)-a.n.reduce((x,y)=>x+y)).slice(0,8).map(show).join('\n'));
for(const q of ['endofalife','400am','freeparadise','牵起手'])console.log('--',q,'\n'+d.songs.filter(s=>s.q.includes(q)).slice(0,6).map(show).join('\n'));
