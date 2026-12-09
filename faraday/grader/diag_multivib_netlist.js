const fs=require('fs'),vm=require('vm');
const h=fs.readFileSync(process.argv[2],'utf8');const m=h.match(/<script id="faraday-core"[^>]*>([\s\S]*?)<\/script>/);
const ctx={console,Math,Float64Array,Float32Array,Int32Array,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Array,Map,Set,JSON,Date,performance:{now:()=>Date.now()},setTimeout,clearTimeout};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(m[1],ctx);
const C=ctx.FaradayCore;const d=JSON.parse(fs.readFileSync('demos.json','utf8')).demos.multivib;
console.log(JSON.stringify(d.components),d.tStop,d.nSteps);
const s=C.spice.create();s.load(d.components);const tr=s.tran(d.tStop,d.nSteps);
for(const p of d.probes){console.log(p,Array.from(tr.v[p]).slice(0,70).map(x=>x.toFixed(3)).join(" "));const a=Array.from(tr.v[p]);const n=a.length;const mean=a.reduce((x,y)=>x+y)/n;
 let line='';for(let i=0;i<n;i+=Math.floor(n/100))line+=(a[i]>mean?'^':'_');console.log(p,line);
 // crossings in first/second half
 let c1=0,c2=0;for(let i=1;i<n;i++)if((a[i-1]-mean)*(a[i]-mean)<0){if(i<n/2)c1++;else c2++;}console.log(p,'cross 1st/2nd half',c1,c2,'n',n);}
