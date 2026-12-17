// tests/demo-smoke.test.js
// Entry point: menggabungkan scenario + thresholds + flow dari services.

import { sleep } from 'k6';
import { smokeScenario } from '../scenarios/smoke.js';
import { smokeThresholds } from '../config/thresholds.js';
import { openHomepage, generatePizza } from '../services/demo.service.js';

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  openHomepage();
  generatePizza();
  sleep(1); // think time
}