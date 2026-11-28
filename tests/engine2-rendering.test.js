'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets/js/04-ui-renderers.js'), 'utf8');

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, marker + ' exists');
  const open = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false, lineComment = false, blockComment = false;
  for (let i = open; i < source.length; i++) {
    const ch = source[i], next = source[i + 1];
    if (lineComment) { if (ch === '\\n') lineComment = false; continue; }
    if (blockComment) { if (ch === '*' && next === '/') { blockComment = false; i++; } continue; }
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '/' && next === '/') { lineComment = true; i++; continue; }
    if (ch === '/' && next === '*') { blockComment = true; i++; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Could not extract ' + name);
}

test('published Engine 2 deity and ritual fixture both reach the rendered result', () => {
  const renderGodResult = vm.runInNewContext('(' + extractFunction('renderGodResult') + ')');
  const ritualFixture = {
    why: 'Central reason',
    bestTime: 'Central best time',
    chantCount: 'Central chant count',
    chantMeaning: 'Central chant meaning',
    ritual: ['Central ritual step'],
    after: 'Central aftercare',
    luckyColor: 'Central lucky color',
    warning: 'Central warning'
  };
  const resultsBox = { style: {}, innerHTML: '' };
  const context = {
    Engine: {
      calcGod: () => ({
        godNum: 4,
        godInfo: { name: 'Central Deity Fixture', type: 'Central Type', bless: 'Central blessing' },
        godRitual: ritualFixture
      }),
      calcPerson: () => ({ baseCode: 3 }),
      RABBITS: { 3: { name: 'Rabbit 3', desc: 'Rabbit description' } }
    },
    window: { RABBITASTRO_ADMIN_MODE: false },
    resultsBox,
    godRitualHtml: (ritual) => {
      assert.deepEqual(JSON.parse(JSON.stringify(ritual)), ritualFixture);
      return '<section class="ritual-fixture">' + ritual.why + '|' + ritual.bestTime + '|' + ritual.warning + '</section>';
    },
    featureCtaHtml: () => '',
    setSafeHTML: (element, html) => { element.innerHTML = html; },
    improvePredictionReadability: () => {}
  };
  const result = renderGodResult.call(context, {
    fName: 'Test', fLast: 'User', bDay: '1', bMonth: '1', bYear: '2000'
  }, false);
  assert.equal(result, true);
  assert.match(resultsBox.innerHTML, /Central Deity Fixture/);
  assert.match(resultsBox.innerHTML, /Central blessing/);
  assert.match(resultsBox.innerHTML, /Central reason\|Central best time\|Central warning/);
});

test('Engine 2 ritual renderer supports all original ritual detail fields', () => {
  const start = source.indexOf('function godRitualHtml(g)');
  assert.notEqual(start, -1, 'godRitualHtml exists');
  const end = source.indexOf('\n  }', start);
  assert.notEqual(end, -1, 'godRitualHtml has a closing function boundary');
  const helper = source.slice(start, end);
  ['why', 'bestTime', 'chantCount', 'chantMeaning', 'ritual', 'after', 'luckyColor', 'warning'].forEach((field) => {
    assert.ok(helper.includes('g.' + field), 'ritual field ' + field + ' is rendered');
  });
});

test('Engine 2 renderer keeps deity interpretation and ritual as separate output sections', () => {
  const deityCard = source.indexOf("h += '<div class=\\"god-card god-card-main\\">'", source.indexOf('function renderGodResult'));
  const ritualOutput = source.indexOf('h += godRitualHtml(ritual);', deityCard);
  const conversation = source.indexOf("h += '<div class=\\"pred-block god-conversation-block\\">", deityCard);
  assert.ok(deityCard !== -1 && ritualOutput > deityCard && conversation > ritualOutput,
    'deity card is followed by ritual details and then deity conversation');
});
