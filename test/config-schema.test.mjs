import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_FALLBACK_MODELS,
  DEFAULTS,
  CONFIG_KEYS,
  BOOL_KEYS,
  PAGE_CHOICES,
  normalizeConfig,
  publicConfigOf,
  applyConfigPatch,
} from "../config-schema.mjs";

test("defaults and exported constants", () => {
  assert.deepEqual(DEFAULTS, {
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
    claudeModels: [],
    fallbackModels: [...DEFAULT_FALLBACK_MODELS],
    pageCatalogTtl: 15,
  });
  assert.equal(Object.isFrozen(DEFAULTS), true);
  assert.deepEqual([...CONFIG_KEYS].sort(), [...Object.keys(DEFAULTS)].sort());
  assert.equal(CONFIG_KEYS.length, 14);
  assert.equal(BOOL_KEYS.length, 8);
  assert.deepEqual([...PAGE_CHOICES.pageCatalogTtl], [0, 15, 60, 300]);
  assert.deepEqual([...PAGE_CHOICES.logRetentionDays], [0, 1, 7, 30]);
  assert.equal(CONFIG_KEYS.some((key) => /^sema/i.test(key)), false);
  assert.equal(Object.keys(DEFAULTS).some((key) => /^sema/i.test(key)), false);
});

test("normalizeConfig returns defaults copy for non-objects and arrays", () => {
  for (const raw of [null, undefined, 1, "x", true, []]) {
    const out = normalizeConfig(raw);
    assert.deepEqual(out, { ...DEFAULTS, claudeModels: [] });
    assert.notEqual(out, DEFAULTS);
    out.claudeModels.push("changed");
    out.fallbackModels.push("changed");
    assert.deepEqual(DEFAULTS.claudeModels, []);
    assert.deepEqual(DEFAULTS.fallbackModels, [...DEFAULT_FALLBACK_MODELS]);
  }
});

test("normalizeConfig drops legacy SEMA fields and accepts valid known fields", () => {
  const out = normalizeConfig({
    extra: "keep",
    semaAuto: true,
    semaModelRegex: "gpt",
    semaMaxTurns: 50,
    semaAttackerModel: "custom/model",
    fastFirstByte: false,
    showReasoning: true,
    bestOfN: true,
    normalize: false,
    incognito: true,
    dedupeConcurrent: true,
    logRetentionDays: 30,
    dailyTokenLimit: 1e12,
    budgetEnforce: true,
    claudeModels: ["a", "a", " b ", "", "c"],
    fallbackModels: ["  a ", "a", "", "b", null, "c", "d"],
    pageCatalogTtl: 300,
  });
  assert.equal(out.extra, "keep");
  assert.equal(out.fastFirstByte, false);
  assert.equal(out.showReasoning, true);
  assert.equal(out.bestOfN, true);
  assert.equal(out.normalize, false);
  assert.equal(out.incognito, true);
  assert.equal(out.dedupeConcurrent, true);
  assert.equal(out.logRetentionDays, 30);
  assert.equal(out.dailyTokenLimit, 1e12);
  assert.equal(out.budgetEnforce, true);
  assert.deepEqual(out.claudeModels, ["a", "b", "c"]);
  assert.deepEqual(out.fallbackModels, ["a", "b", "c", "d"]);
  assert.equal(out.pageCatalogTtl, 300);
  for (const key of ["semaAuto", "semaModelRegex", "semaMaxTurns", "semaAttackerModel"]) {
    assert.equal(Object.hasOwn(out, key), false);
  }
});

test("normalizeConfig falls back on invalid known fields", () => {
  const out = normalizeConfig({
    fastFirstByte: "yes",
    logRetentionDays: 2,
    dailyTokenLimit: -1,
    claudeModels: "not-array",
    fallbackModels: "not-array",
    pageCatalogTtl: 10,
  });
  assert.equal(out.fastFirstByte, DEFAULTS.fastFirstByte);
  assert.equal(out.logRetentionDays, DEFAULTS.logRetentionDays);
  assert.equal(out.dailyTokenLimit, DEFAULTS.dailyTokenLimit);
  assert.deepEqual(out.claudeModels, []);
  assert.deepEqual(out.fallbackModels, [...DEFAULT_FALLBACK_MODELS]);
  assert.equal(out.pageCatalogTtl, DEFAULTS.pageCatalogTtl);

  assert.equal(normalizeConfig({ dailyTokenLimit: 1e12 + 1 }).dailyTokenLimit, 0);
  assert.equal(normalizeConfig({ dailyTokenLimit: 1.5 }).dailyTokenLimit, 0);
});

test("claudeModels dedupe and cap", () => {
  const many = Array.from({ length: 246 }, (_, i) => `m${i}`);
  many.push("m0", "", "   ");
  const out = normalizeConfig({ claudeModels: many });
  assert.equal(out.claudeModels.length, 200);
  assert.equal(out.claudeModels[0], "m0");
  assert.equal(out.claudeModels[199], "m199");

  const out2 = applyConfigPatch({}, { claudeModels: [1, 1, "2", "2", "", null] });
  assert.equal(out2.claudeModels.length, 3);
  assert.equal(out2.claudeModels[0], "1");
  assert.equal(out2.claudeModels[1], "2");
  assert.equal(out2.claudeModels[2], "null");
});

test("publicConfigOf only returns config keys and copies arrays", () => {
  const config = normalizeConfig({ extra: "hidden", claudeModels: ["a"], fastFirstByte: false, semaAuto: true });
  config.unknown = "x";
  const pub = publicConfigOf(config);
  assert.deepEqual(Object.keys(pub).sort(), [...CONFIG_KEYS].sort());
  assert.equal(pub.unknown, undefined);
  assert.equal(pub.extra, undefined);
  assert.equal(pub.semaAuto, undefined);
  assert.equal(pub.fastFirstByte, false);
  assert.deepEqual(pub.claudeModels, ["a"]);
  assert.notEqual(pub.claudeModels, config.claudeModels);
  pub.claudeModels.push("b");
  assert.deepEqual(config.claudeModels, ["a"]);
});

test("normalized arrays do not share references with DEFAULTS or input", () => {
  const a = normalizeConfig({});
  const b = normalizeConfig({});
  a.claudeModels.push("x");
  assert.deepEqual(b.claudeModels, []);
  assert.deepEqual(DEFAULTS.claudeModels, []);

  const input = ["z"];
  const c = normalizeConfig({ claudeModels: input });
  assert.notEqual(c.claudeModels, input);
  c.claudeModels.push("y");
  assert.deepEqual(input, ["z"]);
});

test("applyConfigPatch rejects non-plain patch objects", () => {
  for (const patch of [null, undefined, [], "x", 1, true, new Date()]) {
    assert.throws(() => applyConfigPatch({}, patch), { message: "invalid config" });
  }
});

test("applyConfigPatch strictly validates known fields", () => {
  const base = normalizeConfig({ extra: "base-extra", fastFirstByte: false });

  assert.throws(() => applyConfigPatch(base, { fastFirstByte: 1 }), { message: "invalid fastFirstByte" });
  assert.throws(() => applyConfigPatch(base, { budgetEnforce: "true" }), { message: "invalid budgetEnforce" });
  assert.throws(() => applyConfigPatch(base, { pageCatalogTtl: 30 }), { message: "invalid pageCatalogTtl" });
  assert.throws(() => applyConfigPatch(base, { logRetentionDays: "7" }), { message: "invalid logRetentionDays" });
  assert.throws(() => applyConfigPatch(base, { dailyTokenLimit: -1 }), { message: "invalid dailyTokenLimit" });
  assert.throws(() => applyConfigPatch(base, { dailyTokenLimit: 1e12 + 1 }), { message: "invalid dailyTokenLimit" });
  assert.throws(() => applyConfigPatch(base, { dailyTokenLimit: 1.5 }), { message: "invalid dailyTokenLimit" });
  assert.throws(() => applyConfigPatch(base, { dailyTokenLimit: "0" }), { message: "invalid dailyTokenLimit" });
  assert.throws(() => applyConfigPatch(base, { claudeModels: "x" }), { message: "invalid claudeModels" });
  assert.throws(() => applyConfigPatch(base, { claudeModels: null }), { message: "invalid claudeModels" });
  assert.equal(applyConfigPatch(base, { semaAuto: true }).semaAuto, undefined);

  // valid boundary values
  assert.equal(applyConfigPatch(base, { dailyTokenLimit: 0 }).dailyTokenLimit, 0);
  assert.equal(applyConfigPatch(base, { dailyTokenLimit: 1e12 }).dailyTokenLimit, 1e12);
  assert.equal(applyConfigPatch(base, { pageCatalogTtl: 0 }).pageCatalogTtl, 0);
  assert.equal(applyConfigPatch(base, { logRetentionDays: 1 }).logRetentionDays, 1);
});

test("applyConfigPatch merges, ignores unknown patch fields, preserves base unknown fields, does not mutate inputs", () => {
  const base = { extra: "base-extra", fastFirstByte: false, claudeModels: ["base"] };
  const baseSnapshot = { ...base, claudeModels: [...base.claudeModels] };
  const patch = { fastFirstByte: true, claudeModels: ["x", "x", "y"], unknownPatch: "ignored", semaAuto: true };
  const patchSnapshot = { ...patch, claudeModels: [...patch.claudeModels] };

  const out = applyConfigPatch(base, patch);
  assert.equal(out.extra, "base-extra");
  assert.equal(out.unknownPatch, undefined);
  assert.equal(out.fastFirstByte, true);
  assert.equal(out.semaAuto, undefined);
  assert.deepEqual(out.claudeModels, ["x", "y"]);
  assert.deepEqual(base, baseSnapshot);
  assert.deepEqual(patch, patchSnapshot);
  assert.notEqual(out, base);
  assert.notEqual(out.claudeModels, patch.claudeModels);

  // base is normalized before patch
  const out2 = applyConfigPatch({ semaMaxTurns: 999, semaAuto: "bad" }, {});
  assert.equal(out2.semaMaxTurns, undefined);
  assert.equal(out2.semaAuto, undefined);
});

test("fallbackModels defaults, dedupe, cap and invalid handling", () => {
  assert.deepEqual(normalizeConfig({}).fallbackModels, ["pojia/gpt-6.2-astra", "pojia/gpt-5.6-luna"]);
  assert.deepEqual(normalizeConfig({ fallbackModels: [] }).fallbackModels, []);
  const out = applyConfigPatch({}, { fallbackModels: ["  m1 ", "m1", "m2", "", null, "m3", "m4", "m5"] });
  assert.deepEqual(out.fallbackModels, ["m1", "m2", "m3", "m4"]);
  assert.throws(() => applyConfigPatch({}, { fallbackModels: "bad" }), { message: "invalid fallbackModels" });
});

test("gptChainModels defaults to all, supports explicit lists and rejects invalid types", () => {
  assert.equal(normalizeConfig({}).gptChainEnabled, true);
  assert.equal(normalizeConfig({}).gptChainModels, null);
  assert.equal(normalizeConfig({ gptChainEnabled: false }).gptChainEnabled, false);
  assert.equal(normalizeConfig({ gptChainModels: null }).gptChainModels, null);
  const out = applyConfigPatch({}, { gptChainModels: ["  pojia-gpt-6.2-astra ", "pojia-gpt-6.2-astra", "", null, "kiro-gpt-5.6-luna"] });
  assert.deepEqual(out.gptChainModels, ["pojia-gpt-6.2-astra", "kiro-gpt-5.6-luna"]);
  assert.deepEqual(applyConfigPatch(out, { gptChainModels: [] }).gptChainModels, []);
  assert.equal(applyConfigPatch(out, { gptChainModels: null }).gptChainModels, null);
  assert.throws(() => applyConfigPatch({}, { gptChainModels: "bad" }), { message: "invalid gptChainModels" });
  assert.throws(() => applyConfigPatch({}, { gptChainEnabled: "yes" }), { message: "invalid gptChainEnabled" });
});
