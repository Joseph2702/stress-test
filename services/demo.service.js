// services/demo.service.js
// Satu fungsi = satu API call + validasi functional-nya (checks).
// Ini API dummy (QuickPizza). Nanti diganti service API project sesungguhnya.

import { check } from 'k6';
import { get, post } from '../lib/http-client.js';
import { config } from '../config/env.js';

function isJson(res) {
  try {
    res.json();
    return true;
  } catch (e) {
    return false;
  }
}

export function openHomepage() {
  const res = get('/', 'GET_home');
  check(res, {
    'home: status 200': (r) => r.status === 200,
  });
  return res;
}

export function generatePizza() {
  const payload = {
    maxCaloriesPerSlice: 500,
    mustBeVegetarian: false,
    excludedIngredients: [],
    excludedTools: [],
    maxNumberOfToppings: 5,
    minNumberOfToppings: 2,
  };

  const res = post('/api/pizza', payload, 'POST_api_pizza');

  // Aktifkan dengan DEBUG=1 untuk MELIHAT response asli sebelum menulis check bisnis
  if (config.debug) {
    console.log(`[POST_api_pizza] status=${res.status} body=${res.body}`);
  }

  check(res, {
    'pizza: status 200': (r) => r.status === 200,
    'pizza: body is JSON': (r) => isJson(r),
  });
  return res;
}