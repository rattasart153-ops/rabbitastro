'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const predictions = JSON.parse(fs.readFileSync(path.join(root, 'data/predictions/engine3-predictions.json'), 'utf8'));
const adminPredictions = JSON.parse(fs.readFileSync(path.join(root, 'data/predictions/engine3-admin-predictions.json'), 'utf8'));
const mappings = JSON.parse(fs.readFileSync(path.join(root, 'data/predictions/mappings.json'), 'utf8'));

function byParent(parentId) {
  return predictions.records.concat(adminPredictions.records).filter(record => record.engineId === 'engine3' && record.parentId === parentId);
}

test('Engine 3 migrates all 125 original questions and 10 separate Admin replacements as drafts', () => {
  const questions = byParent('OREGURAM_QUESTIONS');
  const adminQuestions = byParent('OREGURAM_ADMIN_REPLACEMENTS');
  assert.equal(questions.length, 125);
  assert.equal(adminQuestions.length, 10);
  assert.equal(adminPredictions.collection, 'Engine3AdminPredictions');
  assert.equal(predictions.collection, 'Engine3Predictions');
  for (let id = 1; id <= 125; id++) {
    const record = questions.find(item => item.id === 'engine3:question:' + id);
    assert.ok(record, 'missing question ' + id);
    assert.equal(record.status, 'draft');
    assert.equal(record.data.payload.id, id);
    assert.equal(typeof record.data.payload.text, 'string');
    assert.ok(record.data.payload.good && record.data.payload.mid && record.data.payload.warn);
  }
  for (const record of adminQuestions) {
    assert.equal(record.status, 'draft');
    assert.ok(record.data.payload.selfDepth);
  }
});

test('Engine 3 keeps all legacy lookup groups and 45 category/result payloads in separate engine scope', () => {
  const expected = {
    SHORT_CATEGORIES: 6,
    OREGU_EASY: 32,
    OREGU_DEEP: 32,
    OREGU_ARCH_DEEP: 9,
    OREGURAM_SYMBOLS: 9,
    OREGU_BUCKET: 9,
    OREGU_BUCKET_LABEL: 3,
    OREGU_ARCHETYPE: 9,
    OREGU_ADVICE: 9,
    SPECIFIC_PREDICTIONS_DETAILED: 45
  };
  for (const [parentId, count] of Object.entries(expected)) {
    assert.equal(byParent(parentId).length, count, parentId);
    assert.ok(byParent(parentId).every(record => record.status === 'draft'), parentId + ' must remain unpublished');
  }
  const specific = byParent('SPECIFIC_PREDICTIONS_DETAILED');
  assert.equal(new Set(specific.map(record => record.id)).size, 45);
  assert.ok(specific.every(record => record.data.payload.overview && record.data.payload.detail && record.data.payload.advice));
});

test('Admin loads the adapter after Admin mode is enabled and before the result renderer', () => {
  const adminHtml = fs.readFileSync(path.join(root, 'admin/index.html'), 'utf8');
  const adminMode = adminHtml.indexOf('window.RABBITASTRO_ADMIN_MODE = true');
  const adapter = adminHtml.indexOf('/assets/js/prediction-compatibility.js');
  const renderer = adminHtml.indexOf('/assets/js/04-ui-renderers.js');
  assert.ok(adminMode >= 0 && adapter > adminMode && renderer > adapter);
});

test('Engine 3 mappings preserve all 125 question IDs and 45 category/result lookups', () => {
  const records = mappings.records.filter(record => record.engineId === 'engine3');
  const questions = records.filter(record => record.parentId === 'OREGURAM_QUESTIONS');
  const specific = records.filter(record => record.parentId === 'SPECIFIC_PREDICTIONS_DETAILED');
  assert.equal(questions.length, 125);
  assert.equal(specific.length, 45);
  assert.ok(records.every(record => record.status === 'draft'));
  for (let id = 1; id <= 125; id++) {
    const record = questions.find(item => item.id === 'engine3:mapping:question:' + id);
    assert.equal(record.data.questionId, id);
    assert.equal(record.data.predictionId, 'engine3:question:' + id);
  }
  for (const record of specific) assert.ok(predictions.records.some(item => item.id === record.data.predictionId));
});
