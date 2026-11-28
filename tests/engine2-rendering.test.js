'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets/js/04-ui-renderers.js'), 'utf8');

test('Engine 2 result renderer passes deity ritual data to the ritual renderer', () => {
  assert.match(source, /var god = godRes\.godInfo \|\| \{\}, ritual = godRes\.godRitual \|\| \{\};/);
  assert.match(source, /h \+= godRitualHtml\(ritual\);/);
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
  const deityCard = source.indexOf("h += '<div class=\"god-card god-card-main\">'", source.indexOf('function renderGodResult'));
  const ritualOutput = source.indexOf('h += godRitualHtml(ritual);', deityCard);
  const conversation = source.indexOf("h += '<div class=\"pred-block god-conversation-block\">'", deityCard);
  assert.ok(deityCard !== -1 && ritualOutput > deityCard && conversation > ritualOutput,
    'deity card is followed by ritual details and then deity conversation');
});
