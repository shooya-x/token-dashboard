// Server dashboard pemakaian per provider: node server.mjs
// File: server.mjs, index.html, buka.cmd — satu folder, tanpa dependensi.
// Data dari `opencode stats --models --json`, tanpa biaya.
import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT) || 7788;
const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = join(HERE, "index.html");

function stats(days) {
  const arg = days === "all" ? "--all" : `--days ${days}`;
  const r = spawnSync(`opencode stats --models ${arg} --json`, { shell: true, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.error) throw new Error("Gagal menjalankan opencode: " + r.error.message + " — pastikan OpenCode terpasang dan ada di PATH.");
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || "opencode stats gagal").trim());
  const j = JSON.parse(r.stdout);
  const p = {};
  for (const m of j.models) {
    const k = m.model.providerID;
    p[k] ??= { provider: k, modelNames: [], steps: 0, input: 0, output: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0 };
    if (!p[k].modelNames.includes(m.model.id)) p[k].modelNames.push(m.model.id);
    p[k].steps += m.steps;
    p[k].input += m.tokens.input;
    p[k].output += m.tokens.output;
    p[k].reasoning += m.tokens.reasoning;
    p[k].cacheRead += m.tokens.cache.read;
    p[k].cacheWrite += m.tokens.cache.write;
  }
  const providers = Object.values(p).sort((a, b) => b.input + b.output - (a.input + a.output));
  const total = { steps: 0, input: 0, output: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0 };
  for (const x of providers) for (const k of Object.keys(total)) total[k] += x[k];
  return { from: j.range.from, to: j.range.to, providers, total };
}

const cache = new Map();
const cached = (days) => {
  const hit = cache.get(days);
  if (hit && Date.now() - hit.at < 10_000) return hit.data;
  const data = stats(days);
  cache.set(days, { at: Date.now(), data });
  return data;
};

const server = createServer((req, res) => {  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return res.end(readFileSync(PAGE, "utf8"));
  }
  if (url.pathname === "/api/stats") {
    const days = url.searchParams.get("days") ?? "7";
    if (!/^(all|\d{1,4})$/.test(days)) {
      res.writeHead(400, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ error: "days harus angka atau all" }));
    }
    try {
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(cached(days)));
    } catch (e) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: String(e.message || e) }));
    }
    return;
  }
  res.writeHead(404).end("not found");
});

const URL_ = `http://127.0.0.1:${PORT}`;
const OPEN = !process.argv.includes("--no-open");

function open(url) {
  const [cmd, args] = process.platform === "win32"
    ? ["cmd", ["/c", "start", "", url]]
    : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(cmd, args, { stdio: "ignore", windowsHide: true, detached: true }).unref();
}

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    console.log(`dashboard sudah jalan: ${URL_}`);
    if (OPEN) open(URL_);
    process.exit(0);
  }
  throw e;
});
server.listen(PORT, "127.0.0.1", () => {
  console.log(`dashboard: ${URL_}`);
  if (OPEN) open(URL_);
});

