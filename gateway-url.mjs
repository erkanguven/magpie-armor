import { readFileSync } from "node:fs";
import { join } from "node:path";

export const DEFAULT_GATEWAY_URL = "http://127.0.0.1:3425/v1";

function formatHost(value) {
  const host = String(value || "").trim();
  if (!host || host === "0.0.0.0" || host === "::" || host === "[::]" || host === "[::0]") return "127.0.0.1";
  return host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
}

export function gatewayURLFromAddr(addr) {
  const raw = String(addr || "").trim();
  if (!raw) return "";
  const source = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `http://${raw}`;
  let parsed;
  try { parsed = new URL(source); } catch { return ""; }
  if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname) return "";
  const path = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname.replace(/\/+$/, "") : "/v1";
  const port = parsed.port ? `:${parsed.port}` : "";
  return `${parsed.protocol}//${formatHost(parsed.hostname)}${port}${path}`;
}

function gatewayConfigPaths(home, env) {
  const paths = [];
  const seen = new Set();
  const add = (base, ...parts) => {
    const root = String(base || "").trim();
    if (!root) return;
    const file = join(root, ...parts);
    if (seen.has(file)) return;
    seen.add(file);
    paths.push(file);
  };
  // Magpie is started with a custom XDG_CONFIG_HOME by dsh-magpie. A normal
  // Magpie install keeps the file under $HOME/.config instead.
  add(env?.XDG_CONFIG_HOME, "magpie", "gateway.json");
  add(env?.MAGPIE_CONFIG_DIR, "gateway.json");
  add(home, ".config", "magpie", "gateway.json");
  return paths;
}

export function gatewayURLFromFile(home = process.env.HOME, env = process.env) {
  for (const file of gatewayConfigPaths(home, env)) {
    try {
      const payload = JSON.parse(readFileSync(file, "utf8"));
      const url = gatewayURLFromAddr(payload?.addr);
      if (url) return url;
    } catch {
      // Try the next candidate. The file can be absent during a first boot.
    }
  }
  return "";
}

// localGatewayURL is the local gateway address the plugin treats as its own:
// the configured file, else the address dsh-magpie passed before that file
// existed. Only local configuration counts here, not ARMOR_UPSTREAM_*.
export function localGatewayURL(home = process.env.HOME, env = process.env) {
  return gatewayURLFromFile(home, env)
    || gatewayURLFromAddr(env?.MAGPIE_ADDR)
    || DEFAULT_GATEWAY_URL;
}

export function resolveGatewayURL({ home = process.env.HOME, env = process.env } = {}) {
  const explicit = String(env.ARMOR_UPSTREAM_URL || "").trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  if (env.ARMOR_UPSTREAM_HOST || env.ARMOR_UPSTREAM_PORT) {
    const host = formatHost(env.ARMOR_UPSTREAM_HOST || "127.0.0.1");
    const port = String(env.ARMOR_UPSTREAM_PORT || "3425").trim();
    return `http://${host}:${port}/v1`;
  }
  const fromFile = gatewayURLFromFile(home, env);
  if (fromFile) return fromFile;
  // dsh-magpie also passes the current gateway address as MAGPIE_ADDR. Keep
  // it as a fallback for the first boot, before gateway.json is written.
  const magpieAddr = String(env.MAGPIE_ADDR || "").trim();
  if (magpieAddr) {
    const url = gatewayURLFromAddr(magpieAddr);
    if (url) return url;
  }
  return DEFAULT_GATEWAY_URL;
}

export function normalizeGatewayURL(value, fallback = DEFAULT_GATEWAY_URL) {
  const raw = String(value || "").trim().replace(/\/+$/, "");
  if (!raw) return fallback;
  try {
    const parsed = new URL(raw);
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) return fallback;
    return raw;
  } catch {
    return fallback;
  }
}
