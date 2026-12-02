'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'api', 'public-predictions.js'), 'utf8');

test('public prediction endpoint exposes only published allowlisted records across all four Engines', async () => {
  const store = { async runtime() { return { CustomFeatures: [{ id: "feature-matrix-love", engineId: "engine1", title: "ฟีเจอร์ความรัก", description: "คำอ่านความรัก", data: { kind: "custom-discipline", inputs: [{ key: "birth_day", label: "วันเกิด", type: "number", required: true }], formula: "birth_day * 2", rules: [{ operator: "between", value: 1, max: 62, title: "พลังความรัก", content: "คำทำนายตัวอย่าง" }] } }], Predictions: [
    { id: 'e1-matrix', engineId: 'engine1', parentId: 'MATRIX_ARCANA', status: 'published', title: 'Arcana', content: '', data: {
      payload: { arcana: 1 },
      renderBlocks: [
        { id: 'shared', displayOn: 'both', content: 'Shared text' },
        { id: 'legacy-main', displayOn: 'main', content: 'Legacy Main text' },
        { id: 'private', displayOn: 'admin', content: 'Private Admin text' }
      ],
      secret: 'hidden'
    }, history: [{ version: 1 }] },
    { id: 'e1-draft', engineId: 'engine1', parentId: 'MATRIX_ARCANA', status: 'draft', title: 'Draft', content: '', data: { payload: {} } },
    { id: 'e1-main-hidden', engineId: 'engine1', parentId: 'MATRIX_ARCANA', status: 'published', title: 'Hidden from Main', content: '', data: { mainVisible: false, payload: { arcana: 2 } } },
    { id: 'e2-deity', engineId: 'engine2', parentId: 'GOD_DATA', status: 'published', title: 'Deity', content: '', data: { payload: { rabbitNumber: 1, godInfo: { name: 'Deity' }, godRitual: {} }, secret: 'hidden' }, history: [{ version: 1 }] },
    { id: 'e2-wrong-parent', engineId: 'engine2', parentId: 'OTHER', status: 'published', title: 'Wrong', content: '', data: { payload: {} } },
    { id: 'e3-question', engineId: 'engine3', parentId: 'OREGURAM_QUESTIONS', status: 'published', title: 'Question', content: '', data: { payload: { id: 1, text: 'Question' }, secret: 'hidden' }, history: [{ version: 1 }] },
    { id: 'e3-category', engineId: 'engine3', parentId: 'SHORT_CATEGORIES', status: 'published', title: 'Category', content: '', data: { payload: { name: 'love' } } },
    { id: 'e3-admin', engineId: 'engine3', parentId: 'OREGURAM_ADMIN_REPLACEMENTS', status: 'published', title: 'Admin only', content: '', data: { payload: {} } },
    { id: 'e3-deep', engineId: 'engine3', parentId: 'OREGU_DEEP', status: 'published', title: 'Admin deep', content: '', data: { payload: { focus: 'secret' } } },
    { id: 'e3-arch-deep', engineId: 'engine3', parentId: 'OREGU_ARCH_DEEP', status: 'published', title: 'Admin arc deep', content: '', data: { payload: { deepen: 'secret' } } },
    { id: 'e3-wrong-parent', engineId: 'engine3', parentId: 'OREGURAM', status: 'published', title: 'Other engine', content: '', data: { payload: {} } },
    { id: 'e4-tarot', engineId: 'engine4', parentId: 'TAROT_MAJOR', status: 'published', title: 'Tarot', content: '', data: { payload: { card: 'The Fool' }, secret: 'hidden' }, history: [{ version: 1 }] },
    { id: 'e4-draft', engineId: 'engine4', parentId: 'TAROT_MAJOR', status: 'draft', title: 'Draft tarot', content: '', data: { payload: {} } }
  ] }; } };
  const module = { exports: {} };
  const handler = vm.runInNewContext('(function(require, module) { ' + source + '\n; return module.exports; })', {})(
    id => { if (id === './_prediction-store') return store; throw new Error('Unexpected module: ' + id); }, module
  );
  const headers = {};
  const res = { statusCode: 200, headers, payload: null, setHeader(k,v){headers[k]=v;}, status(c){this.statusCode=c;return this;}, json(v){this.payload=v;return this;} };
  await handler({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(JSON.stringify(res.payload.runtime.Predictions.map(x => x.id))), ['e1-matrix', 'e2-deity', 'e3-question', 'e3-category', 'e4-tarot']);
  assert.deepEqual(
    JSON.parse(JSON.stringify(res.payload.runtime.Predictions[0].data.renderBlocks.map(block => block.id))),
    ['shared', 'legacy-main'],
    'Main API must include shared/Main blocks but never Admin-only blocks'
  );
  assert.equal(res.payload.runtime.Predictions[1].data.payload.godInfo.name, 'Deity');
  assert.equal(res.payload.runtime.Predictions[1].data.secret, undefined);
  assert.equal(res.payload.runtime.Predictions[1].history, undefined);
  assert.equal(res.payload.runtime.Predictions[2].data.payload.text, 'Question');
  assert.equal(res.payload.runtime.Predictions[2].data.secret, undefined);
  assert.equal(res.payload.runtime.Predictions[3].data.payload.name, 'love');
  assert.equal(res.payload.runtime.Predictions[4].data.payload.card, 'The Fool');
  assert.equal(res.payload.runtime.Predictions[4].data.secret, undefined);
  assert.equal(res.payload.runtime.CustomFeatures.length, 1);
  assert.equal(res.payload.runtime.CustomFeatures[0].engineId, 'engine1');
  assert.equal(res.payload.runtime.CustomFeatures[0].data.formula, 'birth_day * 2');
  assert.equal(res.payload.runtime.Predictions[4].history, undefined);
  assert.equal(headers['Cache-Control'], 'no-store, max-age=0, must-revalidate');
  
});

test('public prediction endpoint remains GET-only', async () => {
  const module = { exports: {} };
  const handler = vm.runInNewContext('(function(require, module) { ' + source + '\n; return module.exports; })', {})(
    () => ({ runtime: async () => { throw new Error('must not run'); } }), module
  );
  const headers = {};
  const res = { statusCode: 200, headers, setHeader(k,v){headers[k]=v;}, status(c){this.statusCode=c;return this;}, json(v){this.payload=v;return this;} };
  await handler({ method: 'POST' }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(headers.Allow, 'GET');
});


test('public prediction endpoint includes all published Engine 1 groups consumed by Main', async () => {
  const parents = ['BASE_DEEP', 'ASC_DEEP', 'ASC_INNER', 'ASC_FACE', 'NAME_PREDICTIONS', 'RABBIT_EXTRA_DEEP'];
  const store = { async runtime() { return { Predictions: parents.map((parentId, index) => ({
    id: 'engine1:prediction:' + parentId.toLowerCase() + ':' + (index + 1),
    engineId: 'engine1', parentId, status: 'published', title: parentId, content: '',
    data: { payload: { result: index + 1 }, mainVisible: true }
  })).concat([
    { id: 'engine1:hidden', engineId: 'engine1', parentId: 'BASE_DEEP', status: 'published', title: 'Hidden', content: '', data: { mainVisible: false, payload: {} } },
    { id: 'engine1:draft', engineId: 'engine1', parentId: 'BASE_DEEP', status: 'draft', title: 'Draft', content: '', data: { payload: {} } },
    { id: 'engine3:admin', engineId: 'engine3', parentId: 'OREGU_DEEP', status: 'published', title: 'Admin only', content: '', data: { payload: {} } }
  )] }; } };
  const module = { exports: {} };
  const handler = vm.runInNewContext('(function(require, module) { ' + source + '\\n; return module.exports; })', {})(
    id => { if (id === './_prediction-store') return store; throw new Error('Unexpected module: ' + id); }, module
  );
  const res = { statusCode: 200, headers: {}, setHeader(k,v){this.headers[k]=v;}, status(c){this.statusCode=c;return this;}, json(v){this.payload=v;return this;} };
  await handler({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(
    JSON.parse(JSON.stringify(res.payload.runtime.Predictions.map(record => record.parentId))),
    parents,
    'Main should receive published Engine 1 groups that its compatibility adapter can read, but not hidden, draft, or Engine 3 admin-only records'
  );
});
