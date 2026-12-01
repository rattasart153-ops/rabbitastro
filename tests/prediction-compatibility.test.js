'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const adapterModule = require('../assets/js/prediction-compatibility.js');

function makePublishedFixture() {
  const Predictions = [];
  ['work', 'money', 'health', 'love', 'interest'].forEach((category) => {
    for (let n = 1; n <= 9; n++) {
      Predictions.push({
        id: `engine1:prediction:specific:${category}:${n}`,
        engineId: 'engine1', parentId: 'SPECIFIC_PREDICTIONS_DETAILED', status: 'published',
        data: { payload: { overview: `${category}-${n}`, detail: 'detail', advice: 'advice' } }
      });
    }
  });
  for (let n = 1; n <= 22; n++) {
    Predictions.push({
      id: `engine1:prediction:matrix-arcana:${n}`,
      engineId: 'engine1', parentId: 'MATRIX_ARCANA', status: 'published',
      data: { payload: { arcana: n, arcanaName: `Arcana ${n}`, hiddenBelief: 'belief', hiddenNeed: 'need', subconsciousPattern: 'pattern', reflectionPrompt: 'question', integrationGuidance: 'guidance' } }
    });
  }
  for (let n = 1; n <= 125; n++) {
    Predictions.push({ id: `engine3:question:${n}`, engineId: 'engine3', parentId: 'OREGURAM_QUESTIONS', status: 'published', data: { payload: { id: n, text: `Question ${n}`, topic: 'topic', cat: 'work', good: 'good', mid: 'mid', warn: 'warn' } } });
  }
  Predictions.push({ id: 'engine3:admin-question:8', engineId: 'engine3', parentId: 'OREGURAM_ADMIN_REPLACEMENTS', status: 'published', data: { payload: { id: 8, text: 'Admin question 8', topic: 'admin', cat: 'interest', good: 'good', mid: 'mid', warn: 'warn' } } });
  for (const category of ['work', 'money', 'health', 'love', 'interest', 'other']) Predictions.push({ id: `engine3:category:${category}`, engineId: 'engine3', parentId: 'SHORT_CATEGORIES', status: 'published', data: { payload: { name: category, plus: 1, subs: {} } } });
  for (let n = 1; n <= 32; n++) Predictions.push({ id: `engine3:easy:${n}`, engineId: 'engine3', parentId: 'OREGU_EASY', status: 'published', data: { payload: { easy: `easy-${n}`, next3: [] } } });
  for (let n = 1; n <= 32; n++) Predictions.push({ id: `engine3:deep:${n}`, engineId: 'engine3', parentId: 'OREGU_DEEP', status: 'published', data: { payload: { focus: `focus-${n}`, timing: 'timing', action: 'action', caution: 'caution' } } });
  for (let n = 1; n <= 9; n++) Predictions.push({ id: `engine3:arch-deep:${n}`, engineId: 'engine3', parentId: 'OREGU_ARCH_DEEP', status: 'published', data: { payload: { deepen: `deepen-${n}`, timeline: 'timeline', boost: 'boost', avoid: 'avoid' } } });
  for (let n = 1; n <= 9; n++) {
    Predictions.push({ id: `engine3:bucket:${n}`, engineId: 'engine3', parentId: 'OREGU_BUCKET', status: 'published', data: { payload: { bucket: n === 1 ? 'good' : 'mid' } } });
    Predictions.push({ id: `engine3:symbol:${n}`, engineId: 'engine3', parentId: 'OREGURAM_SYMBOLS', status: 'published', data: { payload: { symbol: `symbol-${n}` } } });
    Predictions.push({ id: `engine3:archetype:${n}`, engineId: 'engine3', parentId: 'OREGU_ARCHETYPE', status: 'published', data: { payload: { title: `type-${n}`, detail: 'detail' } } });
    Predictions.push({ id: `engine3:advice:${n}`, engineId: 'engine3', parentId: 'OREGU_ADVICE', status: 'published', data: { payload: { advice: `advice-${n}` } } });
  }
  Predictions.push({ id: 'engine3:bucket-label:good', engineId: 'engine3', parentId: 'OREGU_BUCKET_LABEL', status: 'published', data: { payload: { label: 'good', cls: 'good' } } });
  Predictions.push({ id: 'engine3:bucket-label:mid', engineId: 'engine3', parentId: 'OREGU_BUCKET_LABEL', status: 'published', data: { payload: { label: 'mid', cls: 'mid' } } });
  Predictions.push({ id: 'engine3:bucket-label:warn', engineId: 'engine3', parentId: 'OREGU_BUCKET_LABEL', status: 'published', data: { payload: { label: 'warn', cls: 'warn' } } });
  for (const category of ['work', 'money', 'health', 'love', 'interest']) for (let n = 1; n <= 9; n++) Predictions.push({ id: `engine3:prediction:specific:${category}:${n}`, engineId: 'engine3', parentId: 'SPECIFIC_PREDICTIONS_DETAILED', status: 'published', data: { payload: { overview: `${category}-${n}`, detail: 'detail', advice: 'advice' } } });
  for (let n = 1; n <= 9; n++) {
    Predictions.push({
      id: `engine2:deity:${n}`, engineId: 'engine2', parentId: 'GOD_DATA', status: 'published',
      data: { payload: { rabbitNumber: n, godInfo: { name: `Deity ${n}` }, godRitual: { why: `Ritual ${n}` } } }
    });
  }
  return { Predictions };
}

test('resolves all 22 Matrix Destiny Arcana payloads', () => {
  const adapter = adapterModule.create(makePublishedFixture());
  for (let n = 1; n <= 22; n++) {
    const result = adapter.getMatrixArcana(n);
    assert.equal(result.arcana, n);
    assert.ok(result.hiddenBelief && result.hiddenNeed && result.subconsciousPattern);
    assert.ok(result.reflectionPrompt && result.integrationGuidance);
  }
  assert.equal(adapter.getMatrixArcana(0), null);
  assert.equal(adapter.getMatrixArcana(23), null);
});

test('resolves all 45 Engine 1 specific prediction payloads', () => {
  const adapter = adapterModule.create(makePublishedFixture());
  ['work', 'money', 'health', 'love', 'interest'].forEach((category) => {
    for (let n = 1; n <= 9; n++) {
      const result = adapter.getSpecificPrediction(category, n);
      assert.equal(result.overview, `${category}-${n}`);
      assert.equal(result.detail, 'detail');
      assert.equal(result.advice, 'advice');
    }
  });
  assert.equal(adapter.getSpecificPrediction('engine3', 7), null);
  assert.equal(adapter.getSpecificPrediction('love', 10), null);
});

test('resolves all 9 Engine 2 deity and ritual payloads without changing their contents', () => {
  const adapter = adapterModule.create(makePublishedFixture());
  for (let n = 1; n <= 9; n++) {
    const result = adapter.getDeity(n);
    assert.equal(result.godInfo.name, `Deity ${n}`);
    assert.equal(result.godRitual.why, `Ritual ${n}`);
  }
  assert.equal(adapter.getDeity(0), null);
  assert.equal(adapter.getDeity(10), null);
});

test('unpublished or incomplete Engine 2 records use the legacy fallback', () => {
  const adapter = adapterModule.create({ Predictions: [
    { id: 'engine2:deity:1', engineId: 'engine2', parentId: 'GOD_DATA', status: 'draft', data: { payload: { rabbitNumber: 1, godInfo: {}, godRitual: {} } } },
    { id: 'engine2:deity:2', engineId: 'engine2', parentId: 'GOD_DATA', status: 'published', data: { payload: { rabbitNumber: 2, godInfo: {} } } }
  ] });
  assert.equal(adapter.getDeity(1), null);
  assert.equal(adapter.getDeity(2), null);
});

test('resolves Engine 3 Oraculum questions, result data, category details and simple guidance', () => {
  const adapter = adapterModule.create(makePublishedFixture());
  for (let n = 1; n <= 125; n++) assert.equal(adapter.getOreguramQuestion(n, false).id, n);
  assert.equal(adapter.getOreguramQuestion(8, true).text, 'Admin question 8');
  assert.equal(adapter.getOreguramQuestion(0, false), null);
  assert.equal(adapter.getOreguramEasy(32).easy, 'easy-32');
  assert.equal(adapter.getOreguramDeep(32).focus, 'focus-32');
  assert.equal(adapter.getOreguramArchDeep(9).deepen, 'deepen-9');
  assert.equal(adapter.getOreguramDeep(33), null);
  assert.equal(adapter.getOreguramArchDeep(10), null);
  assert.equal(adapter.getOreguramCategory('love').name, 'love');
  assert.equal(adapter.getOreguramCategory('unknown'), null);
  assert.equal(adapter.getOreguramEasy(33), null);
  assert.equal(adapter.getOreguramSpecificPrediction('love', 9).overview, 'love-9');
  assert.equal(adapter.getOreguramSpecificPrediction('other', 1), null);
  const result = adapter.getOreguramResultData(1);
  assert.equal(result.bucket, 'good');
  assert.equal(result.symbol, 'symbol-1');
  assert.equal(result.bucketInfo.label, 'good');
  assert.equal(result.archetype.title, 'type-1');
  assert.equal(result.advice, 'advice-1');
});

test('unpublished Engine 3 records return null so legacy Oraculum data remains the fallback', () => {
  const adapter = adapterModule.create({ Predictions: [
    { id: 'engine3:question:1', engineId: 'engine3', parentId: 'OREGURAM_QUESTIONS', status: 'draft', data: { payload: { id: 1, text: 'draft' } } },
    { id: 'engine3:bucket:1', engineId: 'engine3', parentId: 'OREGU_BUCKET', status: 'draft', data: { payload: { bucket: 'good' } } }
  ] });
  assert.equal(adapter.getOreguramQuestion(1, false), null);
  assert.equal(adapter.getOreguramResultData(1), null);
  const publishedBaseOnly = adapterModule.create({ Predictions: [
    { id: 'engine3:question:8', engineId: 'engine3', parentId: 'OREGURAM_QUESTIONS', status: 'published', data: { payload: { id: 8, text: 'Main question' } } }
  ] });
  assert.equal(publishedBaseOnly.getOreguramQuestion(8, true).text, 'Main question', 'Admin uses the Main question when no replacement exists');
});


test('Engine 3 Admin preview can read Draft records while Main and Engine 2 remain protected', () => {
  const runtime = makePublishedFixture();
  runtime.Predictions.forEach(record => {
    if (record.engineId === 'engine3') record.status = 'draft';
  });
  const adminAdapter = adapterModule.create(runtime, true);
  const publicAdapter = adapterModule.create(runtime, false);

  assert.equal(adminAdapter.getOreguramQuestion(1, false).text, 'Question 1');
  assert.equal(adminAdapter.getOreguramQuestion(8, true).text, 'Admin question 8');
  assert.equal(adminAdapter.getOreguramQuestion(7, true).text, 'Question 7', 'Admin falls back to the central Main question when no replacement exists');
  assert.equal(adminAdapter.getOreguramCategory('love').name, 'love');
  assert.equal(adminAdapter.getOreguramEasy(32).easy, 'easy-32');
  assert.equal(adminAdapter.getOreguramDeep(32).focus, 'focus-32');
  assert.equal(adminAdapter.getOreguramArchDeep(9).deepen, 'deepen-9');
  assert.equal(adminAdapter.getOreguramSpecificPrediction('love', 9).overview, 'love-9');
  assert.equal(adminAdapter.getOreguramResultData(1).bucket, 'good');

  assert.equal(publicAdapter.getOreguramQuestion(1, false), null, 'Main must not consume Draft content');
  assert.equal(publicAdapter.getOreguramCategory('love'), null, 'Main must not consume Draft categories');
  assert.equal(publicAdapter.getOreguramResultData(1), null, 'Main must not consume Draft result data');

  const engine2Draft = adapterModule.create({ Predictions: [
    { id: 'engine2:deity:1', engineId: 'engine2', parentId: 'GOD_DATA', status: 'draft', data: { payload: { rabbitNumber: 1, godInfo: {}, godRitual: {} } } }
  ] }, true);
  assert.equal(engine2Draft.getDeity(1), null, 'Engine 2 remains published-only even in Admin mode');
});

test('Main-facing render blocks are shared with Admin while Admin-only blocks stay private', () => {
  const runtime = { Predictions: [{
    id: 'engine1:prediction:matrix-arcana:1',
    engineId: 'engine1',
    parentId: 'MATRIX_ARCANA',
    status: 'published',
    data: {
      payload: { arcana: 1, arcanaName: 'The Magician' },
      renderBlocks: [
        { id: 'shared', displayOn: 'both', title: 'Shared', content: 'Shared text' },
        { id: 'legacy-main', displayOn: 'main', title: 'Main', content: 'Main text' },
        { id: 'private', displayOn: 'admin', title: 'Private', content: 'Admin text' }
      ]
    }
  }] };
  const previousActive = globalThis.RABBITASTRO_ACTIVE_RENDER_BLOCKS;
  const previousHidden = globalThis.RABBITASTRO_HIDDEN_RENDER_BLOCKS;
  const previousAdminMode = globalThis.RABBITASTRO_ADMIN_MODE;
  try {
    globalThis.RABBITASTRO_ADMIN_MODE = false;
    globalThis.RABBITASTRO_ACTIVE_RENDER_BLOCKS = [];
    globalThis.RABBITASTRO_HIDDEN_RENDER_BLOCKS = [];
    adapterModule.create(runtime, false).getMatrixArcana(1);
    assert.deepEqual(
      globalThis.RABBITASTRO_ACTIVE_RENDER_BLOCKS.map(block => block.id),
      ['shared', 'legacy-main']
    );

    globalThis.RABBITASTRO_ADMIN_MODE = true;
    globalThis.RABBITASTRO_ACTIVE_RENDER_BLOCKS = [];
    globalThis.RABBITASTRO_HIDDEN_RENDER_BLOCKS = [];
    adapterModule.create(runtime, true).getMatrixArcana(1);
    assert.deepEqual(
      globalThis.RABBITASTRO_ACTIVE_RENDER_BLOCKS.map(block => block.id),
      ['shared', 'legacy-main', 'private']
    );
  } finally {
    if (previousAdminMode === undefined) delete globalThis.RABBITASTRO_ADMIN_MODE;
    else globalThis.RABBITASTRO_ADMIN_MODE = previousAdminMode;
    if (previousActive === undefined) delete globalThis.RABBITASTRO_ACTIVE_RENDER_BLOCKS;
    else globalThis.RABBITASTRO_ACTIVE_RENDER_BLOCKS = previousActive;
    if (previousHidden === undefined) delete globalThis.RABBITASTRO_HIDDEN_RENDER_BLOCKS;
    else globalThis.RABBITASTRO_HIDDEN_RENDER_BLOCKS = previousHidden;
  }
});

test('returns null when central records are unavailable so legacy fallback can run', () => {
  const adapter = adapterModule.create({ Predictions: [] });
  assert.equal(adapter.getMatrixArcana(1), null);
  assert.equal(adapter.getSpecificPrediction('work', 1), null);
  assert.equal(adapter.getDeity(1), null);
  assert.equal(adapter.getOreguramQuestion(1, false), null);
  assert.equal(adapter.getOreguramResultData(1), null);
});

test('global adapter reads the latest published runtime without rebuilding the page', () => {
  const previous = globalThis.RABBITASTRO_PREDICTION_RUNTIME;
  globalThis.RABBITASTRO_PREDICTION_RUNTIME = makePublishedFixture();
  try {
    assert.equal(adapterModule.getMatrixArcana(22).arcana, 22);
    assert.equal(adapterModule.getSpecificPrediction('interest', 9).overview, 'interest-9');
    assert.equal(adapterModule.getDeity(9).godInfo.name, 'Deity 9');
    assert.equal(adapterModule.getOreguramQuestion(125, false).id, 125);
    assert.equal(adapterModule.getOreguramSpecificPrediction('love', 9).overview, 'love-9');
  } finally {
    if (previous === undefined) delete globalThis.RABBITASTRO_PREDICTION_RUNTIME;
    else globalThis.RABBITASTRO_PREDICTION_RUNTIME = previous;
  }
});
