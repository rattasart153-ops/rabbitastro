'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../api/_prediction-store');
const core = require('../assets/js/custom-discipline-core');

const featureRecord = {
  id: 'feature-love-insight',
  engineId: 'engine2',
  parentId: 'CUSTOM_FEATURE',
  name: 'love-insight',
  title: 'อ่านพลังความรัก',
  description: 'ฟีเจอร์เพิ่มเติมของ Engine 2',
  status: 'draft',
  data: {
    kind: 'custom-discipline',
    icon: '💗',
    inputs: [{ key: 'birth_day', label: 'วันเกิด', type: 'number', required: true }],
    formula: 'birth_day * 2',
    rules: [{ operator: 'between', value: 1, max: 62, priority: 1, title: 'พลังความรัก', content: 'คำทำนายตัวอย่าง' }]
  }
};

test('custom Feature records validate against an existing Engine', () => {
  assert.doesNotThrow(() => store.validateRecord('Features', featureRecord));
});

test('custom Feature records reject unknown target Engines', () => {
  assert.throws(
    () => store.validateRecord('Features', { ...featureRecord, engineId: 'engine9' }),
    /INVALID_ENGINE/
  );
});

test('custom Feature calculation returns its own prediction rule', () => {
  const score = core.evaluate(featureRecord.data.formula, { birth_day: 12 });
  const result = core.interpret(score, featureRecord.data.rules);
  assert.equal(score, 24);
  assert.equal(result.title, 'พลังความรัก');
  assert.equal(result.content, 'คำทำนายตัวอย่าง');
});
