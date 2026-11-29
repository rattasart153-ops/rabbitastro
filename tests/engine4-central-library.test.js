'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine4 = require('../data/predictions/engine4-predictions.json');
const adapterModule = require('../assets/js/prediction-compatibility.js');
const Engine = require('../assets/js/02-horakratai-engine.js');

function runtimeFromLibrary(status) {
  return { Predictions: engine4.records.map(record => ({ ...record, status: status || record.status })) };
}

test('Engine 4 central library contains every source symbol and reflection', () => {
  const records = engine4.records;
  const count = parent => records.filter(record => record.parentId === parent).length;
  assert.equal(count('TAROT_MAJOR'), 21);
  assert.equal(count('TAROT_SELF_REFLECTION'), 21);
  assert.equal(count('TAROT_MINOR'), 56);
  assert.equal(count('RUNE_DATA'), 24);
  assert.equal(count('RUNE_SELF_REFLECTION'), 24);
  assert.equal(count('CRYSTAL_DATA'), 9);
  assert.equal(count('TAROT_RANK_SELF'), 14);
  assert.equal(count('TAROT_SUIT_SELF'), 4);
  assert.equal(new Set(records.map(record => record.id)).size, records.length);
  assert.ok(records.every(record => record.engineId === 'engine4' && record.status === 'draft'));
});

test('Engine 4 Admin adapter resolves all Draft symbols while Main remains published-only', () => {
  const runtime = runtimeFromLibrary('draft');
  const admin = adapterModule.create(runtime, true);
  const main = adapterModule.create(runtime, false);
  for (let n = 1; n <= 21; n++) {
    assert.equal(admin.getTarotMajor(n).number, n);
    assert.equal(admin.getTarotReflection(n).number, n);
    assert.equal(main.getTarotMajor(n), null);
    assert.equal(main.getTarotReflection(n), null);
  }
  for (let n = 1; n <= 56; n++) assert.equal(admin.getTarotMinor(n).number, n);
  for (let n = 1; n <= 24; n++) {
    assert.equal(admin.getRune(n).number, n);
    assert.ok(admin.getRuneReflection(admin.getRune(n).name).reflection);
  }
  for (let n = 1; n <= 9; n++) assert.equal(admin.getCrystal(n).number, n);
  assert.equal(admin.getTarotMajor(0), null);
  assert.equal(admin.getTarotMinor(57), null);
  assert.equal(admin.getRune(25), null);
  assert.equal(admin.getCrystal(10), null);
});

test('Engine 4 legacy calculations remain numerically identical with central Draft adapter', () => {
  const params = {
    feature: 'tarotRune', fName: 'Test', fLast: 'Rabbit',
    bDay: 17, bMonth: 8, bYear: 1994, bHour: 9, bMin: 35,
    noBirthTime: false, nowDate: new Date(2026, 10, 29, 12, 0, 0)
  };
  const previousWindow = global.window;
  try {
    delete global.window;
    const legacy = Engine.calcPerson(params);
    global.window = {
      RABBITASTRO_ADMIN_MODE: true,
      RABBITASTRO_PREDICTION_RUNTIME: runtimeFromLibrary('draft')
    };
    global.window.RABBITASTRO_PREDICTION_ADAPTER = adapterModule.create(global.window.RABBITASTRO_PREDICTION_RUNTIME, true);
    const central = Engine.calcPerson(params);
    for (const key of ['birthSum', 'dailyDateSum', 'dailyDateDigit', 'birthDigit', 'runeRaw', 'runeNumber', 'dailyRuneRaw', 'dailyRuneNumber', 'R4', 'baseCode', 'rabbitFusionCode', 'dailyRabbitFusionCode', 'personalCrystalNumber', 'dailyCrystalDateNumber', 'dailyCrystalRabbitElementNumber']) {
      assert.equal(central[key], legacy[key], key + ' must remain unchanged');
    }
    assert.deepEqual(central.birthCard, legacy.birthCard);
    assert.deepEqual(central.eventCard, legacy.eventCard);
    assert.deepEqual(central.rune, legacy.rune);
    assert.deepEqual(central.dailyRune, legacy.dailyRune);
    assert.deepEqual(central.personalCrystal, legacy.personalCrystal);
    assert.deepEqual(central.dailyCrystalDate, legacy.dailyCrystalDate);
  } finally {
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
  }
});

test('Engine 4 without birth time keeps the personal rune absent and daily rune available', () => {
  const previousWindow = global.window;
  try {
    global.window = {
      RABBITASTRO_ADMIN_MODE: true,
      RABBITASTRO_PREDICTION_RUNTIME: runtimeFromLibrary('draft')
    };
    global.window.RABBITASTRO_PREDICTION_ADAPTER = adapterModule.create(global.window.RABBITASTRO_PREDICTION_RUNTIME, true);
    const result = Engine.calcPerson({
      feature: 'tarotRune', bDay: 1, bMonth: 1, bYear: 2000,
      bHour: 0, bMin: 0, noBirthTime: true,
      nowDate: new Date(2026, 10, 29, 12, 0, 0)
    });
    assert.equal(result.rune, null);
    assert.ok(Array.isArray(result.dailyRune));
    assert.ok(result.personalCrystal && result.dailyCrystalDate);
  } finally {
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
  }
});

test('Engine 4 hides the personal rune prediction when birth time is unknown', () => {
  const renderer = fs.readFileSync(path.join(__dirname, '../assets/js/04-ui-renderers.js'), 'utf8');
  assert.match(renderer, /if\s*\(res\.rune\)\s*h\+='[^']*รูนประจำตัว/);
  assert.doesNotMatch(renderer, /ไม่มีข้อมูลเวลาเกิดสำหรับส่วนนี้/);
  assert.match(renderer, /res\.rune\s*\?\s*'<p><b>รูนประจำตัว:/);
  assert.match(renderer, /res\.rune\s*\?\s*'รูน \+ '/);
});
