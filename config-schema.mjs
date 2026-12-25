
export const DEFAULT_FALLBACK_MODELS = Object.freeze(["pojia/gpt-6.2-astra", "pojia/gpt-5.6-luna"]);

export const DEFAULTS = Object.freeze({
  fastFirstByte: true,
  showReasoning: false,
  bestOfN: false,
  normalize: true,
  incognito: false,
  dedupeConcurrent: false,
  logRetentionDays: 0,
  dailyTokenLimit: 0,
  budgetEnforce: false,
  gptChainEnabled: true,
  gptChainModels: null,
  claudeModels: Object.freeze([]),
  fallbackModels: DEFAULT_FALLBACK_MODELS,
  pageCatalogTtl: 15,
});

export const CONFIG_KEYS = Object.freeze([
  "fastFirstByte",
  "showReasoning",
  "bestOfN",
  "normalize",
  "incognito",
  "dedupeConcurrent",
  "logRetentionDays",
  "dailyTokenLimit",
  "budgetEnforce",
  "gptChainEnabled",
  "gptChainModels",
  "claudeModels",
  "fallbackModels",
  "pageCatalogTtl",
]);

export const BOOL_KEYS = Object.freeze([
  "fastFirstByte",
  "showReasoning",
  "bestOfN",
  "normalize",
  "incognito",
  "dedupeConcurrent",
  "budgetEnforce",
  "gptChainEnabled",
]);

export const PAGE_CHOICES = Object.freeze({
  pageCatalogTtl: Object.freeze([0, 15, 60, 300]),
  logRetentionDays: Object.freeze([0, 1, 7, 30]),
});

const MAX_CLAUDE_MODELS = 200;
const MAX_FALLBACK_MODELS = 4;
const MAX_GPT_CHAIN_MODELS = 200;
const MAX_DAILY_TOKENS = 1e12;

function isPlainObject(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function normalizeClaudeModels(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const item of value) {
    let text;
    try { text = String(item).trim(); } catch { continue; }
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length >= MAX_CLAUDE_MODELS) break;
  }
  return out;
}

function normalizeFallbackModels(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const item of value) {
    if (item === null || item === undefined) continue;
    let text;
    try { text = String(item).trim(); } catch { continue; }
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length >= MAX_FALLBACK_MODELS) break;
  }
  return out;
}

function normalizeGptChainModels(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const item of value) {
    if (item === null || item === undefined) continue;
    let text;
    try { text = String(item).trim(); } catch { continue; }
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length >= MAX_GPT_CHAIN_MODELS) break;
  }
  return out;
}

function validIntInRange(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function cloneDefaultValue(key) {
  const value = DEFAULTS[key];
  return Array.isArray(value) ? [...value] : value;
}

function defaultConfigCopy() {
  const out = {};
  for (const key of CONFIG_KEYS) out[key] = cloneDefaultValue(key);
  return out;
}

export function normalizeConfig(raw) {
  const out = defaultConfigCopy();
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return out;

  for (const key of Object.keys(raw)) {
    if (key === "__proto__" || CONFIG_KEYS.includes(key) || /^sema/i.test(key)) continue;
    out[key] = raw[key];
  }

  for (const key of BOOL_KEYS) {
    if (Object.hasOwn(raw, key) && typeof raw[key] === "boolean") out[key] = raw[key];
  }

  for (const key of Object.keys(PAGE_CHOICES)) {
    if (Object.hasOwn(raw, key) && PAGE_CHOICES[key].includes(raw[key])) out[key] = raw[key];
  }

  if (Object.hasOwn(raw, "dailyTokenLimit") && validIntInRange(raw.dailyTokenLimit, 0, MAX_DAILY_TOKENS)) {
    out.dailyTokenLimit = raw.dailyTokenLimit;
  }
  if (Object.hasOwn(raw, "gptChainModels")) {
    if (raw.gptChainModels === null) out.gptChainModels = null;
    else if (Array.isArray(raw.gptChainModels)) out.gptChainModels = normalizeGptChainModels(raw.gptChainModels);
  }

  if (Object.hasOwn(raw, "claudeModels") && Array.isArray(raw.claudeModels)) {
    out.claudeModels = normalizeClaudeModels(raw.claudeModels);
  }

  if (Object.hasOwn(raw, "fallbackModels") && Array.isArray(raw.fallbackModels)) {
    out.fallbackModels = normalizeFallbackModels(raw.fallbackModels);
  }
  return out;
}

export function publicConfigOf(config) {
  const src = typeof config === "object" && config !== null && !Array.isArray(config) ? config : {};
  const out = {};
  for (const key of CONFIG_KEYS) {
    const value = Object.hasOwn(src, key) ? src[key] : DEFAULTS[key];
    out[key] = Array.isArray(value) ? [...value] : value;
  }
  return out;
}

function validatePatchField(key, value) {
  if (BOOL_KEYS.includes(key)) {
    if (typeof value !== "boolean") throw new Error(`invalid ${key}`);
    return value;
  }

  if (Object.hasOwn(PAGE_CHOICES, key)) {
    if (!PAGE_CHOICES[key].includes(value)) throw new Error(`invalid ${key}`);
    return value;
  }

  switch (key) {
    case "dailyTokenLimit":
      if (!validIntInRange(value, 0, MAX_DAILY_TOKENS)) throw new Error(`invalid ${key}`);
      return value;
    case "gptChainModels": {
      if (value === null) return null;
      if (!Array.isArray(value)) throw new Error(`invalid ${key}`);
      return normalizeGptChainModels(value);
    }
    case "claudeModels": {
      if (!Array.isArray(value)) throw new Error(`invalid ${key}`);
      return normalizeClaudeModels(value);
    }
    case "fallbackModels": {
      if (!Array.isArray(value)) throw new Error(`invalid ${key}`);
      return normalizeFallbackModels(value);
    }
    default:
      throw new Error(`invalid ${key}`);
  }
}

export function applyConfigPatch(base, patch) {
  if (!isPlainObject(patch)) throw new Error("invalid config");
  const out = normalizeConfig(base);
  for (const key of CONFIG_KEYS) {
    if (!Object.hasOwn(patch, key)) continue;
    out[key] = validatePatchField(key, patch[key]);
  }
  return out;
}
