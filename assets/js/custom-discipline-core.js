(function (root) {
  "use strict";

  var FUNCTIONS = {
    min: Math.min, max: Math.max, abs: Math.abs,
    floor: Math.floor, ceil: Math.ceil,
    round: function (value, digits) {
      var factor = Math.pow(10, Number.isFinite(digits) ? Math.max(-8, Math.min(8, digits)) : 0);
      return Math.round(value * factor) / factor;
    }
  };

  function tokenize(source) {
    var text = String(source || ""), tokens = [], i = 0;
    while (i < text.length) {
      if (/\s/.test(text[i])) { i++; continue; }
      var rest = text.slice(i), number = rest.match(/^(?:\d+\.\d+|\d+\.?\d*|\.\d+)/);
      var name = rest.match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (number) { tokens.push({ type: "number", value: Number(number[0]) }); i += number[0].length; continue; }
      if (name) { tokens.push({ type: "name", value: name[0] }); i += name[0].length; continue; }
      if ("+-*/%^(),".indexOf(text[i]) >= 0) { tokens.push({ type: text[i], value: text[i] }); i++; continue; }
      throw new Error("พบอักขระที่ไม่รองรับ: " + text[i]);
    }
    tokens.push({ type: "eof", value: "" });
    return tokens;
  }

  function evaluate(expression, variables) {
    var tokens = tokenize(expression), position = 0, scope = variables || {};
    function peek() { return tokens[position]; }
    function take(type) {
      var token = peek();
      if (type && token.type !== type) throw new Error("รูปแบบสูตรไม่ถูกต้อง ใกล้ " + (token.value || "ท้ายสูตร"));
      position++;
      return token;
    }
    function primary() {
      var token = peek();
      if (token.type === "number") { take(); return token.value; }
      if (token.type === "(") { take(); var value = addSub(); take(")"); return value; }
      if (token.type === "name") {
        var name = take().value;
        if (peek().type === "(") {
          take("("); var args = [];
          if (peek().type !== ")") {
            args.push(addSub());
            while (peek().type === ",") { take(","); args.push(addSub()); }
          }
          take(")");
          if (!Object.prototype.hasOwnProperty.call(FUNCTIONS, name)) throw new Error("ไม่รองรับฟังก์ชัน " + name);
          if (!args.length || args.some(function (v) { return !Number.isFinite(v); })) throw new Error("ค่าที่ส่งให้ฟังก์ชันไม่ถูกต้อง");
          return FUNCTIONS[name].apply(null, args);
        }
        if (!Object.prototype.hasOwnProperty.call(scope, name)) throw new Error("ไม่พบตัวแปร " + name);
        var value = Number(scope[name]);
        if (!Number.isFinite(value)) throw new Error("ตัวแปร " + name + " ต้องเป็นตัวเลข");
        return value;
      }
      throw new Error("สูตรยังไม่สมบูรณ์");
    }
    function power() {
      var value = primary();
      if (peek().type === "^") { take("^"); value = Math.pow(value, unary()); }
      return value;
    }
    function unary() {
      if (peek().type === "+") { take("+"); return unary(); }
      if (peek().type === "-") { take("-"); return -unary(); }
      return power();
    }
    function multiply() {
      var value = unary();
      while (["*","/","%"].indexOf(peek().type) >= 0) {
        var op = take().type, right = unary();
        if ((op === "/" || op === "%") && right === 0) throw new Error("ไม่สามารถหารด้วยศูนย์ได้");
        value = op === "*" ? value * right : op === "/" ? value / right : value % right;
      }
      return value;
    }
    function addSub() {
      var value = multiply();
      while (peek().type === "+" || peek().type === "-") {
        var op = take().type, right = multiply();
        value = op === "+" ? value + right : value - right;
      }
      return value;
    }
    var result = addSub();
    if (peek().type !== "eof") throw new Error("มีส่วนเกินท้ายสูตร");
    if (!Number.isFinite(result) || Math.abs(result) > 1e15) throw new Error("ผลคำนวณอยู่นอกช่วงที่รองรับ");
    return result;
  }

  function validateDefinition(definition) {
    if (!definition || typeof definition !== "object") throw new Error("ข้อมูลศาสตร์ไม่ถูกต้อง");
    var inputs = Array.isArray(definition.inputs) ? definition.inputs : [];
    var names = Object.create(null), numericNames = Object.create(null);
    inputs.forEach(function (input) {
      if (!input || !/^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(input.key || "")) throw new Error("ชื่อตัวแปรต้องใช้ภาษาอังกฤษ ตัวเลข หรือ _ และขึ้นต้นด้วยตัวอักษร");
      if (names[input.key]) throw new Error("ชื่อตัวแปรซ้ำ: " + input.key);
      names[input.key] = true;
      if (["number","select","text","date","boolean"].indexOf(input.type) < 0) throw new Error("ชนิดข้อมูลไม่รองรับ");
      if (["number","select","boolean"].indexOf(input.type) >= 0) numericNames[input.key] = 1;
      if (input.type === "select" && (!Array.isArray(input.options) || !input.options.length || input.options.length > 50 || input.options.some(function (value) { return !Number.isFinite(Number(value)); }))) throw new Error("ตัวเลือกต้องมี 1–50 รายการ และทุกตัวเลือกต้องเป็นตัวเลข");
    });
    var allowed = Object.keys(names);
    if (!allowed.length) throw new Error("กรุณากำหนดข้อมูลนำเข้าอย่างน้อย 1 รายการ");
    evaluate(definition.formula || "", numericNames);
    var rules = Array.isArray(definition.rules) ? definition.rules : [];
    if (!rules.length) throw new Error("กรุณากำหนดเงื่อนไขแปลผลอย่างน้อย 1 รายการ");
    rules.forEach(function (rule) {
      if (!rule || ["eq","gt","gte","lt","lte","between"].indexOf(rule.operator) < 0) throw new Error("เงื่อนไขแปลผลไม่ถูกต้อง");
      if (typeof rule.content !== "string" || !rule.content.trim()) throw new Error("แต่ละเงื่อนไขต้องมีคำทำนาย");
      if (!Number.isFinite(Number(rule.value)) || (rule.operator === "between" && !Number.isFinite(Number(rule.max)))) throw new Error("ค่าขอบเขตของเงื่อนไขไม่ถูกต้อง");
    });
    return true;
  }

  function interpret(score, rules) {
    var sorted = (rules || []).slice().sort(function (a,b) { return Number(a.priority || 100) - Number(b.priority || 100); });
    for (var i = 0; i < sorted.length; i++) {
      var rule = sorted[i], value = Number(rule.value), match = false;
      if (rule.operator === "eq") match = score === value;
      if (rule.operator === "gt") match = score > value;
      if (rule.operator === "gte") match = score >= value;
      if (rule.operator === "lt") match = score < value;
      if (rule.operator === "lte") match = score <= value;
      if (rule.operator === "between") match = score >= value && score <= Number(rule.max);
      if (match) return rule;
    }
    return null;
  }

  var api = { evaluate: evaluate, validateDefinition: validateDefinition, interpret: interpret };
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RABBITASTRO_CUSTOM_DISCIPLINE = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
