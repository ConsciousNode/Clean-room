// Diagnostic (not a graded check): which nets do the build's DRC and v13's DRC disagree on, and why.
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path');const {injectSesIntoDsn}=require('./ses_inject.js');
const [BUILD,REF,DIR,F]=process.argv.slice(2);
const G=['console','Math','Uint8Array','Uint16Array','Uint32Array','Int8Array','Int16Array','Int32Array','Float32Array','Float64Array','DataView','ArrayBuffer','Map','Set','WeakMap','Object','Array','JSON','Error','TypeError','RangeError','Number','String','Boolean','Symbol','Infinity','NaN','isNaN','isFinite','parseInt','parseFloat','Date'];
const sb=()=>{const s={};for(const g of G)s[g]=globalThis[g];s.globalThis=s;return s;};
const h=fs.readFileSync(BUILD,'utf8');const s1=sb();vm.runInNewContext(h.match(/<script id="faraday-core"[^>]*>([\s\S]*?)<\/script>/)[1],s1);const C=s1.FaradayCore;
const s2=sb();vm.runInNewContext(fs.readFileSync(REF,'utf8').match(/<script id="ms-core">([\s\S]*?)<\/script>/)[1],s2);const M=s2.MSCore;
const dsn=fs.readFileSync(path.join(DIR,F),'utf8');const b=C.pcb.parseDSN(dsn,F);C.pcb.route(b,{seed:1,maxPasses:8,maxTimeMs:120000});
const ses=C.pcb.exportSES(b);const vb=M.parseSpecctraDSN_v9(injectSesIntoDsn(dsn,ses).text,F);const d=M.RealUnitDRC.check(vb);const own=C.pcb.drc(b);
const keys=o=>Object.keys(o||{});console.log('v13 keys',keys(d),'own keys',keys(own));
const summ=x=>JSON.stringify(x,(k,v)=>Array.isArray(v)&&v.length>4?[...v.slice(0,4),'…'+v.length]:v).slice(0,1500);
console.log('v13',summ(d));console.log('own',summ(own));
const ownOpen=new Set(own.openNetNames),v13Open=new Set(d.openNetNames);
const disagree=[...v13Open].filter(n=>!ownOpen.has(n));console.log('v13-open but own-connected:',disagree.length,disagree.slice(0,8));
const op=(d.opens||[]).filter(o=>disagree.includes(o.net));console.log('sample v13 opens on those',JSON.stringify(op.slice(0,6)));
console.log('opens array len',(d.opens||[]).length);
// for one disagree net: show its pads and the wires on it from both views
const n0=disagree[0];const r=C.pcb.getRoutes(b);const w=r.wires.filter(x=>x.net===n0),v=r.vias.filter(x=>x.net===n0);
console.log('net',n0,'wires',w.length,'vias',v.length,JSON.stringify(w.slice(0,3)),JSON.stringify(v.slice(0,3)));
const vp=vb.pads.filter(p=>p.net===n0||p.netName===n0);console.log('v13 pads on net',vp.length,JSON.stringify(vp.slice(0,3).map(p=>({ref:p.ref||p.refdes,x:p.xUm,y:p.yUm,layers:p.layers||p.layer,shape:p.shape}))));
const vw=(vb.routedWires||[]).filter(x=>x.net===n0);console.log('v13 sees wires',vw.length,JSON.stringify(vw.slice(0,2)));
const pc={};for(const p of d.padClearances||[]){const k=p.padRef+'|'+p.padShape+'|'+p.layer;pc[k]=(pc[k]||0)+1;}console.log('v13 padclear top',Object.entries(pc).sort((a,b)=>b[1]-a[1]).slice(0,10));
console.log('pad sample keys',Object.keys(vb.pads[0]));
