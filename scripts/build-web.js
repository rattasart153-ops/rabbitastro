"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const output = path.join(root, "www");
const entries = ["index.html", "manifest.webmanifest", "service-worker.js", "assets", "admin", "download"];
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
function copyEntry(relative) {
  const source = path.join(root, relative);
  const target = path.join(output, relative);
  if (!fs.existsSync(source)) throw new Error("Required web asset is missing: " + relative);
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(target, { recursive: true });
    for (const name of fs.readdirSync(source)) copyEntry(path.posix.join(relative, name));
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
  }
}
entries.forEach(copyEntry);
console.log("Rabbitastro web bundle created at " + output);
