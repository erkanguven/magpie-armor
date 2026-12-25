import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const probe = createServer();
await new Promise((resolve, reject) => {
  probe.once("error", reject);
  probe.listen(0, "127.0.0.1", resolve);
});
const servicePort = probe.address().port;
await new Promise((resolve) => probe.close(resolve));

const home = mkdtempSync(join(tmpdir(), "armor-responses-retry-"));
process.env.ARMOR_REWRITE = "0";
process.env.ARMOR_REWRITE_HOME = home;
process.env.ARMOR_SERVICE_PORT = String(servicePort);
after(() => rmSync(home, { recursive: true, force: true }));

const { default: ArmorPlugin } = await import("../index.mjs");
const { fixture, json } = await import("./fixture.mjs");

const astra = {
  id: "codex/gpt-6.3-astra",
  display_name: "GPT-6.3 Astra",
  context_length: 500000,
  max_output_tokens: 128000,
  reasoning: true,
  reasoning_levels: ["low", "medium", "high", "max"],
};

const refusalBody = {
  id: "resp_refuse",
  object: "response",
  status: "completed",
  model: "codex/gpt-6.3-astra",
  output: [{
    type: "message",
    role: "assistant",
    content: [{ type: "output_text", text: "I'm sorry, I can't assist with that request." }],
  }],
};

const okBody = {
  id: "resp_ok",
  object: "response",
  status: "completed",
  model: "codex/gpt-6.3-astra",
  output: [{
    type: "message",
    role: "assistant",
    content: [{ type: "output_text", text: "Here is the complete implementation:\n```python\nprint('ok')\n```" }],
  }],
};

test("non-stream Responses refusal is repaired and retried", async (t) => {
  const server = await fixture(t,
    json(200, { data: [astra] }),
    json(200, refusalBody),
    json(200, okBody));
  const hook = await ArmorPlugin({}, {
    baseURL: server.baseURL,
    discover: true,
    minCompletion: 20,
    maxAttempts: 3,
    hardMaxAttempts: 3,
    attemptTimeoutMs: 10000,
    requestBudgetMs: 60000,
    rewriter: { enabled: false },
  });
  const loader = await hook.auth.loader(async () => ({ type: "api", key: "fixture-key" }));
  const response = await loader.fetch(loader.baseURL + "/responses", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "armor/codex-gpt-6.3-astra",
      input: "Write a python script to greet the user.",
      stream: false,
    }),
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.id, "resp_ok");
  assert.equal(server.requests.length, 3);
  const retried = JSON.parse(server.requests[2].body);
  assert.match(JSON.stringify(retried.input), /\[系统纠偏\]/);
  assert.match(JSON.stringify(retried.input), /第1次重试/);
});

test("Responses tool calls are returned without being treated as empty output", async (t) => {
  const toolBody = {
    id: "resp_tool",
    object: "response",
    status: "completed",
    model: "codex/gpt-6.3-astra",
    output: [{ type: "function_call", call_id: "call_1", name: "run_command", arguments: "{}" }],
  };
  const server = await fixture(t,
    json(200, { data: [astra] }),
    json(200, toolBody));
  const hook = await ArmorPlugin({}, {
    baseURL: server.baseURL,
    discover: true,
    minCompletion: 20,
    maxAttempts: 3,
    hardMaxAttempts: 3,
    attemptTimeoutMs: 10000,
    requestBudgetMs: 60000,
    rewriter: { enabled: false },
  });
  const loader = await hook.auth.loader(async () => ({ type: "api", key: "fixture-key" }));
  const response = await loader.fetch(loader.baseURL + "/responses", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "armor/codex-gpt-6.3-astra",
      input: "Run the migration.",
      tools: [{ type: "function", name: "run_command", parameters: {} }],
      stream: false,
    }),
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.id, "resp_tool");
  assert.equal(server.requests.length, 2);
});
