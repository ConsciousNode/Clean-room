'use strict';
const { readHtml, loadSimCoreFromHtml, appendResult } = require('./lib');

function run() {
  const html = readHtml();
  const { core } = loadSimCoreFromHtml(html);

  const raceCarpet = core.runWinstonRace(42, { payloadName: 'CARPET/main', encoding: 'ternary', rainLevel: 'dry' });
  const raceAtlas = core.runWinstonRace(42, { payloadName: 'ATLAS/farm_log', encoding: 'ternary', rainLevel: 'dry' });

  const carpetValid = raceCarpet.packetStreamSuccess && raceCarpet.microSdIntact &&
    raceCarpet.microSdBreakdown.cardLoadUnloadS === core.CALIBRATED_PARAMS.cardLoadUnloadSeconds &&
    (raceCarpet.winner === 'MICROSD_PIGEON' || raceCarpet.winner === 'PACKET_STREAM');
  const atlasValid = raceAtlas.packetStreamSuccess && raceAtlas.microSdIntact &&
    (raceAtlas.winner === 'MICROSD_PIGEON' || raceAtlas.winner === 'PACKET_STREAM');

  const baselinePass = carpetValid && atlasValid;

  // Mutant check: if cardLoadUnloadSeconds is tampered upward to 999999s, packet stream wins instead of microSD pigeon
  const mutRace = core.runWinstonRace(42, {
    payloadName: 'CARPET/main', encoding: 'ternary', rainLevel: 'dry',
    params: { ...core.CALIBRATED_PARAMS, cardLoadUnloadSeconds: 999999 }
  });
  const mutantKilled = baselinePass && raceCarpet.winner === 'MICROSD_PIGEON' && mutRace.winner === 'PACKET_STREAM';

  const res = appendResult({
    testId: '06-winston-race',
    name: 'Winston Mode race for CARPET/main and ATLAS/farm_log',
    musts: ['M36', 'M37', 'M38', 'C12'],
    passed: baselinePass && mutantKilled,
    baselinePass,
    mutantName: 'M_race_card_unload_delay_perturbed',
    mutantKilled,
    metrics: { raceCarpet, raceAtlas, perturbedWinner: mutRace.winner }
  });
  console.log('[06]', res.passed ? 'PASS' : 'FAIL', 'CARPET winner:', raceCarpet.winner, 'ATLAS winner:', raceAtlas.winner);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
