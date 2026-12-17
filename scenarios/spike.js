// scenarios/spike.js
// Spike load shape: steady base -> sudden jump to peak -> hold -> sudden drop -> recovery.
// The recovery stage matters as much as the peak: does latency/error rate return to normal?

export function buildSpikeScenario({
  baseRate,
  peakRate,
  baseDuration,
  rampDuration,
  peakDuration,
  recoveryDuration,
  preAllocatedVUs,
  maxVUs,
}) {
  return {
    spike: {
      executor: 'ramping-arrival-rate',
      startRate: baseRate,
      timeUnit: '1s',
      preAllocatedVUs,
      maxVUs,
      stages: [
        { duration: baseDuration, target: baseRate }, // 1. steady base
        { duration: rampDuration, target: peakRate }, // 2. sudden jump
        { duration: peakDuration, target: peakRate }, // 3. hold the peak
        { duration: rampDuration, target: baseRate }, // 4. sudden drop
        { duration: recoveryDuration, target: baseRate }, // 5. recovery
      ],
    },
  };
}
