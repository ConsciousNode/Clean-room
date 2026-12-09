// Measure Winston's own numbers for PREREG-WILSON §5. Usage:
//   node tools/winston_baseline.js <path-to-Winston>/delivery-2/tests/lib.js
// Seeds are fixed here and are the same seeds Wilson will be run on.
'use strict';
const lib = require(require('path').resolve(process.argv[2]));
const W = lib.loadSimCoreFromHtml(lib.readHtml());
const SEEDS = Array.from({ length: 50 }, (_, i) => 5001 + i);
const t0 = Date.now();
const tcp = (seed, o) => W.runTcpTransfer(Object.assign({ seed, encoding: 'ternary', rainLevel: 'dry', recordDraws: false }, o));
let avianOk = 0, bulkOk = 0, stockFail = 0, dist = null;
for (const s of SEEDS) {
  const a = tcp(s, { tcpMode: 'avian', payloadName: 'CARPET/main' });
  if (a.success && a.hashMatch) avianOk++;
  dist = a.distanceM;
  const st = tcp(s, { tcpMode: 'stock', payloadName: 'CARPET/main' });
  if (!(st.success && st.hashMatch)) stockFail++;
  const b = tcp(s, { tcpMode: 'avian', payloadName: 'ATLAS/farm_log' });
  if (b.success && b.hashMatch) bulkOk++;
}
const times = [];
for (let s = 7001; s <= 7200; s++) {
  const f = W.runSingle3DFlight(s, dist, 0, null);
  if (f.arrived) times.push(f.flightTimeS);
}
times.sort((x, y) => x - y);
const med = times[Math.floor(times.length / 2)];
console.log(JSON.stringify({
  target: 'Winston delivery-2', seedsTcp: '5001-5050', seedsFlight: '7001-7200 (dry, farm distance)',
  farmDistanceM: +dist.toFixed(1), avianCarpetDelivered: `${avianOk}/50`, bulkDelivered: `${bulkOk}/50`,
  stockFailed: `${stockFail}/50`, flightsArrived: `${times.length}/200`, medianFlightTimeS: +med.toFixed(2),
  wallSeconds: Math.round((Date.now() - t0) / 1000)
}, null, 1));
