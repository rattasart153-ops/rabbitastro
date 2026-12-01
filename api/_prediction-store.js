"use strict";
const crypto = require("crypto");

const OWNER_REPO = process.env.GITHUB_REPOSITORY || "rattasart153-ops/rabbitastro";
const BRANCH = process.env.PREDICTION_BRANCH || "test-matrix-of-destiny-rhd";
const ROOT = "data/predictions/";
const COLLECTIONS = {
  Engines: "engines.json",
  Features: "features.json",
  Categories: "categories.json",
  Topics: "topics.json",
  Variables: "variables.json",
  Predictions: "predictions.json",
  Engine3Predictions: "engine3-predictions.json",
  Engine3AdminPredictions: "engine3-admin-predictions.json",
  Engine4Predictions: "engine4-predictions.json",
  Rules: "rules.json",
  Mappings: "mappings.json"
};
const ALLOWED_ENGINES = new Set(["engine1", "engine2", "engine3", "engine4"]);
function isAllowedEngineId(id) { return ALLOWED_ENGINES.has(String(id || "")) || /^custom-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(id || "")); }
const ENGINE3_ADMIN_PARENTS = new Set(["OREGURAM_ADMIN_REPLACEMENTS", "OREGU_DEEP", "OREGU_ARCH_DEEP"]);
const OPERATORS = new Set(["eq", "neq", "gt", "gte", "lt", "lte", "in", "between", "contains", "exists"]);

function config() {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN_NOT_CONFIGURED");
  return {
    token: process.env.GITHUB_TOKEN,
    repo: OWNER_REPO,
    branch: BRANCH
  };
}

async function github(path, options) {
  const cfg = config();
  const response = await fetch("https://api.github.com/repos/" + cfg.repo + path, {
    method: options && options.method || "GET",
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + cfg.token,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json"
    },
    body: options && options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(response.status === 409 ? "GITHUB_WRITE_CONFLICT" : "GITHUB_API_ERROR");
    error.status = response.status;
    throw error;
  }
  return data;
}

function pathFor(collection) {
  if (!Object.prototype.hasOwnProperty.call(COLLECTIONS, collection)) throw new Error("INVALID_COLLECTION");
  return ROOT + COLLECTIONS[collection];
}

async function readCollection(collection) {
  const path = pathFor(collection);
  const cfg = config();
  const data = await github("/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(cfg.branch));
  if (data.type !== "file" || !data.sha) throw new Error("INVALID_JSON_STORE");

  // GitHub Contents API may omit file content for files larger than 1 MB.
  // Fetch the same immutable blob by SHA instead of treating that response as an empty store.
  let encoded = typeof data.content === "string" ? data.content : "";
  if (!encoded.trim()) {
    const blob = await github("/git/blobs/" + encodeURIComponent(data.sha));
    if (!blob || blob.encoding !== "base64" || typeof blob.content !== "string" || !blob.content.trim()) {
      throw new Error("INVALID_JSON_STORE");
    }
    encoded = blob.content;
  }

  let parsed;
  try {
    const decoded = Buffer.from(encoded.replace(/\s/g, ""), "base64").toString("utf8");
    parsed = JSON.parse(decoded);
  } catch (_) {
    throw new Error("INVALID_JSON_STORE");
  }
  if (!parsed || parsed.schemaVersion !== 1 || parsed.collection !== collection || !Array.isArray(parsed.records)) {
    throw new Error("INVALID_JSON_STORE");
  }
  return { path, sha: data.sha, records: parsed.records };
}

async function writeCollection(collection, current, records, message) {
  const cfg = config();
  const content = Buffer.from(JSON.stringify({
    schemaVersion: 1,
    collection,
    updatedAt: new Date().toISOString(),
    records
  }, null, 2) + "\n", "utf8").toString("base64");
  const body = { message, content, branch: cfg.branch };
  if (current && current.sha) body.sha = current.sha;
  const result = await github("/contents/" + current.path.split("/").map(encodeURIComponent).join("/"), {
    method: "PUT",
    body
  });
  return result.commit && result.commit.sha;
}

function contentApiPath(path) {
  return "/contents/" + path.split("/").map(encodeURIComponent).join("/");
}

async function createImmutableJson(path, value, message) {
  const cfg = config();
  const endpoint = contentApiPath(path);
  const refQuery = "?ref=" + encodeURIComponent(cfg.branch);

  // Immutable snapshots are created once. Never replace an existing snapshot.
  try {
    await github(endpoint + refQuery);
    return false;
  } catch (error) {
    if (error.status !== 404) throw error;
  }

  const content = Buffer.from(JSON.stringify(value, null, 2) + "\n", "utf8").toString("base64");
  try {
    await github(endpoint, {
      method: "PUT",
      body: { message, content, branch: cfg.branch }
    });
    return true;
  } catch (error) {
    // A concurrent writer may have created the same immutable path first.
    if (error.status === 409 || error.status === 422) {
      try {
        await github(endpoint + refQuery);
        return false;
      } catch (checkError) {
        throw error;
      }
    }
    throw error;
  }
}

async function preserveOriginalCollection(collection, current) {
  const filename = COLLECTIONS[collection];
  if (!filename || !current) throw new Error("INVALID_COLLECTION");
  const path = ROOT + "original/" + filename;
  return createImmutableJson(path, {
    schemaVersion: 1,
    collection,
    preservedAt: new Date().toISOString(),
    source: "first-write-before-migration",
    records: current.records
  }, "Preserve original prediction collection " + collection);
}

async function preserveRecordVersion(collection, record, reason) {
  if (!record || !record.id) return false;
  const idHash = crypto.createHash("sha256").update(String(record.id)).digest("hex").slice(0, 24);
  const version = Math.max(1, Number(record.version) || 1);
  const versionLabel = String(version).padStart(4, "0");
  const path = ROOT + "history/" + collection.toLowerCase() + "/" + idHash + "/v" + versionLabel + ".json";
  const snapshot = Object.assign({}, record);
  delete snapshot.history;
  return createImmutableJson(path, {
    schemaVersion: 1,
    collection,
    recordId: String(record.id),
    version,
    reason: String(reason || "update"),
    preservedAt: new Date().toISOString(),
    record: snapshot
  }, "Preserve " + collection + " record " + record.id + " version " + version);
}

async function preserveBeforeMutation(collection, current, record, reason) {
  await preserveOriginalCollection(collection, current);
  if (record) await preserveRecordVersion(collection, record, reason);
}

async function readArchivedVersions(collection, id) {
  const cfg = config();
  const idHash = crypto.createHash("sha256").update(String(id)).digest("hex").slice(0, 24);
  const directory = ROOT + "history/" + collection.toLowerCase() + "/" + idHash;
  let entries;
  try {
    entries = await github(contentApiPath(directory) + "?ref=" + encodeURIComponent(cfg.branch));
  } catch (error) {
    if (error.status === 404) return [];
    throw error;
  }
  if (!Array.isArray(entries)) return [];
  const files = entries.filter((entry) => entry && entry.type === "file" && /^v\d+\.json$/.test(entry.name || ""))
    .sort((a, b) => String(b.name).localeCompare(String(a.name)))
    .slice(0, 100);
  const versions = await Promise.all(files.map(async (entry) => {
    const data = await github(contentApiPath(directory + "/" + entry.name) + "?ref=" + encodeURIComponent(cfg.branch));
    if (data.type !== "file" || !data.content) return null;
    const snapshot = JSON.parse(Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8"));
    if (!snapshot || !snapshot.record || !Number.isFinite(Number(snapshot.version))) return null;
    return {
      version: Number(snapshot.version),
      createdAt: snapshot.record.updatedAt || snapshot.record.createdAt,
      updatedBy: snapshot.record.updatedBy,
      record: snapshot.record
    };
  }));
  return versions.filter(Boolean);
}

async function readArchivedVersion(collection, id, version) {
  const cfg = config();
  const idHash = crypto.createHash("sha256").update(String(id)).digest("hex").slice(0, 24);
  const path = ROOT + "history/" + collection.toLowerCase() + "/" + idHash +
    "/v" + String(Math.max(1, Number(version) || 1)).padStart(4, "0") + ".json";
  let data;
  try {
    data = await github(contentApiPath(path) + "?ref=" + encodeURIComponent(cfg.branch));
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
  if (data.type !== "file" || !data.content) return null;
  const snapshot = JSON.parse(Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8"));
  return snapshot && snapshot.record ? snapshot.record : null;
}

function collectRecordVersions(record, archived) {
  const versionsByNumber = new Map();
  (Array.isArray(record.history) ? record.history : []).forEach((item) => {
    if (item && Number.isFinite(Number(item.version))) {
      versionsByNumber.set(Number(item.version), {
        version: Number(item.version),
        createdAt: item.updatedAt || item.createdAt,
        updatedBy: item.updatedBy,
        record: item
      });
    }
  });
  (archived || []).forEach((item) => {
    if (item && Number.isFinite(Number(item.version)) && !versionsByNumber.has(Number(item.version))) {
      versionsByNumber.set(Number(item.version), item);
    }
  });
  const current = Object.assign({}, record);
  delete current.history;
  const currentVersion = Number(record.version || 1);
  versionsByNumber.delete(currentVersion);
  return [{
    version: currentVersion,
    createdAt: record.updatedAt || record.createdAt,
    updatedBy: record.updatedBy,
    record: current
  }].concat(Array.from(versionsByNumber.values()).sort((a, b) => b.version - a.version)).slice(0, 100);
}

function cleanRecord(record, old, actor) {
  const now = new Date().toISOString();
  const id = String(record.id || (crypto.randomUUID ? crypto.randomUUID() : "rec-" + Date.now() + "-" + Math.random().toString(16).slice(2)));
  const priorHistory = old && Array.isArray(old.history) ? old.history.slice(-49) : [];
  if (old) {
    const snapshot = Object.assign({}, old);
    delete snapshot.history;
    priorHistory.push(snapshot);
  }
  const status = String(record.status || "draft");
  const allowedStatus = new Set(["draft", "inactive", "active", "published", "archived"]);
  if (!allowedStatus.has(status)) throw new Error("INVALID_STATUS");
  const normalized = {
    id,
    engineId: String(record.engineId || ""),
    parentId: String(record.parentId || ""),
    name: String(record.name || "").trim().slice(0, 160),
    title: String(record.title || "").trim().slice(0, 200),
    description: String(record.description || "").slice(0, 1000),
    content: String(record.content || "").slice(0, 40000),
    data: record.data && typeof record.data === "object" && !Array.isArray(record.data) ? record.data : {},
    priority: Number.isFinite(Number(record.priority)) ? Number(record.priority) : 100,
    status: status === "published" && id.indexOf("custom-") !== 0 && !(id.indexOf("feature-") === 0 && record.data && record.data.kind === "custom-discipline") ? "draft" : status,
    version: old ? Number(old.version || 1) + 1 : 1,
    sortOrder: Number.isFinite(Number(record.sortOrder)) ? Number(record.sortOrder) : 100,
    createdAt: old && old.createdAt || now,
    updatedAt: now,
    updatedBy: actor,
    history: priorHistory
  };
  if (!normalized.name && !normalized.title) throw new Error("NAME_OR_TITLE_REQUIRED");
  return normalized;
}

function validateCustomDefinition(data) {
  if (!data || data.kind !== "custom-discipline" ||
      !Array.isArray(data.inputs) || data.inputs.length < 1 || data.inputs.length > 30 ||
      typeof data.formula !== "string" || !data.formula.trim() || data.formula.length > 1000 ||
      !/^[A-Za-z0-9_+*/%().,\s^-]+$/.test(data.formula) ||
      !Array.isArray(data.rules) || data.rules.length < 1 || data.rules.length > 100) {
    throw new Error("INVALID_CUSTOM_DISCIPLINE");
  }
  const keys = new Set();
  data.inputs.forEach((input) => {
    if (!input || !/^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(input.key || "") ||
        keys.has(input.key) || !["number","select","text","date","boolean"].includes(input.type) ||
        typeof input.label !== "string" || !input.label.trim()) throw new Error("INVALID_CUSTOM_INPUT");
    keys.add(input.key);
    if (input.type === "select" && (!Array.isArray(input.options) || !input.options.length || input.options.length > 50 || input.options.some((value) => !Number.isFinite(Number(value))))) throw new Error("INVALID_CUSTOM_INPUT");
  });
  data.rules.forEach((rule) => {
    if (!rule || !["eq","gt","gte","lt","lte","between"].includes(rule.operator) ||
        !Number.isFinite(Number(rule.value)) ||
        (rule.operator === "between" && !Number.isFinite(Number(rule.max))) ||
        typeof rule.content !== "string" || !rule.content.trim()) throw new Error("INVALID_CUSTOM_RULE");
  });
}

function validateRecord(collection, record) {
  if (collection !== "Engines" && !isAllowedEngineId(record.engineId)) throw new Error("INVALID_ENGINE");
  if (collection === "Engines" && !isAllowedEngineId(record.engineId || record.id)) throw new Error("INVALID_ENGINE");
  if (collection === "Features" && String(record.id || "").indexOf("feature-") === 0 && record.data && record.data.kind === "custom-discipline") {\n    validateCustomDefinition(record.data);\n    if (!["engine1","engine2","engine3","engine4"].includes(String(record.engineId || ""))) throw new Error("INVALID_ENGINE");\n  }\n  if (collection === "Engines" && String(record.engineId || record.id).indexOf("custom-") === 0) {
    if (record.id !== record.engineId) throw new Error("INVALID_CUSTOM_DISCIPLINE");
    const definitions = [record.data || {}];
    if (record.data && record.data.draftDefinition) definitions.push(record.data.draftDefinition);
    definitions.forEach((data) => validateCustomDefinition(data));
  }
  if (collection === "Rules" || collection === "Mappings") {
    const data = record.data || {};
    if (collection === "Mappings" && record.parentId === "SPECIFIC_PREDICTIONS_DETAILED") {
      // Engine 1 and Engine 3 retain independent category/result payload IDs.
      const categories = new Set(["work", "money", "health", "love", "interest"]);
      const category = data.legacyCategory;
      const number = data.resultNumber;
      const expectedId = record.engineId + ":prediction:specific:" + category + ":" + number;
      const expectedPath = "SPECIFIC_PREDICTIONS_DETAILED." + category + "." + number;
      if (!["engine1", "engine3"].includes(record.engineId) ||
          data.lookupType !== "legacy-category-result" ||
          !categories.has(category) ||
          !Number.isInteger(number) || number < 1 || number > 9 ||
          data.predictionId !== expectedId ||
          data.legacySourcePath !== expectedPath ||
          data.adapterRequired !== true) {
        throw new Error("INVALID_SPECIFIC_PREDICTION_MAPPING");
      }
      return;
    }
    if (collection === "Mappings" && record.parentId === "OREGURAM_QUESTIONS") {
      const number = data.questionId;
      if (record.engineId !== "engine3" ||
          data.lookupType !== "legacy-question-id" ||
          !Number.isInteger(number) || number < 1 || number > 125 ||
          data.predictionId !== "engine3:question:" + number ||
          data.legacyQuestionId !== number ||
          data.adapterRequired !== true) {
        throw new Error("INVALID_OREGURAM_QUESTION_MAPPING");
      }
      return;
    }
    if (collection === "Rules" && (record.parentId === "AGE_CYCLE_PROFILE" || data.ruleType === "AGE_CYCLE_PROFILE")) {
      // AGE_CYCLE_PROFILE is an interpretation profile, not a conditional prediction rule.
      const profile = data.profile;
      if (!profile || !Number.isInteger(profile.support) || !Number.isInteger(profile.challenge) ||
          profile.support < 1 || profile.support > 3 || profile.challenge < 1 || profile.challenge > 3) {
        throw new Error("INVALID_AGE_CYCLE_PROFILE");
      }
      return;
    }
    if (!data.predictionId) throw new Error("PREDICTION_TARGET_REQUIRED");
    if (collection === "Rules") {
      if (!Array.isArray(data.conditions) || !data.conditions.length || data.conditions.length > 50) throw new Error("RULE_CONDITIONS_REQUIRED");
      data.conditions.forEach((condition) => {
        if (!condition || typeof condition.variable !== "string" || !condition.variable || !OPERATORS.has(condition.operator)) {
          throw new Error("INVALID_RULE_CONDITION");
        }
      });
    }
    if (data.logic && data.logic !== "AND" && data.logic !== "OR") throw new Error("INVALID_RULE_LOGIC");
    if (!data.slot && !data.feature && !data.category && !data.topic) throw new Error("MAPPING_SCOPE_REQUIRED");
  }
}

async function readPredictionRecords() {
  const pairs = await Promise.all([
    readCollection("Predictions"),
    readCollection("Engine3Predictions"),
    readCollection("Engine3AdminPredictions")
  ]);
  return pairs[0].records.concat(pairs[1].records, pairs[2].records);
}

function engine3StorageCollection(record) {
  return record && record.engineId === "engine3" && ENGINE3_ADMIN_PARENTS.has(record.parentId)
    ? "Engine3AdminPredictions" : "Engine3Predictions";
}

async function readStorageCollection(collection, id, record) {
  if (collection !== "Predictions") return { collection, current: await readCollection(collection) };
  if (record && record.engineId === "engine3") {
    const target = engine3StorageCollection(record);
    return { collection: target, current: await readCollection(target) };
  }
  const candidates = ["Predictions", "Engine3Predictions", "Engine3AdminPredictions"];
  for (const candidate of candidates) {
    const current = await readCollection(candidate);
    if (current.records.some((item) => item.id === id)) return { collection: candidate, current };
  }
  throw new Error("RECORD_NOT_FOUND");
}

async function list(collection, engineId) {
  const result = collection === "Predictions"
    ? { records: await readPredictionRecords() }
    : await readCollection(collection);
  let records = result.records;
  if (engineId) records = records.filter((record) => record.engineId === engineId);
  records.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || String(a.name || "").localeCompare(String(b.name || "")));
  return records.map((record) => {
    const copy = Object.assign({}, record);
    delete copy.history;
    return copy;
  });
}

async function save(collection, record, actor) {
  if (!record || typeof record !== "object" || Array.isArray(record) || JSON.stringify(record).length > 45000) throw new Error("INVALID_RECORD");
  const storageCollection = collection === "Predictions" && record.engineId === "engine3" ? engine3StorageCollection(record) : collection;
  const current = await readCollection(storageCollection);
  const index = current.records.findIndex((item) => item.id === record.id);
  const old = index >= 0 ? current.records[index] : null;
  const predictionCollections = new Set(["Predictions", "Engine4Predictions", "Engine3Predictions", "Engine3AdminPredictions"]);
  const saveInput = predictionCollections.has(collection)
    ? Object.assign({}, record, { status: "draft" })
    : record;
  const normalized = cleanRecord(saveInput, old, actor);
  validateRecord(collection, normalized);
  const next = current.records.slice();
  if (index >= 0) next[index] = normalized;
  else next.push(normalized);
  await preserveBeforeMutation(storageCollection, current, old, old ? "update" : "first-create");
  await writeCollection(storageCollection, current, next, (old ? "Update " : "Create ") + collection + " record " + normalized.id);
  const output = Object.assign({}, normalized);
  delete output.history;
  return output;
}

async function archive(collection, id, actor) {
  const resolved = await readStorageCollection(collection, id);
  const storageCollection = resolved.collection;
  const current = resolved.current;
  const index = current.records.findIndex((item) => item.id === id);
  if (index < 0) throw new Error("RECORD_NOT_FOUND");
  const next = current.records.slice();
  next[index] = cleanRecord(Object.assign({}, next[index], { status: "archived" }), next[index], actor);
  await preserveBeforeMutation(storageCollection, current, current.records[index], "archive");
  await writeCollection(storageCollection, current, next, "Archive " + collection + " record " + id);
  return { ok: true, id };
}

async function publish(collection, id, actor) {
  const resolved = await readStorageCollection(collection, id);
  const storageCollection = resolved.collection;
  const current = resolved.current;
  const index = current.records.findIndex((item) => item.id === id);
  if (index < 0) throw new Error("RECORD_NOT_FOUND");
  const target = current.records[index];
  // Archived records are retained for history/audit and must never be republished.
  if (target.status === "archived") throw new Error("ARCHIVED_RECORD_CANNOT_PUBLISH");
  if (collection === "Engines" && String(target.id || "").indexOf("custom-") === 0) validateRecord(collection, target);
  if (collection === "Rules" || collection === "Mappings") {
    const data = target.data || {};
    const isAgeCycleProfile = collection === "Rules" &&
      (target.parentId === "AGE_CYCLE_PROFILE" || data.ruleType === "AGE_CYCLE_PROFILE");
    if (!isAgeCycleProfile) {
      const predictions = await readPredictionRecords();
      const linked = predictions.find((item) => item.id === data.predictionId);
      if (!linked || linked.engineId !== target.engineId || linked.status !== "published") throw new Error("PUBLISHED_PREDICTION_REQUIRED");
    }
    validateRecord(collection, target);
  }
  const next = current.records.slice();
  next[index] = cleanRecord(Object.assign({}, target, { status: "published" }), target, actor);
  next[index].status = "published";
  await preserveBeforeMutation(storageCollection, current, target, "publish");
  await writeCollection(storageCollection, current, next, "Publish " + collection + " record " + id);
  const output = Object.assign({}, next[index]);
  delete output.history;
  return output;
}

async function history(collection, id) {
  const resolved = await readStorageCollection(collection, id);
  const current = resolved.current;
  const record = current.records.find((item) => item.id === id);
  if (!record) throw new Error("RECORD_NOT_FOUND");
  const archived = await readArchivedVersions(resolved.collection, id);
  return collectRecordVersions(record, archived);
}

async function rollback(collection, id, version, actor) {
  const resolved = await readStorageCollection(collection, id);
  const storageCollection = resolved.collection;
  const current = resolved.current;
  const index = current.records.findIndex((item) => item.id === id);
  if (index < 0) throw new Error("RECORD_NOT_FOUND");
  const target = current.records[index];
  const archived = await readArchivedVersions(storageCollection, id);
  const versions = collectRecordVersions(target, archived);
  let selected = versions.find((item) => Number(item.version) === Number(version));
  if (!selected) {
    const archivedRecord = await readArchivedVersion(storageCollection, id, version);
    if (archivedRecord) selected = { version: Number(version), record: archivedRecord };
  }
  if (!selected || !selected.record) throw new Error("VERSION_NOT_FOUND");

  const restored = Object.assign({}, selected.record, { id });
  delete restored.history;
  const wasPublished = restored.status === "published";
  const normalized = cleanRecord(restored, target, actor);
  validateRecord(collection, normalized);

  // Validate publication prerequisites before writing so rollback is atomic.
  if (wasPublished && (collection === "Rules" || collection === "Mappings")) {
    const data = normalized.data || {};
    const isAgeCycleProfile = collection === "Rules" &&
      (normalized.parentId === "AGE_CYCLE_PROFILE" || data.ruleType === "AGE_CYCLE_PROFILE");
    if (!isAgeCycleProfile) {
      const predictions = await readPredictionRecords();
      const linked = predictions.find((item) => item.id === data.predictionId);
      if (!linked || linked.engineId !== normalized.engineId || linked.status !== "published") {
        throw new Error("PUBLISHED_PREDICTION_REQUIRED");
      }
    }
  }
  if (wasPublished) normalized.status = "published";

  const next = current.records.slice();
  next[index] = normalized;
  await preserveBeforeMutation(storageCollection, current, target, "rollback");
  await writeCollection(storageCollection, current, next, "Rollback " + collection + " record " + id + " to version " + version);
  const output = Object.assign({}, normalized);
  delete output.history;
  return { record: output, rolledBackFrom: Number(version) };
}

async function runtime(includeDrafts) {
  const names = ["Engines", "Features", "Categories", "Topics", "Variables", "Predictions", "Engine4Predictions", "Rules", "Mappings"];
  const pairs = await Promise.all(names.map(async (name) => [name, await list(name)]));
  const output = Object.fromEntries(pairs);
  output.Engines = output.Engines
    .filter((item) => item.status === "active" || (String(item.id || "").indexOf("custom-") === 0 && item.status === "published"))
    .map((item) => {
      if (String(item.id || "").indexOf("custom-") !== 0 || !item.data || !item.data.draftDefinition) return item;
      const copy = Object.assign({}, item, { data: Object.assign({}, item.data) });
      delete copy.data.draftDefinition;
      return copy;
    });
  // Custom disciplines are exposed separately for the Main-page dynamic tab renderer.
  output.CustomDisciplines = output.Engines.filter((item) =>
    String(item.id || "").indexOf("custom-") === 0 && item.status === "published" &&
    item.data && item.data.kind === "custom-discipline"
  );
  output.Features = output.Features.filter((item) => item.status === "active" || item.status === "published");\n  output.CustomFeatures = output.Features.filter((item) =>\n    String(item.id || "").indexOf("feature-") === 0 && item.status === "published" &&\n    item.data && item.data.kind === "custom-discipline"\n  );
  output.Variables = output.Variables.filter((item) => item.status === "active");
  const activeEngines = new Set(output.Engines.map((item) => item.id));
  const enabledFeatures = {};
  output.Features.forEach((feature) => {
    if (!enabledFeatures[feature.engineId]) enabledFeatures[feature.engineId] = new Set();
    if (feature.data && feature.data.key) enabledFeatures[feature.engineId].add(feature.data.key);
  });
  ["Predictions", "Engine4Predictions", "Rules", "Mappings"].forEach((name) => {
    output[name] = output[name].filter((record) => {
      if (!activeEngines.has(record.engineId) || (record.status !== "published" && !(includeDrafts === true && record.status === "draft"))) return false;
      const data = record.data || {};
      const enabled = enabledFeatures[record.engineId] || new Set();
      if (data.feature && !enabled.has(data.feature)) return false;
      if (data.slot) {
        const parts = String(data.slot).split(".");
        if (parts[0] !== record.engineId) return false;
        const key = parts[1] || "default";
        if (key === "base") {
          if (!["natal", "asc", "rhd"].some((item) => enabled.has(item))) return false;
        } else if (!enabled.has(key)) return false;
      }
      return true;
    });
  });
  output.Predictions = output.Predictions.concat(output.Engine4Predictions);
  delete output.Engine4Predictions;
  output.Categories = output.Categories.filter((item) => item.status === "published" || item.status === "active");
  output.Topics = output.Topics.filter((item) => item.status === "published" || item.status === "active");
  return output;
}

module.exports = { COLLECTIONS, readCollection, list, save, archive, publish, history, rollback, runtime, config, validateRecord };
