import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { fixture, json } from "./fixture.mjs";

async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

test("model capabilities follow the upstream model catalog", async (t) => {
  const pageHome = mkdtempSync(join(tmpdir(), "armor-image-page-"));
  t.after(() => rmSync(pageHome, { recursive: true, force: true }));
  process.env.ARMOR_SERVICE_PORT = "0";
  process.env.ARMOR_REWRITE = "0";
  process.env.ARMOR_REWRITE_HOME = pageHome;

  const server = await fixture(t, json(200, {
    data: [
      {
        id: "asari/deepseek-v4.1-flash-1214",
        display_name: "DeepSeek V4.1 Flash 1214",
        context_length: 1048576,
        max_input_tokens: 1048576,
        max_output_tokens: 393216,
        reasoning: true,
        tool_call: true,
        modalities: { input: ["text", "image"], output: ["text"] },
        pricing: {
          prompt: "0.00000015",
          completion: "0.0000006",
          input_cache_read: "0.000000003",
        },
      },
      {
        id: "example/text-only",
        display_name: "Text only",
        context_length: 32000,
        max_output_tokens: 4096,
        modalities: { input: ["text"], output: ["text"] },
      },
      {
        id: "example/legacy-image",
        display_name: "Legacy image",
        context_length: 32000,
        max_output_tokens: 4096,
        image: true,
      },
      {
        id: "example/multimodal",
        display_name: "Multimodal",
        context_length: 32000,
        max_output_tokens: 4096,
        modalities: { input: ["text", "audio", "video", "pdf"], output: ["text", "image"] },
      },
      {
        id: "example/full-metadata",
        display_name: "Full metadata",
        context_length: 128000,
        max_input_tokens: 120000,
        max_output_tokens: 8192,
        reasoning: true,
        tool_call: false,
        temperature: false,
        attachment: true,
        free: true,
        rate: 0.25,
        rateWas: 0.5,
        max_context_window: 256000,
        modalities: { input: ["text", "image"], output: ["text", "image"] },
        supported_reasoning_levels: [{ effort: "low" }, { effort: "high" }],
        pricing: {
          prompt: "0.000001",
          completion: "0.000002",
          input_cache_read: "0.000000125",
        },
      },
      {
        id: "example/edge-fallback",
        display_name: "Edge fallback",
        context_length: 0,
        context_window: 128000,
        max_input_tokens: 64000,
        max_output_tokens: 0,
        max_tokens: 4096,
        max_context_window: 0,
        maxContext: 256000,
        modalities: { input: ["file"], output: ["file"] },
        pricing: { completion: "0.00000014" },
      },
    ],
  }));

  const { default: ArmorPlugin } = await import("../index.mjs");
  const servicePort = await freePort();
  const hook = await ArmorPlugin({}, { baseURL: server.baseURL, maxAttempts: 1, servicePort });
  const models = await hook.provider.models({});

  assert.equal(models["asari-deepseek-v4.1-flash-1214"].capabilities.input.image, true);
  assert.equal(models["example-text-only"].capabilities.input.image, false);
  assert.equal(models["example-legacy-image"].capabilities.input.image, true);
  assert.deepEqual(models["example-text-only"].capabilities.input, {
    text: true, image: false, audio: false, video: false, pdf: false,
  });
  assert.deepEqual(models["example-legacy-image"].capabilities.input, {
    text: true, image: true, audio: false, video: false, pdf: false,
  });
  assert.deepEqual(models["example-multimodal"].capabilities.input, {
    text: true, image: false, audio: true, video: true, pdf: true,
  });
  assert.deepEqual(models["example-multimodal"].capabilities.output, {
    text: true, image: true, audio: false, video: false, pdf: false,
  });
  assert.deepEqual(models["asari-deepseek-v4.1-flash-1214"].cost, {
    input: 0.15,
    output: 0.6,
    cache: { read: 0.003, write: 0 },
  });
  assert.equal(models["asari-deepseek-v4.1-flash-1214"].limit.input, 1048576);
  assert.equal(models["asari-deepseek-v4.1-flash-1214"].capabilities.toolcall, true);
  assert.deepEqual(models["example-text-only"].cost, {
    input: 0,
    output: 0,
    cache: { read: 0, write: 0 },
  });
  const full = models["example-full-metadata"];
  assert.deepEqual(full.limit, { context: 128000, input: 120000, output: 8192 });
  assert.equal(full.maxContext, 256000);
  assert.equal(full.free, true);
  assert.equal(full.rate, 0.25);
  assert.equal(full.rateWas, 0.5);
  assert.equal(full.temperature, false);
  assert.equal(full.capabilities.temperature, false);
  assert.equal(full.capabilities.toolcall, false);
  assert.equal(full.capabilities.attachment, true);
  assert.deepEqual(Object.keys(full.variants).sort(), ["high", "low"]);
  assert.deepEqual(full.capabilities.input, {
    text: true, image: true, audio: false, video: false, pdf: false,
  });
  assert.deepEqual(full.capabilities.output, {
    text: true, image: true, audio: false, video: false, pdf: false,
  });
  assert.deepEqual(full.cost, {
    input: 1,
    output: 2,
    cache: { read: 0.125, write: 0 },
  });
  const edge = models["example-edge-fallback"];
  assert.deepEqual(edge.limit, { context: 128000, input: 64000, output: 4096 });
  assert.equal(edge.maxContext, 256000);
  assert.deepEqual(edge.capabilities.input, {
    text: true, image: false, audio: false, video: false, pdf: false,
  });
  assert.deepEqual(edge.capabilities.output, {
    text: true, image: false, audio: false, video: false, pdf: false,
  });
  assert.deepEqual(edge.cost, {
    input: 0,
    output: 0.14,
    cache: { read: 0, write: 0 },
  });
});
