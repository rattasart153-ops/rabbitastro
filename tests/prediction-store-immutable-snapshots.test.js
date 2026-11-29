'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../api/_prediction-store');

function response(status, payload) {
  return { ok: status >= 200 && status < 300, status, json: async () => payload };
}
function encoded(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64');
}
function decode(content) {
  return JSON.parse(Buffer.from(content, 'base64').toString('utf8'));
}

test('first edit preserves immutable original collection and prior record versions on GitHub', async t => {
  const originalFetch = global.fetch;
  const originalToken = process.env.GITHUB_TOKEN;
  const calls = [];
  const files = new Map();
  let records = [{
    id: 'immutable-fixture',
    engineId: 'engine1',
    parentId: 'fixture',
    name: 'immutable.fixture',
    title: 'Immutable fixture',
    description: '',
    content: 'before edit',
    data: {},
    priority: 100,
    status: 'draft',
    version: 1,
    sortOrder: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy: 'Seeder',
    history: []
  }];
  let currentSha = 'current-sha';

  process.env.GITHUB_TOKEN = 'test-token';
  global.fetch = async (url, request = {}) => {
    const method = request.method || 'GET';
    const raw = String(url);
    const marker = '/contents/';
    const relative = decodeURIComponent(raw.slice(raw.indexOf(marker) + marker.length).split('?')[0]);
    calls.push({ method, path: relative });
    if (method === 'GET' && relative === 'data/predictions/predictions.json') {
      return response(200, {
        type: 'file',
        sha: currentSha,
        content: encoded({ schemaVersion: 1, collection: 'Predictions', records })
      });
    }
    const historyDirectory = 'data/predictions/history/predictions/' +
      require('crypto').createHash('sha256').update('immutable-fixture').digest('hex').slice(0, 24);
    if (method === 'GET' && relative === historyDirectory) {
      return response(200, [{ type: 'file', name: 'v0001.json' }]);
    }
    if (method === 'GET' && files.has(relative)) {
      return response(200, { type: 'file', sha: 'immutable-sha', content: encoded(files.get(relative)) });
    }
    if (method === 'GET') return response(404, { message: 'Not Found' });
    if (method === 'PUT') {
      const body = JSON.parse(request.body);
      const value = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'));
      if (relative === 'data/predictions/predictions.json') {
        records = value.records;
        currentSha = 'updated-current-sha';
      } else {
        files.set(relative, value);
      }
      return response(200, { commit: { sha: 'commit-' + (calls.length) } });
    }
    throw new Error('Unexpected GitHub request: ' + method + ' ' + raw);
  };

  t.after(() => {
    global.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = originalToken;
  });

  const changed = Object.assign({}, records[0], { content: 'after edit' });
  const result = await store.save('Predictions', changed, 'Tester');

  const originalPath = 'data/predictions/original/predictions.json';
  const historyPath = 'data/predictions/history/predictions/' +
    require('crypto').createHash('sha256').update('immutable-fixture').digest('hex').slice(0, 24) +
    '/v0001.json';

  assert.equal(result.content, 'after edit');
  assert.equal(files.has(originalPath), true);
  assert.equal(files.has(historyPath), true);
  assert.equal(files.get(originalPath).records[0].content, 'before edit');
  assert.equal(files.get(historyPath).record.content, 'before edit');
  assert.equal(files.get(historyPath).version, 1);
  assert.equal(records[0].content, 'after edit');
  assert.equal(calls.filter(call => call.method === 'PUT').length, 3);

  const versions = await store.history('Predictions', 'immutable-fixture');
  assert.deepEqual(versions.map(item => item.version), [2, 1]);
  assert.equal(versions[1].record.content, 'before edit');

  const restored = await store.rollback('Predictions', 'immutable-fixture', 1, 'Tester');
  assert.equal(restored.record.content, 'before edit');
  assert.equal(restored.record.version, 3);
  assert.equal(records[0].content, 'before edit');
});

test('original collection snapshot is immutable across later edits', async t => {
  const originalFetch = global.fetch;
  const originalToken = process.env.GITHUB_TOKEN;
  const files = new Map();
  let records = [{
    id: 'immutable-repeat-fixture', engineId: 'engine1', parentId: 'fixture',
    name: 'repeat.fixture', title: 'Repeat fixture', content: 'v1', data: {},
    status: 'draft', version: 1, sortOrder: 1, priority: 100, history: []
  }];
  let currentSha = 'sha-1';
  process.env.GITHUB_TOKEN = 'test-token';
  global.fetch = async (url, request = {}) => {
    const method = request.method || 'GET';
    const raw = String(url);
    const marker = '/contents/';
    const relative = decodeURIComponent(raw.slice(raw.indexOf(marker) + marker.length).split('?')[0]);
    if (method === 'GET' && relative === 'data/predictions/predictions.json') {
      return response(200, { type: 'file', sha: currentSha, content: encoded({ schemaVersion: 1, collection: 'Predictions', records }) });
    }
    if (method === 'GET' && files.has(relative)) return response(200, { type: 'file', sha: 'snap-sha', content: encoded(files.get(relative)) });
    if (method === 'GET') return response(404, {});
    if (method === 'PUT') {
      const body = JSON.parse(request.body);
      const value = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'));
      if (relative === 'data/predictions/predictions.json') {
        records = value.records;
        currentSha = 'sha-' + (Number(currentSha.split('-')[1]) + 1);
      } else files.set(relative, value);
      return response(200, { commit: { sha: 'commit' } });
    }
    throw new Error('Unexpected request');
  };
  t.after(() => {
    global.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = originalToken;
  });

  await store.save('Predictions', Object.assign({}, records[0], { content: 'v2' }), 'Tester');
  await store.save('Predictions', Object.assign({}, records[0], { content: 'v3' }), 'Tester');

  assert.equal(files.get('data/predictions/original/predictions.json').records[0].content, 'v1');
  assert.equal(records[0].content, 'v3');
});
