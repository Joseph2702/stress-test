// config/spike-profile.js
// Spike profile: steady base load -> sudden jump to peak -> back to base (recovery).

import { required, requiredPositiveInt } from './env.js';
import { loadGenerator } from './load-generator.js';

export const spikeProfile = {
  ...loadGenerator,
  baseRate: requiredPositiveInt('SPIKE_BASE_RATE'), // rps before and after the spike
  peakRate: requiredPositiveInt('SPIKE_PEAK_RATE'), // rps at the top of the spike
  baseDuration: required('SPIKE_BASE_DURATION'), // steady period before the spike
  rampDuration: required('SPIKE_RAMP_DURATION'), // how fast it jumps (short = harsher spike)
  peakDuration: required('SPIKE_PEAK_DURATION'), // how long the peak is held
  recoveryDuration: required('SPIKE_RECOVERY_DURATION'), // observe recovery at base rate
};
