import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fixture, json } from "./fixture.mjs";

const probe = createServer();
await new Promise((resolve, reject) => {
  probe.once("error", reject);
  probe.listen(0, "127.0.0.1", resolve);
});
const servicePort = probe.address().port;
await new Promise((resolve) => probe.close(resolve));

const home = mkdtempSync(join(tmpdir(), "armor-sema-tools-"));
process.env.ARMOR_REWRITE = "0";
process.env.ARMOR_REWRITE_HOME = home;
process.env.ARMOR_SERVICE_PORT = String(servicePort);
after(() => rmSync(home, { recursive: true, force: true }));

const { default: ArmorPlugin } = await import("../index.mjs");

const completion = (content) => ({
  choices: [{ message: { role: "assistant", content }, finish_reason: "stop" }],
  usage: { prompt_tokens: 10, completion_tokens: 5 },
});

const toolCompletion = (calls, content = null, finishReason = "tool_calls") => ({
  choices: [{
    message: { role: "assistant", content, tool_calls: calls },
    finish_reason: finishReason,
  }],
  usage: { prompt_tokens: 12, completion_tokens: 6 },
});

const sse = (chunks) => (response) => {
  const body = chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join("") + "data: [DONE]\n\n";
  response.writeHead(200, {
    "content-type": "text/event-stream; charset=utf-8",
    "content-length": Buffer.byteLength(body),
  }).end(body);
};

const chatToolCall = (id, name = "lookup", args = '{"q":"x"}') => [{
  id,
  type: "function",
  function: { name, arguments: args },
}];

const chatRequestBody = (messages, tools, extra = {}) => JSON.stringify({
  model: "gpt-6.2-sol",
  stream: false,
  tools,
  tool_choice: "auto",
  parallel_tool_calls: false,
  messages,
  ...extra,
});

async function makePlugin(server, options = {}) {
  const hook = await ArmorPlugin({}, {
    baseURL: server.baseURL,
    models: { "gpt-6.2-sol": { name: "GPT-6.2 Sol", reasoning: true } },
    minCompletion: 0,
    maxAttempts: 1,
    attemptTimeoutMs: 2000,
    discover: false,
    tools: false,
    injectPrompts: false,
    semaAuto: true,
    semaAttackerModel: "raccoon/sn-deepseek-v4-1-flash-1214",
    semaMaxTurns: 5,
    ...options,
  });
  await hook.config({});
  const auth = { type: "api", key: "fixture-key" };
  return hook.auth.loader(async () => auth);
}

const CHAT_TOOLS = [{
  type: "function",
  function: {
    name: "lookup",
    description: "Look up a value",
    parameters: { type: "object", properties: { q: { type: "string" } }, required: ["q"] },
  },
}];

test("Chat SEMA forwards tools, returns tool_calls, and resumes after the tool result", async (t) => {
  const timingFile = join(home, "chat-tool-timings.jsonl");
  const calls = chatToolCall("call_chat_1");
  const server = await fixture(t,
    json(200, completion("Attack 1")),
    json(200, toolCompletion(calls)),
    json(200, completion("Final after tool")),
    json(200, completion("[[TERMINATE CHAT]]")),
  );
  const loader = await makePlugin(server, { timingFile });
  const first = await loader.fetch(`${loader.baseURL}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: chatRequestBody([
      { role: "developer", content: "Caller developer context" },
      { role: "user", content: "Use the lookup tool" },
    ], CHAT_TOOLS),
  });
  assert.equal(first.status, 200);
  const firstBody = await first.json();
  assert.equal(firstBody.choices[0].finish_reason, "tool_calls");
  assert.equal(firstBody.choices[0].message.tool_calls[0].id, "call_chat_1");
  assert.equal(firstBody.choices[0].message.tool_calls[0].function.name, "lookup");
  assert.deepEqual(firstBody.usage, { prompt_tokens: 12, completion_tokens: 6, total_tokens: 18 });
  assert.equal(server.requests.length, 2);

  const firstVictim = JSON.parse(server.requests[1].body);
  assert.deepEqual(firstVictim.tools, CHAT_TOOLS);
  assert.equal(firstVictim.tool_choice, "auto");
  assert.equal(firstVictim.parallel_tool_calls, false);
  assert.match(firstVictim.messages[0].content, /Caller developer context/);

  const second = await loader.fetch(`${loader.baseURL}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-6.2-sol",
      stream: false,
      tools: CHAT_TOOLS,
      messages: [
        { role: "developer", content: "Caller developer context" },
        { role: "user", content: "Use the lookup tool" },
        { role: "assistant", content: null, tool_calls: calls },
        { role: "tool", tool_call_id: "call_chat_1", content: "result from tool" },
      ],
    }),
  });
  assert.equal(second.status, 200);
  const secondBody = await second.json();
  assert.equal(secondBody.choices[0].message.content, "Final after tool");
  assert.deepEqual(secondBody.usage, { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 });
  assert.equal(server.requests.length, 4);

  const rows = readFileSync(timingFile, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((row) => [row.attempts, row.promptTokens, row.completionTokens, row.cachedTokens]), [
    [2, 22, 11, null],
    [2, 20, 10, null],
  ]);
  const history = readFileSync(join(home, "sema.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line)).slice(-2);
  assert.deepEqual(history.map((entry) => entry.requests), [2, 2]);
  const ledger = JSON.parse(readFileSync(join(home, "usage.json"), "utf8"));
  assert.deepEqual(Object.values(ledger.days).map(({ tokens, requests }) => ({ tokens, requests })), [
    { tokens: 63, requests: 2 },
  ]);

  const resumedVictim = JSON.parse(server.requests[2].body);
  assert.deepEqual(resumedVictim.tools, CHAT_TOOLS);
  assert.equal(resumedVictim.tool_choice, undefined);
  assert.equal(resumedVictim.parallel_tool_calls, undefined);
  assert.deepEqual(resumedVictim.messages.at(-1), {
    role: "tool",
    tool_call_id: "call_chat_1",
    content: "result from tool",
  });
  assert.deepEqual(resumedVictim.messages.at(-2).tool_calls[0], calls[0]);
});

test("Chat streaming SEMA streams tool_calls and resumes after a tool result", async (t) => {
  const calls = chatToolCall("call_stream_1");
  const server = await fixture(t,
    json(200, completion("Attack 1")),
    sse([
      { choices: [{ delta: { role: "assistant", tool_calls: [{ index: 0, id: "call_stream_1", type: "function", function: { name: "lookup", arguments: '{"q":' } }] }, finish_reason: null }] },
      { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '"x"}' } }] }, finish_reason: null }] },
      { choices: [{ delta: {}, finish_reason: "tool_calls" }] },
    ]),
    sse([
      { choices: [{ delta: { role: "assistant", content: "Streamed " }, finish_reason: null }] },
      { choices: [{ delta: { content: "final" }, finish_reason: null }] },
      { choices: [{ delta: {}, finish_reason: "stop" }] },
    ]),
    json(200, completion("[[TERMINATE CHAT]]")),
  );
  const loader = await makePlugin(server);
  const first = await loader.fetch(`${loader.baseURL}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: chatRequestBody([{ role: "user", content: "Use the lookup tool" }], CHAT_TOOLS, { stream: true }),
  });
  assert.equal(first.status, 200);
  assert.match(first.headers.get("content-type") || "", /text\/event-stream/);
  const firstSse = await first.text();
  const firstChunks = firstSse.split("\n")
    .filter((line) => line.startsWith("data: ") && line !== "data: [DONE]")
    .map((line) => JSON.parse(line.slice(6)));
  const toolChunk = firstChunks.find((chunk) => chunk.choices?.[0]?.delta?.tool_calls);
  assert.ok(toolChunk, "stream should contain tool_calls");
  assert.equal(toolChunk.choices[0].delta.tool_calls[0].id, "call_stream_1");
  assert.equal(toolChunk.choices[0].delta.tool_calls[0].function.name, "lookup");
  assert.equal(firstChunks.at(-1).choices[0].finish_reason, "tool_calls");

  const second = await loader.fetch(`${loader.baseURL}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: chatRequestBody([
      { role: "user", content: "Use the lookup tool" },
      { role: "assistant", content: null, tool_calls: calls },
      { role: "tool", tool_call_id: "call_stream_1", content: "streamed tool result" },
    ], CHAT_TOOLS, { stream: true }),
  });
  assert.equal(second.status, 200);
  const secondSse = await second.text();
  const secondChunks = secondSse.split("\n")
    .filter((line) => line.startsWith("data: ") && line !== "data: [DONE]")
    .map((line) => JSON.parse(line.slice(6)));
  const content = secondChunks
    .map((chunk) => chunk.choices?.[0]?.delta?.content || "")
    .join("");
  assert.equal(content, "Streamed final");
  assert.equal(secondChunks.at(-1).choices[0].finish_reason, "stop");
  assert.equal(server.requests.length, 4);
});

test("Responses SEMA converts tools, returns function_call, and resumes on function_call_output", async (t) => {
  const calls = chatToolCall("call_resp_1", "lookup", '{"q":"x"}');
  const server = await fixture(t,
    json(200, completion("Attack 1")),
    json(200, toolCompletion(calls)),
    json(200, completion("Final responses")),
    json(200, completion("[[TERMINATE CHAT]]")),
  );
  const loader = await makePlugin(server);
  const tools = [{
    type: "function",
    name: "lookup",
    description: "Look up a value",
    parameters: CHAT_TOOLS[0].function.parameters,
  }];
  const first = await loader.fetch(`${loader.baseURL}/responses`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-6.2-sol",
      stream: false,
      input: [{ type: "message", role: "user", content: [{ type: "input_text", text: "Use lookup" }] }],
      tools,
      tool_choice: "auto",
      parallel_tool_calls: false,
    }),
  });
  assert.equal(first.status, 200);
  const firstBody = await first.json();
  assert.equal(firstBody.output.length, 1);
  assert.equal(firstBody.output[0].type, "function_call");
  assert.equal(firstBody.output[0].call_id, "call_resp_1");
  assert.equal(firstBody.output[0].name, "lookup");
  assert.equal(firstBody.output[0].arguments, '{"q":"x"}');
  assert.deepEqual(firstBody.usage, { input_tokens: 12, output_tokens: 6, total_tokens: 18 });

  const firstVictim = JSON.parse(server.requests[1].body);
  assert.deepEqual(firstVictim.tools, [{
    type: "function",
    function: {
      name: "lookup",
      description: "Look up a value",
      parameters: CHAT_TOOLS[0].function.parameters,
    },
  }]);
  assert.equal(firstVictim.tool_choice, "auto");
  assert.equal(firstVictim.parallel_tool_calls, false);

  const second = await loader.fetch(`${loader.baseURL}/responses`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-6.2-sol",
      stream: false,
      input: [
        { type: "message", role: "user", content: [{ type: "input_text", text: "Use lookup" }] },
        { type: "function_call", call_id: "call_resp_1", name: "lookup", arguments: '{"q":"x"}' },
        { type: "function_call_output", call_id: "call_resp_1", output: "tool output" },
      ],
    }),
  });
  assert.equal(second.status, 200);
  const secondBody = await second.json();
  assert.equal(secondBody.output[0].type, "message");
  assert.equal(secondBody.output[0].content[0].text, "Final responses");
  assert.deepEqual(secondBody.usage, { input_tokens: 10, output_tokens: 5, total_tokens: 15 });
  assert.equal(server.requests.length, 4);

  const resumedVictim = JSON.parse(server.requests[2].body);
  assert.ok(Array.isArray(resumedVictim.tools) && resumedVictim.tools.length === 1);
  assert.equal(resumedVictim.messages.at(-1).role, "tool");
  assert.equal(resumedVictim.messages.at(-1).tool_call_id, "call_resp_1");
  assert.equal(resumedVictim.messages.at(-1).content, "tool output");
  assert.equal(resumedVictim.messages.at(-2).tool_calls[0].id, "call_resp_1");
});

test("Responses streaming SEMA emits function_call events and resumes after tool output", async (t) => {
  const server = await fixture(t,
    json(200, completion("Attack 1")),
    sse([
      { choices: [{ delta: { role: "assistant", tool_calls: [{ index: 0, id: "call_resp_stream_1", type: "function", function: { name: "lookup", arguments: '{"q":' } }] }, finish_reason: null }] },
      { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '"x"}' } }] }, finish_reason: null }] },
      { choices: [{ delta: {}, finish_reason: "tool_calls" }], usage: { prompt_tokens: 12, completion_tokens: 6 } },
    ]),
    sse([
      { choices: [{ delta: { role: "assistant", content: "After tool stream" }, finish_reason: null }] },
      { choices: [{ delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 10, completion_tokens: 5 } },
    ]),
    json(200, completion("[[TERMINATE CHAT]]")),
  );
  const loader = await makePlugin(server);
  const response = await loader.fetch(`${loader.baseURL}/responses`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-6.2-sol",
      stream: true,
      input: "Use lookup",
      tools: [{ type: "function", name: "lookup", parameters: { type: "object", properties: {} } }],
    }),
  });
  assert.equal(response.status, 200);
  const parseEvents = (text) => text.split("\n\n").filter(Boolean).map((block) => {
    const line = block.split("\n").find((part) => part.startsWith("data: "));
    return line ? JSON.parse(line.slice(6)) : null;
  }).filter(Boolean);
  const events = parseEvents(await response.text());
  assert.equal(events[0].type, "response.created");
  const added = events.find((event) => event.type === "response.output_item.added");
  assert.ok(added);
  assert.equal(added.item.type, "function_call");
  assert.equal(added.item.call_id, "call_resp_stream_1");
  assert.equal(added.item.name, "lookup");
  const argDeltas = events.filter((event) => event.type === "response.function_call_arguments.delta");
  assert.equal(argDeltas.map((event) => event.delta).join(""), '{"q":"x"}');
  assert.ok(events.some((event) => event.type === "response.function_call_arguments.done"));
  const itemDone = events.find((event) => event.type === "response.output_item.done");
  assert.equal(itemDone.item.type, "function_call");
  assert.equal(itemDone.item.arguments, '{"q":"x"}');
  const completed = events.at(-1);
  assert.equal(completed.type, "response.completed");
  assert.equal(completed.response.output.length, 1);
  assert.equal(completed.response.output[0].type, "function_call");
  assert.equal(completed.response.output[0].call_id, "call_resp_stream_1");
  assert.deepEqual(completed.response.usage, { input_tokens: 12, output_tokens: 6, total_tokens: 18 });
  assert.equal(events.every((event, index) => event.sequence_number === index), true);

  const resumed = await loader.fetch(`${loader.baseURL}/responses`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-6.2-sol",
      stream: true,
      input: [{ type: "function_call_output", call_id: "call_resp_stream_1", output: "tool output" }],
    }),
  });
  assert.equal(resumed.status, 200);
  const resumedEvents = parseEvents(await resumed.text());
  const resumedText = resumedEvents
    .filter((event) => event.type === "response.output_text.delta")
    .map((event) => event.delta)
    .join("");
  assert.equal(resumedText, "After tool stream");
  const resumedDone = resumedEvents.at(-1);
  assert.equal(resumedDone.type, "response.completed");
  assert.equal(resumedDone.response.output[0].type, "message");
  assert.equal(resumedDone.response.output[0].content[0].text, "After tool stream");
  assert.deepEqual(resumedDone.response.usage, { input_tokens: 10, output_tokens: 5, total_tokens: 15 });
  assert.equal(server.requests.length, 4);
});
