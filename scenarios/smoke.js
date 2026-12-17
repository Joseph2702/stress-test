// scenarios/smoke.js
// Bentuk beban (load profile) dipisah dari logic test.
// Smoke: beban minimal, hanya memastikan script dan akses benar.

export const smokeScenario = {
  smoke: {
    executor: 'shared-iterations',
    vus: 1,
    iterations: 3,
    maxDuration: '1m',
  },
};