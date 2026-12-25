// 带路页：整页跳到本机 3438 的 Armor 服务（页面 CSP 是 connect-src 'none'，不能 fetch 探测，只能整页跳）。
(async () => {
  let port = 3438;
  let service = "";
  let theme = null;
  try { theme = await window.magpie?.ready; } catch {}
  try {
    const s = window.magpie?.service;
    if (typeof s === "string" && s.trim()) {
      const trimmed = s.trim();
      if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
        let resolved = new URL(trimmed, location.href);
        const marker = "/_magpie/plugin/";
        const idx = location.pathname.indexOf(marker);
        if (idx > 0 && resolved.origin === location.origin && resolved.pathname.startsWith("/_magpie/service/")) {
          const mountPrefix = location.pathname.slice(0, idx);
          resolved = new URL(mountPrefix + resolved.pathname + resolved.search + resolved.hash, location.origin);
        }
        service = resolved.href;
      }
    }
  } catch {}
  try {
    const o = await window.magpie?.options?.get?.();
    const p0 = o && Number.isFinite(Number(o.servicePort ?? o.port)) && Number(o.servicePort ?? o.port) > 0 ? Number(o.servicePort ?? o.port) : 0;
    if (p0) port = p0;
  } catch {}
  const rawBase = service || `http://127.0.0.1:${port}`;
  let displayBase = rawBase.replace(/\/+$/, "");
  let targetUrl = displayBase + "/" + (theme ? "#theme=" + encodeURIComponent(JSON.stringify(theme)) : "");
  try {
    const target = new URL(rawBase);
    target.pathname = target.pathname.replace(/\/+$/, "") + "/";
    displayBase = (target.origin + target.pathname).replace(/\/+$/, "");
    if (theme) target.hash = "theme=" + encodeURIComponent(JSON.stringify(theme));
    targetUrl = target.href;
  } catch {}
  try {
    const said = document.getElementById("said");
    if (said) said.textContent = "Connecting to " + displayBase + " …";
  } catch {}
  let tries = 0;
  const go = () => { try { location.replace(targetUrl); } catch {} };
  go();
  // 宿主还没起好时，WebKit 会静默停在带路页；隔 1.5s 再跳，最多 20 次。
  const timer = setInterval(() => {
    tries += 1;
    if (tries > 20) { clearInterval(timer); return; }
    const said = document.getElementById("said");
    if (said) said.textContent = "Waiting for plugin host to start… (" + tries + "/20)";
    go();
  }, 1500);
})();
