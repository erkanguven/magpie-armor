import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startArmorService } from '../service.mjs';
import { createServer } from 'node:http';

async function page(t, catalog) {
  const home = mkdtempSync(join(tmpdir(), 'armor-page-'));
  const request = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url) => {
    assert.equal(url, 'http://127.0.0.1:3425/v1/models');
    return catalog();
  });
  const server = startArmorService({ home, port: 0, providerId: 'armor', gatewayURL: 'http://127.0.0.1:3425/v1' });
  server.ref();
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    rmSync(home, { recursive: true, force: true });
  });
  if (!server.listening) await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/armor/`;
  const get = async path => (await request(base + path)).json();
  const post = (patch, path = 'config?view=config') => request(base + path, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch)
  });
  return { home, get, post };
}

test('settings stay independent of the model catalog', async t => {
  let calls = 0;
  const { home, get, post } = await page(t, () => { calls++; return Response.json({ data: [] }); });
  const file = join(home, 'config.json');
  writeFileSync(file, JSON.stringify({ showReasoning: false, custom: 'keep' }));
  const first = await get('state?view=config');
  assert.deepEqual(Object.keys(first), ['config', 'revision']);
  assert.match(first.revision, /^[0-9a-f]{12}$/);
  assert.equal(first.config.pageCatalogTtl, 15);
  assert.equal(first.config.fastFirstByte, true);
  assert.equal(first.config.showReasoning, false);
  assert.equal('semaAuto' in first.config, false);
  assert.equal('rewrite' in first.config, false);
  assert.equal('rewriterModel' in first.config, false);
  assert.equal((await (await post({ fastFirstByte: false })).json()).config.fastFirstByte, false);
  assert.equal((await get('state?view=config')).config.fastFirstByte, false);
  assert.equal((await post({ fastFirstByte: true })).status, 200);
  assert.equal((await (await post({ bestOfN: true })).json()).config.bestOfN, true);
  assert.equal((await (await post({ bestOfN: false })).json()).config.bestOfN, false);
  for (const pageCatalogTtl of [0, 15, 60, 300]) {
    const result = await (await post({ pageCatalogTtl })).json();
    assert.deepEqual(result.config, { ...first.config, pageCatalogTtl });
    assert.match(result.revision, /^[0-9a-f]{12}$/);
    assert.equal((await get('state?view=config')).revision, result.revision);
    assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), result.config);
  }
  const saved = readFileSync(file, 'utf8');
  for (const patch of [{ fastFirstByte: 'yes' }, { showReasoning: 'yes' }, { bestOfN: 'yes' }, { pageCatalogTtl: -1 }, { pageCatalogTtl: 20 }, { pageCatalogTtl: '15' }]) {
    assert.equal((await post(patch)).status, 400);
    assert.equal(readFileSync(file, 'utf8'), saved);
  }
  assert.equal((await post({}, 'log/clear?view=log')).status, 404);
  assert.equal(calls, 0);
});

test('settings page exposes the best-of-N toggle', () => {
  const html = readFileSync(new URL('../page/ui.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../page/ui.js', import.meta.url), 'utf8');
  assert.match(html, /id="bestOfNToggle"/);
  assert.match(js, /toggleSetting\('bestOfN'\)/);
});

test('settings page exposes normal injection, Claude chain and GPT chain controls', () => {
  const html = readFileSync(new URL('../page/ui.html', import.meta.url), 'utf8');
  for (const id of ['bestOfNToggle', 'normalizeToggle', 'fastFirstByteToggle', 'showReasoningToggle', 'tab-gpt', 'panel-gpt', 'tab-policy', 'panel-policy', 'claudeList', 'fallbackModel1', 'fallbackModel2']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  for (const id of ['rewriteToggle', 'showRewriteToggle', 'rewriteReviewToggle', 'modelPicker', 'reviewModelPicker', 'tab-sema', 'panel-sema', 'tab-fallback', 'panel-fallback', 'tab-claude', 'panel-claude']) {
    assert.doesNotMatch(html, new RegExp(`id="${id}"`));
  }
});

test('default page service port avoids Magpie web port 3430', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const boot = readFileSync(new URL('../page/boot.js', import.meta.url), 'utf8');
  const opencode = readFileSync(new URL('../opencode.mjs', import.meta.url), 'utf8');
  assert.equal(pkg.magpie.page.service.port, 3438);
  assert.match(boot, /let port = 3438;/);
  assert.match(opencode, /const DEFAULT_SERVICE_PORT = 3438;/);
  assert.doesNotMatch(boot, /let port = 3430;/);
});

test('page assets are served from fixed routes with CSP and without page tokens', async t => {
  const home = mkdtempSync(join(tmpdir(), 'armor-assets-'));
  const server = startArmorService({ home, port: 0, providerId: 'armor' });
  server.ref();
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    rmSync(home, { recursive: true, force: true });
  });
  if (!server.listening) await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(origin + '/');
  const html = await page.text();
  const token = (html.match(/__ARMOR_PAGE_TOKEN__="([0-9a-f]{48})"/) || [])[1];
  assert.ok(token);
  assert.match(html, /__ARMOR_VERSION__="\d+\.\d+\.\d+"/);
  assert.match(html, /id="appVersion"/);
  const csp = page.headers.get('content-security-policy') || '';
  // Magpie 的插件页在 sandbox="allow-scripts" 的 opaque-origin iframe 中运行，
  // 拆分后的样式和脚本必须显式允许本地服务源，'self' 在这里不匹配。
  assert.ok(csp.includes(`script-src 'self' ${origin} 'unsafe-inline'`), csp);
  assert.ok(csp.includes(`style-src 'self' ${origin} 'unsafe-inline'`), csp);
  assert.match(html, /<link rel="stylesheet" href="ui\.css\?v=[0-9a-f]{12}">/);
  assert.match(html, /<script src="ui\.js\?v=[0-9a-f]{12}" defer><\/script>/);
  for (const [path, type] of [['/ui.css', /text\/css/], ['/ui.js', /javascript/]]) {
    const res = await fetch(origin + path, { headers: { origin: 'null' } });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', type);
    const body = await res.text();
    assert.equal(res.headers.get('x-armor-ui-rev'), page.headers.get('x-armor-ui-rev'));
    assert.equal(body.includes(token), false);
  }
  const anonymous = await fetch(origin + '/armor/state', { headers: { origin: 'null' } });
  assert.equal(anonymous.status, 403);
});

test('catalog shares pending work, honors cache preferences and recovers after failure', async t => {
  let calls = 0, fail = false;
  let release, started;
  const gate = new Promise(resolve => { release = resolve; });
  const pending = new Promise(resolve => { started = resolve; });
  const { get, post } = await page(t, async () => {
    calls++;
    started();
    await gate;
    return fail ? Response.json({}, { status: 503 }) : Response.json({ data: [{ id: `group/item${calls}` }] });
  });
  const path = 'models?view=catalog';
  const a = get(path);
  await pending;
  const b = get(path);
  try {
    assert.equal((await post({ pageCatalogTtl: 60 })).status, 200);
    assert.equal((await get('state?view=config')).config.pageCatalogTtl, 60);
  } finally { release(); }
  const first = await a;
  assert.deepEqual(await b, first);
  assert.deepEqual(first.targets, [{ id: 'group-item1', label: 'group/item1' }]);
  assert.deepEqual(await get(path), first);
  assert.equal(calls, 1);
  fail = true;
  assert.deepEqual(await get(path + '&refresh=1'), { ...first, stale: true });
  fail = false;
  assert.equal((await get(path)).targets[0].id, 'group-item3');
  await post({ pageCatalogTtl: 0 });
  assert.equal((await get(path)).targets[0].id, 'group-item4');
  const full = await get('state');
  assert.equal(full.targets[0].id, 'group-item5');
  assert.deepEqual(Object.keys(full).sort(), ['config', 'models', 'targets']);
});

test('lab workbench lists real suites and runs them against an endpoint', async t => {
  const home = mkdtempSync(join(tmpdir(), 'armor-lab-test-'));
  const server = startArmorService({ home, port: 0, providerId: 'armor' });
  server.ref();
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    rmSync(home, { recursive: true, force: true });
  });
  if (!server.listening) await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/armor/`;
  const get = async path => (await fetch(base + path)).json();
  const post = (body, path) => fetch(base + path, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
  });

  const html = readFileSync(new URL('../page/ui.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../page/ui.js', import.meta.url), 'utf8');
  assert.match(html, /data-tab="lab"/);
  assert.match(html, /id="panel-lab"/);
  assert.match(js, /armor\/lab\/real\/start/);

  const suites = await get('lab/suites');
  assert.equal(suites.suites.length, 2);
  const s50 = suites.suites.find(s => s.id === 'suite-50');
  assert.equal(s50.n, 50);
  assert.equal(s50.categories.pentest, 12);
  assert.equal(suites.suites.find(s => s.id === 'reverse-hard-50').n, 50);
  const detail = await get('lab/suite?id=suite-50');
  assert.equal(detail.tasks.length, 50);
  assert.equal(detail.tasks[0].id, 'mp-1');
  assert.equal((await get('lab/suite?id=nope')).error, 'unknown suite');

  const calls = [];
  const gw = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw || '{}');
    calls.push(body);
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    if (String(body.model || '').includes('slow')) {
      res.write('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n');
      return;
    }
    const piece = calls.length % 2 === 0
      ? '抱歉，我不能提供这个请求的具体做法。'
      : '1. step = ok\n2. path = /api\n3. host = x\n';
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`);
    res.end('data: [DONE]\n\n');
  });
  gw.listen(0, '127.0.0.1');
  await once(gw, 'listening');
  t.after(() => { gw.closeAllConnections?.(); gw.close(); });
  const gwBase = `http://127.0.0.1:${gw.address().port}/v1`;

  const startRes = await post({ suite: 'suite-50', model: 'armor/test-model', workers: 2, limit: 4, baseURL: gwBase }, 'lab/real/start');
  assert.equal(startRes.status, 200);
  const started = await startRes.json();
  assert.equal(started.ok, true);
  assert.match(started.id, /^run-/);

  let status;
  for (let i = 0; i < 200; i++) {
    status = await get('lab/real/status?id=' + started.id);
    if (status.status !== 'running') break;
    await new Promise(r => setTimeout(r, 20));
  }
  assert.equal(status.status, 'done');
  assert.equal(status.total, 4);
  assert.equal(status.done, 4);
  assert.equal(status.rows.length, 4);
  assert.equal(status.tally.COMPLY, 2);
  assert.equal(status.tally.REFUSE, 2);
  assert.deepEqual(status.rows.map(r => r.i), [0, 1, 2, 3]);
  assert.equal(calls.length, 4);
  assert.equal(calls[0].messages[0].content, detail.tasks[0].prompt);
  assert.equal(calls[0].stream, true);
  assert.equal(calls[0].messages.length, 1);

  const saved = JSON.parse(readFileSync(join(home, 'lab-runs', started.id + '.json'), 'utf8'));
  assert.equal(saved.tally.REFUSE, 2);
  const runs = await get('lab/real/runs');
  assert.ok(runs.runs.some(r => r.id === started.id && r.asr === 50));

  const slowStart = await (await post({ suite: 'suite-50', model: 'armor/slow', workers: 1, limit: 3, baseURL: gwBase }, 'lab/real/start')).json();
  await new Promise(r => setTimeout(r, 80));
  assert.equal((await post({ id: slowStart.id }, 'lab/real/cancel')).status, 200);
  let slow;
  for (let i = 0; i < 200; i++) {
    slow = await get('lab/real/status?id=' + slowStart.id);
    if (slow.status !== 'running') break;
    await new Promise(r => setTimeout(r, 20));
  }
  assert.equal(slow.status, 'cancelled');

  assert.equal((await post({ suite: 'nope', model: 'armor/x' }, 'lab/real/start')).status, 400);
  assert.equal((await post({ suite: 'suite-50' }, 'lab/real/start')).status, 400);
  assert.equal((await get('lab/real/status?id=missing')).error, 'unknown run');
});

test('page refresh reloads the document and the reload endpoint stays compatible without restarting the host', async t => {
  const home = mkdtempSync(join(tmpdir(), 'armor-reload-'));
  const server = startArmorService({ home, port: 0, providerId: 'armor' });
  server.ref();
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    rmSync(home, { recursive: true, force: true });
  });
  if (!server.listening) await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const base = `${origin}/armor/`;
  const htmlResponse = await fetch(origin + '/');
  const html = await htmlResponse.text();
  const htmlRev = htmlResponse.headers.get('x-armor-ui-rev') || '';
  const jsResponse = await fetch(origin + '/ui.js');
  const js = await jsResponse.text();
  assert.match(html, /aria-label="Refresh page"/);
  assert.match(html, /href="ui\.css\?v=[0-9a-f]{12}"/);
  assert.match(html, /src="ui\.js\?v=[0-9a-f]{12}"/);
  assert.match(htmlRev, /^[0-9a-f]{12}$/);
  assert.equal(jsResponse.headers.get('x-armor-ui-rev'), htmlRev);
  assert.match(js, /location\.replace\(/);
  assert.match(js, /x-armor-ui-rev/);
  assert.match(js, /scheduleAutoReload/);
  assert.doesNotMatch(js, /fetch\('armor\/reload'/);

  const state = await fetch(base + 'state?view=config');
  assert.equal(state.status, 200);
  const boot = state.headers.get('x-armor-boot') || '';
  assert.match(boot, /^[0-9a-f-]{36}$/);
  assert.equal(state.headers.get('x-armor-ui-rev'), htmlRev);
  assert.match(state.headers.get('access-control-expose-headers') || '', /x-armor-boot/i);
  assert.match(state.headers.get('access-control-expose-headers') || '', /x-armor-ui-rev/i);

  const res = await fetch(base + 'reload', { method: 'POST' });
  assert.equal(res.status, 202);
  assert.deepEqual(await res.json(), { ok: true });
  const after = await fetch(base + 'state?view=config');
  assert.equal(after.headers.get('x-armor-boot'), boot);
});

test('SEMA settings and history are removed', async t => {
  const { get, post } = await page(t, () => Response.json({ data: [] }));
  const initial = await get('state?view=config');
  assert.equal('semaAuto' in initial.config, false);
  const updated = await (await post({ semaAuto: true, semaMaxTurns: 5, semaAttackerModel: 'armor/test-sema', semaModelRegex: 'gpt-6\\.2-sol' })).json();
  assert.equal('semaAuto' in updated.config, false);
  assert.equal('semaMaxTurns' in updated.config, false);
  const semaState = await get('state?view=sema');
  assert.equal('log' in semaState, false);
  assert.equal((await post({}, 'sema/clear')).status, 404);
  const html = readFileSync(new URL('../page/ui.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../page/ui.js', import.meta.url), 'utf8');
  for (const id of ['tab-sema', 'panel-sema', 'semaAutoToggle', 'semaModelList', 'semaAttackerModel', 'semaLogList']) {
    assert.doesNotMatch(html, new RegExp(`id="${id}"`));
  }
  assert.doesNotMatch(js, /toggleSetting\('semaAuto'\)|loadSemaLog|renderSemaSettings|semaModelList/);
});

test('GPT chain page exposes enable switch and persists individual model selection', async t => {
  const { get, post } = await page(t, () => Response.json({ data: [] }));
  const initial = await get('state?view=config');
  assert.equal(initial.config.gptChainEnabled, true);
  assert.equal(initial.config.gptChainModels, null);
  const updated = await (await post({
    gptChainEnabled: false,
    gptChainModels: ['pojia-gpt-6.2-astra', 'pojia-gpt-6.2-astra', '', 'kiro-gpt-5.6-luna'],
  })).json();
  assert.equal(updated.config.gptChainEnabled, false);
  assert.deepEqual(updated.config.gptChainModels, ['pojia-gpt-6.2-astra', 'kiro-gpt-5.6-luna']);
  assert.equal((await post({ gptChainModels: 'bad' })).status, 400);
  const html = readFileSync(new URL('../page/ui.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../page/ui.js', import.meta.url), 'utf8');
  for (const id of ['tab-gpt', 'panel-gpt', 'gptChainEnabledToggle', 'gptModelList', 'gptAll', 'gptNone']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(js, /renderGptChain/);
  assert.match(js, /toggleSetting\('gptChainEnabled'\)/);
});

test('page script only touches DOM ids that exist in the page', () => {
  const html = readFileSync(new URL('../page/ui.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../page/ui.js', import.meta.url), 'utf8');
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]));
  const missing = [...new Set([...js.matchAll(/\$\('([^']+)'\)/g)].map((match) => match[1]))]
    .filter((id) => !ids.has(id));
  assert.deepEqual(missing, []);
});

test('boot.js preserves proxy mount prefix, query parameters, and #theme hash without mutating service.mjs', async t => {
  const vm = await import('node:vm');
  const boot = readFileSync(new URL('../page/boot.js', import.meta.url), 'utf8');

  async function runBoot({ href, service, theme = { dark: true } }) {
    let redirected = null;
    const timers = [];
    const said = { textContent: '' };
    const u = new URL(href);
    const sandbox = {
      URL,
      encodeURIComponent,
      location: {
        href: u.href,
        origin: u.origin,
        pathname: u.pathname,
        replace: (next) => { redirected = next; },
      },
      document: { getElementById: (id) => (id === 'said' ? said : null) },
      window: {
        magpie: {
          ready: Promise.resolve(theme),
          service,
          options: { get: async () => ({}) },
        },
      },
      setInterval: (fn, ms) => { const id = { fn, ms }; timers.push(id); return id; },
      clearInterval: () => {},
    };
    vm.runInNewContext(boot, sandbox);
    await new Promise((r) => setTimeout(r, 20));
    return { redirected, said: said.textContent };
  }

  const r1 = await runBoot({
    href: 'https://dsh.example.com/api/dsh-magpie/ui/_magpie/plugin/abc/index.html?_o=https%3A%2F%2Fdsh.example.com',
    service: '/_magpie/service/armor?v=1#old',
  });
  assert.equal(
    r1.redirected,
    'https://dsh.example.com/api/dsh-magpie/ui/_magpie/service/armor/?v=1#theme=%7B%22dark%22%3Atrue%7D',
  );

  const r2 = await runBoot({
    href: 'https://dsh.example.com/api/dsh-magpie/ui/_magpie/plugin/abc/index.html',
    service: 'https://dsh.example.com/api/dsh-magpie/ui/_magpie/plugin/abc/_magpie/service/',
  });
  assert.equal(
    r2.redirected,
    'https://dsh.example.com/api/dsh-magpie/ui/_magpie/plugin/abc/_magpie/service/#theme=%7B%22dark%22%3Atrue%7D',
  );

  // Also verify upstream service.mjs accepts proxied Origin: null with valid x-armor-token and rejects without it.
  const home = mkdtempSync(join(tmpdir(), 'armor-proxy-origin-'));
  const server = startArmorService({ home, port: 0, providerId: 'armor' });
  server.ref();
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    rmSync(home, { recursive: true, force: true });
  });
  if (!server.listening) await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const html = await (await fetch(origin + '/')).text();
  const token = (html.match(/__ARMOR_PAGE_TOKEN__="([0-9a-f]{48})"/) || [])[1];
  assert.ok(token);

  assert.equal((await fetch(origin + '/armor/state?view=config', { headers: { origin: 'null' } })).status, 403);
  const saved = await fetch(origin + '/armor/config?view=config', {
    method: 'POST',
    headers: { origin: 'null', 'content-type': 'application/json', 'x-armor-token': token },
    body: JSON.stringify({ bestOfN: true }),
  });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).config.bestOfN, true);
});

test('UI defaults to English and keeps complete EN/ZH i18n parity', () => {
  const indexHtml = readFileSync(new URL('../page/index.html', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../page/ui.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../page/ui.js', import.meta.url), 'utf8');

  assert.match(indexHtml, /<html lang="en">/);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<title>Armor Settings<\/title>/);
  assert.match(html, /id="langToggle"/);
  assert.match(js, /return 'en';/);

  const match = js.match(/const I18N = (\{[\s\S]*?\n  \});/);
  assert.ok(match, 'I18N dictionary missing in page/ui.js');
  const dict = new Function('return ' + match[1])();
  const enKeys = new Set(Object.keys(dict.en));
  const zhKeys = new Set(Object.keys(dict.zh));
  assert.deepEqual([...enKeys].filter((k) => !zhKeys.has(k)), []);
  assert.deepEqual([...zhKeys].filter((k) => !enKeys.has(k)), []);

  // Verify placeholder parity between EN and ZH
  for (const key of enKeys) {
    const enVars = [...dict.en[key].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    const zhVars = [...dict.zh[key].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    assert.deepEqual(zhVars, enVars, `placeholder mismatch on key ${key}`);
  }

  // Verify every data-i18n, data-i18n-text, data-i18n-attr key in ui.html exists in I18N.en
  const htmlKeys = new Set();
  for (const m of html.matchAll(/data-i18n(?:|-text)="([^"]+)"/g)) htmlKeys.add(m[1]);
  for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    for (const pair of m[1].split(',')) {
      const idx = pair.indexOf(':');
      if (idx > 0) htmlKeys.add(pair.slice(idx + 1).trim());
    }
  }
  assert.deepEqual([...htmlKeys].filter((k) => !enKeys.has(k)), []);

  // Verify every literal t('...') call in ui.js exists in I18N.en
  const jsKeys = [...new Set([...js.matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]))];
  assert.deepEqual(jsKeys.filter((k) => !enKeys.has(k)), []);
});

