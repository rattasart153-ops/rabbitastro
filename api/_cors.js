"use strict";

const ALLOWED_NATIVE_ORIGINS = new Set([
  "https://localhost",
  "capacitor://localhost",
  "http://localhost"
]);

module.exports = function applyCors(req, res) {
  const headers = req && req.headers ? req.headers : {};
  const origin = typeof headers.origin === "string" ? headers.origin : "";
  if (ALLOWED_NATIVE_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Token");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  return !!(req && req.method === "OPTIONS");
};
