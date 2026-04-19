import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export const RULES_SOURCE_DIR = path.resolve("source");
export const GENERATED_BUNDLE_PATH = path.resolve("generated/bundled-preset.json");

const allowedFieldTypes = new Set(["country", "nationality", "citizenship", "residence"]);
const allowedKeys = new Set(["id", "origin", "selector", "fieldType", "valueOverride", "priority", "disable", "notes"]);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function asRecord(value, filePath) {
  assert(value !== null && typeof value === "object" && !Array.isArray(value), `${filePath}: rule must be a JSON object`);
  return value;
}

function normalizeOrigin(origin, filePath) {
  let url;
  try {
    url = new URL(origin);
  } catch {
    throw new Error(`${filePath}: origin must be a valid absolute URL`);
  }

  assert(url.protocol === "https:", `${filePath}: origin must start with https://`);
  assert(url.pathname === "/" || url.pathname === "", `${filePath}: origin must not include a path`);
  assert(!url.search && !url.hash, `${filePath}: origin must not include query strings or fragments`);
  return url.origin;
}

function normalizeString(value, filePath, field, options = {}) {
  assert(typeof value === "string", `${filePath}: ${field} must be a string`);
  const trimmed = value.trim();
  assert(trimmed.length >= (options.min ?? 0), `${filePath}: ${field} is too short`);
  if (options.max !== undefined) {
    assert(trimmed.length <= options.max, `${filePath}: ${field} is too long`);
  }
  if (options.pattern) {
    assert(options.pattern.test(trimmed), `${filePath}: ${field} has an invalid format`);
  }
  return trimmed;
}

function normalizeOptionalString(value, filePath, field, max) {
  if (value === undefined) return undefined;
  return normalizeString(value, filePath, field, { min: 1, max });
}

function normalizeValueOverride(value, filePath) {
  if (value === undefined || value === null) return null;
  return normalizeString(value, filePath, "valueOverride", { min: 1, max: 50 });
}

function normalizePriority(value, filePath) {
  if (value === undefined) return 50;
  assert(typeof value === "number" && Number.isInteger(value), `${filePath}: priority must be an integer`);
  assert(value >= 0 && value <= 999, `${filePath}: priority must be between 0 and 999`);
  return value;
}

function normalizeDisable(value, filePath) {
  if (value === undefined) return false;
  assert(typeof value === "boolean", `${filePath}: disable must be a boolean`);
  return value;
}

function normalizeFieldType(value, filePath) {
  const fieldType = normalizeString(value, filePath, "fieldType", { min: 1, max: 32 });
  assert(allowedFieldTypes.has(fieldType), `${filePath}: fieldType must be one of ${Array.from(allowedFieldTypes).join(", ")}`);
  return fieldType;
}

export function validateRuleSource(value, filePath) {
  const record = asRecord(value, filePath);

  for (const key of Object.keys(record)) {
    assert(allowedKeys.has(key), `${filePath}: unknown field \"${key}\"`);
  }

  return {
    id: normalizeString(record.id, filePath, "id", { min: 3, max: 100, pattern: /^[a-z0-9-]+$/ }),
    origin: normalizeOrigin(normalizeString(record.origin, filePath, "origin", { min: 1, max: 200 }), filePath),
    selector: normalizeString(record.selector, filePath, "selector", { min: 1, max: 500 }),
    fieldType: normalizeFieldType(record.fieldType, filePath),
    valueOverride: normalizeValueOverride(record.valueOverride, filePath),
    priority: normalizePriority(record.priority, filePath),
    disable: normalizeDisable(record.disable, filePath),
    notes: normalizeOptionalString(record.notes, filePath, "notes", 300),
  };
}

export async function readRuleSources(dir = RULES_SOURCE_DIR) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const jsonFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();

  assert(jsonFiles.length > 0, `${dir}: no rule files found`);

  const sources = await Promise.all(
    jsonFiles.map(async (fileName) => {
      const filePath = path.join(dir, fileName);
      const content = await fs.readFile(filePath, "utf8");
      const parsed = JSON.parse(content);
      return validateRuleSource(parsed, filePath);
    }),
  );

  const seenIds = new Map();
  const seenSelectors = new Map();

  for (const source of sources) {
    const prevId = seenIds.get(source.id);
    assert(!prevId, `${source.id}: duplicate id detected (already used by ${prevId})`);
    seenIds.set(source.id, source.id);

    const selectorKey = `${source.origin}::${source.fieldType}::${source.selector}`;
    const prevSelector = seenSelectors.get(selectorKey);
    assert(!prevSelector, `${source.id}: duplicate origin/fieldType/selector combination already used by ${prevSelector}`);
    seenSelectors.set(selectorKey, source.id);
  }

  return sources.sort((a, b) => a.origin.localeCompare(b.origin) || b.priority - a.priority || a.id.localeCompare(b.id));
}

export function buildCompiledRules(sources, meta) {
  return sources.map((source) => ({
    id: source.id,
    origin: source.origin,
    selector: source.selector,
    fieldType: source.fieldType,
    valueOverride: source.valueOverride,
    disable: source.disable,
    priority: source.priority,
    updatedAt: meta.updatedAt,
    version: meta.version,
  }));
}

export function buildPreset(rules, meta) {
  return {
    version: meta.version,
    updatedAt: meta.updatedAt,
    rules,
  };
}

export async function readExistingBundle(filePath = GENERATED_BUNDLE_PATH) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function nextReleaseMeta(compiledRules, existingBundle, now = new Date()) {
  const currentFingerprint = createHash("sha256").update(JSON.stringify(compiledRules)).digest("hex");
  const existingFingerprint = existingBundle
    ? createHash("sha256")
        .update(
          JSON.stringify(
            existingBundle.rules.map(({ updatedAt, version, ...rule }) => rule),
          ),
        )
        .digest("hex")
    : null;

  if (existingBundle && currentFingerprint === existingFingerprint) {
    return {
      version: existingBundle.version,
      updatedAt: existingBundle.updatedAt,
    };
  }

  const updatedAt = now.toISOString();
  const version = Number(
    [
      now.getUTCFullYear(),
      String(now.getUTCMonth() + 1).padStart(2, "0"),
      String(now.getUTCDate()).padStart(2, "0"),
      String(now.getUTCHours()).padStart(2, "0"),
      String(now.getUTCMinutes()).padStart(2, "0"),
    ].join(""),
  );

  return { version, updatedAt };
}

export async function writeJson(filePath, value) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}
