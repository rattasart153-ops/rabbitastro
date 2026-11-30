"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../assets/js/custom-discipline-core.js");
const predictionStore = require("../api/_prediction-store.js");

test("evaluates arithmetic precedence and parentheses", () => {
  assert.equal(core.evaluate("1 + 2 * 3", {}), 7);
  assert.equal(core.evaluate("(1 + 2) * 3", {}), 9);
});
test("uses conventional unary and exponent precedence", () => {
  assert.equal(core.evaluate("-2^2", {}), -4);
  assert.equal(core.evaluate("2^3^2", {}), 512);
});
test("supports variables and safe math functions", () => {
  assert.equal(core.evaluate("round(day / 3, 2) + max(month, 2)", {day:10,month:1}), 5.33);
  assert.equal(core.evaluate("abs(-5) + floor(2.9) + ceil(1.1)", {}), 9);
});
test("rejects division by zero, unknown functions and property access", () => {
  assert.throws(() => core.evaluate("4 / 0", {}), /หารด้วยศูนย์/);
  assert.throws(() => core.evaluate("alert(1)", {}), /ไม่รองรับฟังก์ชัน/);
  assert.throws(() => core.evaluate("Math.max(1,2)", {}));
});
test("selects the first matching rule by priority", () => {
  const rules = [
    {operator:"gte",value:5,priority:20,content:"later"},
    {operator:"between",value:1,max:10,priority:10,content:"first"}
  ];
  assert.equal(core.interpret(7,rules).content,"first");
  assert.equal(core.interpret(20,rules).content,"later");
});
test("validates a complete discipline definition", () => {
  assert.equal(core.validateDefinition({
    inputs:[{key:"day",label:"วันเกิด",type:"number",required:true}],
    formula:"day * 3",
    rules:[{operator:"between",value:1,max:100,content:"คำทำนาย"}]
  }),true);
  assert.throws(() => core.validateDefinition({
    inputs:[{key:"day",label:"วันเกิด",type:"number"}],
    formula:"day / 0",
    rules:[{operator:"gte",value:0,content:"คำทำนาย"}]
  }));
  assert.throws(() => core.validateDefinition({
    inputs:[{key:"name",label:"ชื่อ",type:"text"}],
    formula:"name + 1",
    rules:[{operator:"gte",value:0,content:"คำทำนาย"}]
  }), /ไม่พบตัวแปร/);
  assert.throws(() => core.validateDefinition({
    inputs:[{key:"choice",label:"ตัวเลือก",type:"select",options:["yes"]}],
    formula:"choice + 1",
    rules:[{operator:"gte",value:0,content:"คำทำนาย"}]
  }), /ตัวเลือกต้อง/);
});

test("server-side store validates custom discipline records and draft definitions", () => {
  const definition = {
    kind:"custom-discipline",
    inputs:[{key:"day",label:"วันเกิด",type:"number",required:true}],
    formula:"day * 3",
    rules:[{operator:"between",value:1,max:100,content:"คำทำนาย"}]
  };
  const record = {id:"custom-sample",engineId:"custom-sample",data:definition};
  assert.doesNotThrow(() => predictionStore.validateRecord("Engines",record));
  assert.throws(() => predictionStore.validateRecord("Engines",{
    id:"custom-sample",engineId:"custom-sample",
    data:Object.assign({},definition,{draftDefinition:Object.assign({},definition,{formula:"day;process.exit()"})})
  }),/INVALID_CUSTOM_FORMULA/);
  assert.throws(() => predictionStore.validateRecord("Engines",{
    id:"custom-other",engineId:"custom-sample",data:definition
  }),/INVALID_CUSTOM_DISCIPLINE/);
});
