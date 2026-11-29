'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const mainStore = JSON.parse(fs.readFileSync(path.join(root, 'data/predictions/engine3-predictions.json'), 'utf8'));
const adminStore = JSON.parse(fs.readFileSync(path.join(root, 'data/predictions/engine3-admin-predictions.json'), 'utf8'));
const adapterModule = require('../assets/js/prediction-compatibility.js');
const runtime = { Predictions: mainStore.records.concat(adminStore.records) };
const adapter = adapterModule.create(runtime, true);
global.window = { RABBITASTRO_PREDICTION_ADAPTER: adapter, RABBITASTRO_ADMIN_MODE: true };
const Engine = require('../assets/js/02-horakratai-engine.js');

function input(questionId, adminMode) {
  return Engine.calcOreguram({
    questionId,
    adminMode,
    bDay: 15,
    bMonth: 5,
    bYear: 1990,
    bHour: 10,
    bMin: 30,
    fName: 'ตัวอย่าง',
    fLast: 'ทดสอบ',
    nowDate: new Date('2026-11-29T14:30:00+07:00')
  });
}

test('Engine 3 calculation resolves all 125 central Draft questions in Admin mode', () => {
  for (let id = 1; id <= 125; id++) {
    const result = input(id, true);
    const source = runtime.Predictions.find(record => record.id === 'engine3:question:' + id);
    assert.ok(source, 'missing central question ' + id);
    assert.equal(result.questionId, id);
    assert.ok(result.questionText, 'missing question text ' + id);
    assert.ok(['good', 'mid', 'warn'].includes(result.bucket), 'invalid result bucket for question ' + id);
    assert.ok(result.directAnswer, 'missing direct answer for question ' + id);
    assert.ok(Number.isInteger(result.R4) && result.R4 >= 1 && result.R4 <= 9);
    assert.ok(result.bucketInfo && result.symbol && result.archetype && result.advice, 'incomplete central result data for question ' + id);
    if (['work', 'money', 'health', 'love', 'interest'].includes(result.category)) {
      assert.ok(result.catPrediction && result.catPrediction.overview, 'missing category/result prediction for question ' + id);
    }
    assert.ok(result.deep, 'missing Admin deep interpretation for question ' + id);
    assert.ok(result.archDeep && result.archDeep.deepen, 'missing Admin arcana-depth interpretation for question ' + id);
  }
});

test('Engine 3 central Draft integration does not change the original numeric formula', () => {
  const questionIds = [1, 8, 32, 37, 82, 100, 125];
  const centralAdapter = global.window.RABBITASTRO_PREDICTION_ADAPTER;
  try {
    global.window.RABBITASTRO_PREDICTION_ADAPTER = null;
    const legacyResults = questionIds.map(id => input(id, false));
    global.window.RABBITASTRO_PREDICTION_ADAPTER = centralAdapter;
    const centralResults = questionIds.map(id => input(id, true));
    for (let i = 0; i < questionIds.length; i++) {
      for (const key of ['R1', 'R1_sum', 'R2', 'R2_sum', 'R3', 'R3_sum', 'R4', 'sum', 'finalSum', 'questionMultiplier', 'multipliedSum']) {
        assert.equal(centralResults[i][key], legacyResults[i][key], key + ' changed for question ' + questionIds[i]);
      }
    }
  } finally {
    global.window.RABBITASTRO_PREDICTION_ADAPTER = centralAdapter;
  }
});

test('Engine 3 Admin-specific question replacements resolve only for their ten configured IDs', () => {
  const replacements = adminStore.records.filter(record => record.parentId === 'OREGURAM_ADMIN_REPLACEMENTS');
  assert.equal(replacements.length, 10);
  for (const record of replacements) {
    const id = record.data.payload.id;
    const adminResult = input(id, true);
    const mainQuestion = runtime.Predictions.find(item => item.id === 'engine3:question:' + id);
    assert.ok(mainQuestion, 'Main question missing for Admin replacement ' + id);
    assert.ok(adminResult.deep && adminResult.deep.focus, 'Admin deep payload missing for question ' + id);
    assert.equal(adminResult.deep.focus, record.data.payload.selfDepth.focus, 'Admin replacement was not selected for question ' + id);
  }
});
