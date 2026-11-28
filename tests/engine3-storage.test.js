'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../api/_prediction-store.js');

test('Engine 3 content uses separate public and Admin-only JSON collections', () => {
  assert.equal(store.COLLECTIONS.Engine3Predictions, 'engine3-predictions.json');
  assert.equal(store.COLLECTIONS.Engine3AdminPredictions, 'engine3-admin-predictions.json');
});
