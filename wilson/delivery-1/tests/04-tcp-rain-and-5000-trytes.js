'use strict';
const { readHtml, loadSimCoreFromHtml, appendResult } = require('./lib');

function run() {
  const html = readHtml();
  const { core } = loadSimCoreFromHtml(html);

  // 1. Stock vs Avian TCP (M26-M29)
  const stockRes = core.runTcpTransfer({ seed: 42, encoding: 'ternary', tcpMode: 'stock', rainLevel: 'dry', payloadName: 'CARPET/main' });
  const avianRes = core.runTcpTransfer({ seed: 42, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main' });

  // 2. Rain matrix (M25): dry, drizzle, storm x binary, ternary
  const rainMatrix = [];
  for (const rainLevel of ['dry', 'drizzle', 'storm']) {
    for (const encoding of ['binary', 'ternary']) {
      const r = core.runTcpTransfer({ seed: 42, encoding, tcpMode: 'avian', rainLevel, payloadName: 'CARPET/main' });
      rainMatrix.push({
        rainLevel, encoding, sigma: r.sigma, success: r.success, tcpState: r.tcpState,
        completionTimeS: r.completionTimeS, pigeonsDispatched: r.pigeonsDispatched,
        retransmits: r.retransmits, smudgeDrops: r.smudgeDrops, pigeonsLost: r.pigeonsLost, hashMatch: r.hashMatch
      });
    }
  }

  // 3. 5,000-tryte ATLAS/farm_log transfer with hash match (M1, M4)
  const bigRes = core.runTcpTransfer({ seed: 42, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'ATLAS/farm_log' });

  // 4. M10 check: no packet arrives faster than flight + handling
  const m10Ok = avianRes.packetLog.every(p => p.t >= p.flightT + p.handling - 1e-6);

  const baselinePass = !stockRes.success && stockRes.tcpState === 'FAILED' &&
    avianRes.success && avianRes.hashMatch &&
    bigRes.success && bigRes.hashMatch && bigRes.tryteCount === 5000 && m10Ok;

  // Mutant 1: hawk eats exactly the retransmitted segments
  const mut1Html = html.replace(
    'if (uLoss < lossProb) {',
    'if (isRetx) { lostOutcome = \'HAWK_PREDATION\'; } else if (uLoss < lossProb) {'
  );
  const mut1Core = loadSimCoreFromHtml(mut1Html).core;
  const mut1Res = mut1Core.runTcpTransfer({ seed: 42, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main' });
  // Must either complete with valid hash OR fail honestly with stallReason (never success without hash)
  const mut1Honest = (mut1Res.success && mut1Res.hashMatch) || (!mut1Res.success && !!mut1Res.stallReason);
  const mutant1Killed = baselinePass && !mut1Res.success && mut1Honest;

  // Mutant 4: pigeon flies to wrong loft -> rejected by link layer (M7)
  const mut4Html = html.replace('const landedLoft = to;', 'const landedLoft = from;');
  const mut4Core = loadSimCoreFromHtml(mut4Html).core;
  const mut4Res = mut4Core.runTcpTransfer({ seed: 42, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main' });
  const mutant4Killed = baselinePass && mut4Res.homingRejects > 0 && !mut4Res.success;

  // Mutant 6: retransmission timers disabled -> stalls at first lost bird (M30)
  const mut6Html = html.replace(
    'pushEvent({ t: now + curRto, type: \'RTO_CHECK\', seq: seg.seq, sentT: now });',
    '/* RTO disabled */'
  );
  const mut6Core = loadSimCoreFromHtml(mut6Html).core;
  const mut6Res = mut6Core.runTcpTransfer({ seed: 42, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main' });
  const mutant6Killed = baselinePass && !mut6Res.success && mut6Res.tcpState === 'STALLED' && !!mut6Res.stallReason;

  const passed = baselinePass && mutant1Killed && mutant4Killed && mutant6Killed;
  const res = appendResult({
    testId: '04-tcp-rain-and-5000-trytes',
    name: 'Stock vs Avian TCP, 2x3 rain matrix, 5000-tryte hash match, and Mutants 1, 4, 6',
    musts: ['M1', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M25', 'M26', 'M27', 'M28', 'M29', 'M30', 'C11'],
    passed,
    baselinePass,
    mutantName: 'M1_hawk_eats_retransmits, M4_wrong_loft, M6_rto_disabled',
    mutantKilled: mutant1Killed && mutant4Killed && mutant6Killed,
    metrics: {
      stock: { tcpState: stockRes.tcpState, success: stockRes.success, stallReason: stockRes.stallReason, pigeonsDispatched: stockRes.pigeonsDispatched, retransmits: stockRes.retransmits, completionTimeS: stockRes.completionTimeS },
      avian: { tcpState: avianRes.tcpState, success: avianRes.success, hashMatch: avianRes.hashMatch, pigeonsDispatched: avianRes.pigeonsDispatched, retransmits: avianRes.retransmits, completionTimeS: avianRes.completionTimeS, distanceM: avianRes.distanceM },
      atlas5000: { tcpState: bigRes.tcpState, success: bigRes.success, hashMatch: bigRes.hashMatch, tryteCount: bigRes.tryteCount, pigeonsDispatched: bigRes.pigeonsDispatched, retransmits: bigRes.retransmits, completionTimeS: bigRes.completionTimeS, sentTryteHash: bigRes.sentTryteHash },
      rainMatrix,
      m10Ok,
      mutant1Killed,
      mutant4HomingRejects: mut4Res.homingRejects,
      mutant4Killed,
      mutant6State: mut6Res.tcpState,
      mutant6Reason: mut6Res.stallReason,
      mutant6Killed
    }
  });
  console.log('[04]', res.passed ? 'PASS' : 'FAIL', 'stock:', stockRes.tcpState, 'avian:', avianRes.tcpState, 'atlas5000:', bigRes.hashMatch, 'M1:', mutant1Killed, 'M4:', mutant4Killed, 'M6:', mutant6Killed);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
