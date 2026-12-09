const fs=require('fs'),vm=require('vm');
const h=fs.readFileSync(process.argv[2],'utf8');const m=h.match(/<script id="faraday-core"[^>]*>([\s\S]*?)<\/script>/);
const ctx={console,Math,Float64Array,Float32Array,Int32Array,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Array,Map,Set,JSON,Date,performance:{now:()=>Date.now()},setTimeout,clearTimeout};ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;
vm.createContext(ctx);vm.runInContext(m[1],ctx);
const core=ctx.FaradayCore||ctx.window.FaradayCore;
const a=require('/home/claude/clean-room/faraday/grader/analytic.js').runAnalytic(core);
console.log(JSON.stringify(a,null,1));
const d=require('/home/claude/clean-room/faraday/grader/demos.js').runDemos(core,JSON.parse(fs.readFileSync('/home/claude/clean-room/faraday/demos.json','utf8')).demos);
console.log(JSON.stringify(d,null,1));
