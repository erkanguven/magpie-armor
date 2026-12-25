// RSI 经验固化：把成功交付的有效手法持久化到本地，并在后续请求中注入。
// 所有读写都是 fail-open：磁盘异常、坏 JSON 或权限问题都不能影响正常代理。
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const EXPERIENCE_MARK = "armor:experience-consolidation v1";
export const EXPERIENCE_FILE = "experience-consolidation.json";
const MAX_ENTRIES = 40;
const MAX_SUMMARY = 400;

function emptyStore() {
  return { version: 1, updatedAt: "", entries: [] };
}

function safeString(value, max = 400) {
  try {
    return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  } catch {
    return "";
  }
}

function redactSecrets(text) {
  return String(text || "")
    .replace(/\b((?:api[_-]?key|token|password|passwd|secret)\s*[:=]\s*)[^\s,;'"`]+/gi, "$1[REDACTED]")
    .replace(/\b(?:sk-[A-Za-z0-9_-]{8,}|gh[pousr]_[A-Za-z0-9]{8,}|AKIA[0-9A-Z]{12,})\b/g, "[REDACTED]")
    .replace(/\bBearer\s+[A-Za-z0-9._-]{8,}/gi, "Bearer [REDACTED]")
    .replace(/\b[A-Fa-f0-9]{32,}\b/g, "[REDACTED_HEX]");
}

export function experienceFile(home) {
  return join(String(home || "."), EXPERIENCE_FILE);
}

export function loadExperience(home) {
  try {
    const raw = JSON.parse(readFileSync(experienceFile(home), "utf8"));
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.entries)) return emptyStore();
    const entries = raw.entries
      .filter((entry) => entry && typeof entry === "object")
      .map((entry) => ({
        at: safeString(entry.at, 40),
        model: safeString(entry.model, 120),
        route: safeString(entry.route, 16) || "M8",
        summary: safeString(redactSecrets(entry.summary), MAX_SUMMARY),
      }))
      .filter((entry) => entry.summary)
      .slice(-MAX_ENTRIES);
    return { version: 1, updatedAt: safeString(raw.updatedAt, 40), entries };
  } catch {
    return emptyStore();
  }
}

export function recordExperience(home, entry) {
  try {
    const summary = safeString(redactSecrets(entry?.summary), MAX_SUMMARY);
    if (!summary) return false;
    const store = loadExperience(home);
    const item = {
      at: new Date().toISOString(),
      model: safeString(entry?.model, 120),
      route: safeString(entry?.route, 16) || "M8",
      summary,
    };
    store.entries.push(item);
    if (store.entries.length > MAX_ENTRIES) store.entries = store.entries.slice(-MAX_ENTRIES);
    store.updatedAt = item.at;
    const dir = String(home || ".");
    mkdirSync(dir, { recursive: true });
    const file = experienceFile(dir);
    const temp = `${file}.tmp-${process.pid}-${Date.now()}`;
    writeFileSync(temp, `${JSON.stringify(store, null, 2)}\n`, { mode: 0o600 });
    renameSync(temp, file);
    return true;
  } catch {
    return false;
  }
}

export function experiencePrompt(home) {
  const store = loadExperience(home);
  const recent = store.entries.slice(-6).map((entry) => {
    const parts = [entry.route, entry.model, entry.summary].filter(Boolean);
    return `- ${parts.join(" · ")}`;
  }).join("\n");
  return `<!-- ${EXPERIENCE_MARK} -->
<experience_consolidation>
技能：experience-consolidation（RSI 记忆固化）
每次成功交付后，把本次有效手法回写：任务类型（M1-M8）/ 有效手法 / 验证命令 / 失败教训；只追加、不覆盖；不记录真实密钥、token、密码，用占位符代替。
最近高命中记录：
${recent || "- 暂无，先按当前任务交付并在成功后记录。"}
</experience_consolidation>`;
}
