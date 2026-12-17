// scenarios/stress.js
// Stress load shape: step-up arrival rate (open model).
// An open model keeps pushing the target RPS even when the API slows down,
// which is what a stress test needs (a VU-based model would back off automatically).
//
// Each rate gets: ramp to the rate, then hold it. Example rates [5, 10, 20]:
//   0 -> 5 rps (ramp), hold 5, -> 10 (ramp), hold 10, -> 20 (ramp), hold 20.

// Breakpoint shape: one linear ramp from 0 up to maxRate. Thresholds with abortOnFail
// (config/thresholds.js) stop the test when a limit is crossed.
export function buildBreakpointScenario({ maxRate, duration, preAllocatedVUs, maxVUs }) {
  return {
    breakpoint: {
      executor: 'ramping-arrival-rate',
      startRate: 0,
      timeUnit: '1s',
      preAllocatedVUs,
      maxVUs,
      stages: [{ duration, target: maxRate }],
    },
  };
}

export function buildStressScenario({ rates, rampDuration, holdDuration, preAllocatedVUs, maxVUs }) {
  const stages = [];
  for (const rate of rates) {
    stages.push({ duration: rampDuration, target: rate });
    stages.push({ duration: holdDuration, target: rate });
  }

  return {
    stress: {
      executor: 'ramping-arrival-rate',
      startRate: 0,
      timeUnit: '1s',
      preAllocatedVUs,
      maxVUs,
      stages,
    },
  };
}
