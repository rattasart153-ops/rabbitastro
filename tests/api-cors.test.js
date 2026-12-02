"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const applyCors = require("../api/_cors");

test("CORS allows only the Capacitor localhost origins", () => {
  const headers = {};
  const res = { setHeader(name, value) { headers[name] = value; } };
  const isOptions = applyCors({ method: "POST", headers: { origin: "https://localhost" } }, res);
  assert.equal(isOptions, false);
  assert.equal(headers["Access-Control-Allow-Origin"], "https://localhost");
  assert.equal(headers["Access-Control-Allow-Headers"], "Content-Type, X-Admin-Token");
  assert.equal(headers["Access-Control-Allow-Credentials"], undefined);
});

test("CORS does not grant access to arbitrary website origins", () => {
  const headers = {};
  const res = { setHeader(name, value) { headers[name] = value; } };
  applyCors({ method: "GET", headers: { origin: "https://example.com" } }, res);
  assert.equal(headers["Access-Control-Allow-Origin"], undefined);
});

test("CORS preflight is identified for native API requests", () => {
  const headers = {};
  const res = { setHeader(name, value) { headers[name] = value; } };
  const isOptions = applyCors({ method: "OPTIONS", headers: { origin: "capacitor://localhost" } }, res);
  assert.equal(isOptions, true);
  assert.equal(headers["Access-Control-Allow-Methods"], "GET, POST, OPTIONS");
});
