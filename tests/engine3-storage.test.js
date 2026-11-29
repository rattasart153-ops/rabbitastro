'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const store = require('../api/_prediction-store.js');

const root = path.join(__dirname, '..');
const dataDir = path.join(root, 'data', 'predictions');

function readCollectionFile(name) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8'));
}

function withGithubMock(t, putCalls) {
  const originalFetch = global.fetch;
  const originalToken = process.env.GITHUB_TOKEN;
  const originalRepo = process.env.GITHUB_REPOSITORY;
  const originalBranch = process.env.PREDICTION_BRANCH;
  process.env.GITHUB_TOKEN = 'test-token';
  process.env.GITHUB_REPOSITORY = 'rattasart153-ops/rabbitastro';
  process.env.PREDICTION_BRANCH = 'test-matrix-of-destiny-rhd';
  global.fetch = async (url, options = {}) => {
    const target = String(url);
    if (options.method === 'PUT') {
      putCalls.push({ url: target, body: JSON.parse(options.body) });
      return { ok: true, json: async () => ({ commit: { sha: 'test-commit' } }) };
    }
    const fileName = target.split('/').pop().split('?')[0];
    const map = {
      'predictions.json': 'predictions.json',
      'engine3-predictions.json': 'engine3-predictions.json',
      'engine3-admin-predictions.json': 'engine3-admin-predictions.json'
    };
    assert.ok(map[fileName], 'unexpected read path: ' + target);
    const collection = readCollectionFile(map[fileName]);
    return {
      ok: true,
      json: async () => ({
        type: 'file',
        sha: 'test-sha-' + fileName,
        content: Buffer.from(JSON.stringify(collection), 'utf8').toString('base64')
      })
    };
  };
  t.after(() => {
    global.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.GITHUB_TOKEN; else process.env.GITHUB_TOKEN = originalToken;
    if (originalRepo === undefined) delete process.env.GITHUB_REPOSITORY; else process.env.GITHUB_REPOSITORY = originalRepo;
    if (originalBranch === undefined) delete process.env.PREDICTION_BRANCH; else process.env.PREDICTION_BRANCH = originalBranch;
  });
}

test('Engine 3 content uses separate public and Admin-only JSON collections', () => {
  assert.equal(store.COLLECTIONS.Engine3Predictions, 'engine3-predictions.json');
  assert.equal(store.COLLECTIONS.Engine3AdminPredictions, 'engine3-admin-predictions.json');
});

test('Admin listing merges all Engine 3 prediction files into one Predictions collection', async t => {
  withGithubMock(t, []);
  const records = await store.list('Predictions', 'engine3');
  assert.equal(records.length, 298);
  assert.equal(records.filter(record => record.parentId === 'OREGURAM_QUESTIONS').length, 125);
  assert.equal(records.filter(record => record.parentId === 'OREGURAM_ADMIN_REPLACEMENTS').length, 10);
  assert.ok(records.every(record => record.engineId === 'engine3'));
});

test('Engine 3 saves route public content and Admin-only content to their separate files', async t => {
  const puts = [];
  withGithubMock(t, puts);
  await store.save('Predictions', {
    id: 'engine3:test:public',
    engineId: 'engine3',
    parentId: 'OREGURAM_QUESTIONS',
    name: 'test.public',
    title: 'Public fixture',
    data: { payload: { id: 999, text: 'fixture' } },
    status: 'draft'
  }, 'Full Admin');
  await store.save('Predictions', {
    id: 'engine3:test:admin',
    engineId: 'engine3',
    parentId: 'OREGU_DEEP',
    name: 'test.admin',
    title: 'Admin fixture',
    data: { payload: { focus: 'fixture' } },
    status: 'draft'
  }, 'Full Admin');
  assert.equal(puts.length, 2);
  assert.ok(puts[0].url.includes('engine3-predictions.json'));
  assert.ok(puts[1].url.includes('engine3-admin-predictions.json'));
});
