import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

test("plugin discovers the gateway through XDG_CONFIG_HOME when HOME has no config", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "armor-xdg-plugin-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const xdg = join(root, "config");
  mkdirSync(join(xdg, "magpie"), { recursive: true });

  const gateway = await fixture(t, json(200, {
    data: [{ id: "example/xdg-model", display_name: "XDG model" }],
  }));
  writeFileSync(join(xdg, "magpie", "gateway.json"), JSON.stringify({ addr: new URL(gateway.baseURL).host }));

  delete process.env.ARMOR_UPSTREAM_URL;
  delete process.env.ARMOR_UPSTREAM_HOST;
  delete process.env.ARMOR_UPSTREAM_PORT;
  process.env.HOME = join(root, "home");
  process.env.XDG_CONFIG_HOME = xdg;
  process.env.ARMOR_SERVICE_PORT = "0";
  process.env.ARMOR_REWRITE = "0";
  process.env.ARMOR_REWRITE_HOME = join(root, "page");

  const { default: ArmorPlugin } = await import("../index.mjs");
  const hook = await ArmorPlugin({}, { maxAttempts: 1, servicePort: await freePort() });
  const models = await hook.provider.models({});
  assert.ok(models["example-xdg-model"]);
});
