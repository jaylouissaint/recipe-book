#!/usr/bin/env node
// The look check (docs/UI_AUDIT.md): builds the website against made-up data, opens every page at
// 390, 768, 1024 and 1440px in the installed Chrome (and Safari's engine, WebKit, when it's
// installed), saves a screenshot of each, and fails on sideways scrolling, low contrast, wrapped
// labels, stuck loading placeholders, error messages, console errors (including the security
// policy's "Refused to…"), missing security headers or any request that leaves this computer.
//
//   npm run check:ui                  build, then check
//   npm run check:ui -- --no-build    check the last build again
//   npm run check:ui -- --webkit      also WebKit (install once: npx playwright-core install webkit)
//   npm run check:ui -- --only=/library,/groceries
//   npm run check:ui -- --self-test   prove the checks catch a deliberately broken page
//
// The build happens in a copy outside the project (never in .next, which `npm run dev` uses), with
// no .env files and the Supabase address pointing at the local stand-in (mock-supabase.mjs).

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright-core";
import { pageChecks } from "./checks.mjs";
import { startMock } from "./mock-supabase.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, ".check-ui");
const COPY = path.join(os.tmpdir(), "recipe-book-check-ui");
const MOCK_PORT = 54329;
const APP_PORT = 4123;
const MOCK_URL = `http://127.0.0.1:${MOCK_PORT}`;
const APP_URL = `http://127.0.0.1:${APP_PORT}`;

const WIDTHS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

const PAGES = [
  "/",
  "/library",
  "/book",
  "/groceries",
  "/settings",
  "/account",
  "/help",
  "/recipe/sample-lemon-chicken",
  "/recipe/sample-cookies",
  "/recipe/sample-handwritten-soup",
  "/recipe/sample-lemon-chicken/cook",
  "/recipe/sample-lemon-chicken/edit",
  "/recipe/sample-lemon-chicken/versions",
  "/recipe/sample-cookies/versions",
  "/library?deleted=00000000-0000-4000-8000-000000000099&title=Sample%20deleted%20stew",
  "/recipe/sample-cookies?saved=00000000-0000-4000-8000-000000000002",
  "/new",
  "/new/web",
  "/new/photo",
  "/jay",
  "/jay/groceries",
  "/jay/library",
  "/jay/settings",
  "/jay/account",
  "/jay/recipe/sample-tacos",
];

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const only = args.find((a) => a.startsWith("--only="))?.slice(7).split(",");

function run(cmd, argv, opts) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, argv, { stdio: "inherit", ...opts });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${argv.join(" ")} exited with ${code}`))));
  });
}

// Only the site's own server, the stand-in, and the browser's own data: URLs (plus the self-test's
// made-up address, answered inside the browser).
function local(url) {
  if (/^(data|blob|about):/.test(url)) return true;
  const { hostname } = new URL(url);
  return hostname === "127.0.0.1" || hostname === "localhost" || (flag("self-test") && hostname === "selftest.local");
}

function env() {
  if (!MOCK_URL.startsWith("http://127.0.0.1:")) throw new Error("The look check must only use the local stand-in.");
  const e = { ...process.env };
  for (const k of Object.keys(e)) if (/SUPABASE|WRITE_KEY/.test(k)) delete e[k];
  return {
    ...e,
    NEXT_PUBLIC_SUPABASE_URL: MOCK_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "look-check-fake-key",
    NEXT_TELEMETRY_DISABLED: "1",
  };
}

function copyProject() {
  fs.rmSync(COPY, { recursive: true, force: true });
  const skip = new Set(["node_modules", ".next", ".git", ".check-ui", "Specification Documentation"]);
  fs.cpSync(ROOT, COPY, {
    recursive: true,
    filter: (src) => {
      const name = path.basename(src);
      return !skip.has(name) && !name.startsWith(".env");
    },
  });
  fs.symlinkSync(path.join(ROOT, "node_modules"), path.join(COPY, "node_modules"), "dir");
}

async function waitFor(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`${url} didn't start`);
}

// The realtime connection (live updates), answered in the browser: joins succeed, nothing arrives.
async function fakeRealtime(context) {
  await context.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
    ws.onMessage((message) => {
      let m;
      try {
        m = JSON.parse(String(message));
      } catch {
        return;
      }
      const reply = (event, payload, ref) => {
        const response = event === "phx_join" ? { postgres_changes: (payload?.config?.postgres_changes ?? []).map((c, i) => ({ ...c, id: i + 1 })) } : {};
        return { status: "ok", response, ref };
      };
      if (Array.isArray(m)) {
        const [joinRef, ref, topic, event, payload] = m;
        if (ref != null) ws.send(JSON.stringify([joinRef, ref, topic, "phx_reply", reply(event, payload)]));
      } else if (m.ref != null) {
        ws.send(JSON.stringify({ topic: m.topic, event: "phx_reply", payload: reply(m.event, m.payload), ref: m.ref, join_ref: m.join_ref }));
      }
    });
  });
}

async function newContext(browser, viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: "reduce" });
  // Unlocked for both books, so every editing button is on the page too.
  await context.addCookies(
    ["rb_unlocked", "rb_unlocked_jay"].map((name) => ({ name, value: "1", domain: "127.0.0.1", path: "/" })),
  );
  await fakeRealtime(context);
  return context;
}

async function checkPage(context, url, shot) {
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push({ check: "console", detail: m.text().slice(0, 200) }));
  page.on("pageerror", (e) => problems.push({ check: "console", detail: `uncaught: ${e.message.slice(0, 200)}` }));
  await page.route("**/*", (route) => {
    const u = route.request().url();
    if (local(u)) return route.fallback();
    problems.push({ check: "external-request", detail: u.slice(0, 120) });
    return route.abort();
  });
  const response = await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 }).catch((e) => {
    problems.push({ check: "load", detail: e.message.split("\n")[0] });
    return null;
  });
  if (response && response.status() >= 400) problems.push({ check: "load", detail: `HTTP ${response.status()}` });
  // The security headers (next.config.ts) must be on every page; a blocked script, picture or
  // connection shows up as a "Refused to…" console error and fails the "console" check.
  if (response && !flag("self-test")) {
    const headers = response.headers();
    for (const name of ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"]) {
      if (!headers[name]) problems.push({ check: "headers", detail: `missing ${name}` });
    }
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const { failures, warnings } = await page.evaluate(pageChecks);
  fs.mkdirSync(path.dirname(shot), { recursive: true });
  await page.screenshot({ path: shot, fullPage: true });
  await page.close();
  return { failures: [...problems, ...failures], warnings };
}

function printReport(results) {
  let failed = 0;
  let warned = 0;
  for (const r of results) {
    if (!r.failures.length && !r.warnings.length) continue;
    console.log(`\n${r.engine} ${r.width}px ${r.page}`);
    for (const f of r.failures) console.log(`  FAIL ${f.check}: ${f.detail}`);
    for (const w of r.warnings) console.log(`  warn ${w.check}: ${w.detail}`);
    failed += r.failures.length;
    warned += r.warnings.length;
  }
  const byCheck = {};
  for (const r of results) for (const f of r.failures) byCheck[f.check] = (byCheck[f.check] ?? 0) + 1;
  console.log(`\n${results.length} page views, ${failed} failures, ${warned} warnings`);
  for (const [check, count] of Object.entries(byCheck)) console.log(`  ${check}: ${count}`);
  console.log(`Screenshots and report.json: ${OUT}`);
  return failed;
}

async function browsers() {
  const list = [{ name: "chrome", browser: await chromium.launch({ channel: "chrome" }) }];
  if (flag("webkit")) {
    try {
      list.push({ name: "webkit", browser: await webkit.launch() });
    } catch {
      console.log("WebKit isn't installed; skipping it. Install once with: npx playwright-core install webkit");
    }
  }
  return list;
}

// ---- self-test: a page with one of every problem, and a clean page with none
const BROKEN = `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>
body{margin:0;font:16px system-ui;background:#fff;color:#111}
.wide{width:2000px;height:10px;background:#eee}
.faint{color:#bbb}
.narrow{width:60px}
.table{width:200px;overflow-x:auto}
.table div{width:600px}
</style></head><body>
<div class="wide"></div>
<p class="faint">Faint grey text</p>
<input placeholder="Faint placeholder" style="color:#111" class="ph">
<style>.ph::placeholder{color:#ccc}</style>
<button class="narrow">Add the whole week</button>
<div aria-busy="true">Loading…</div>
<p role="alert">Something went wrong</p>
<div class="table"><div>a wide table</div></div>
<script>console.error("planted console error")</script>
</body></html>`;

const CLEAN = `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>
body{margin:0;font:16px system-ui;background:#fbf8f2;color:#1c1b19}
button{white-space:nowrap;background:#1f4d3d;color:#fff;border:0;padding:8px 16px;border-radius:999px}
.muted{color:#706c66}
</style></head><body>
<h1>All good</h1><p class="muted">Muted but readable.</p><button>Add the Week</button>
<button disabled style="opacity:.4">Disabled is exempt</button>
<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)">Screen reader only</span>
</body></html>`;

async function selfTest() {
  const list = await browsers();
  let ok = true;
  for (const { name, browser } of list) {
    const context = await newContext(browser, WIDTHS[0]);
    await context.route("http://selftest.local/**", (route) =>
      route.fulfill({ contentType: "text/html", body: route.request().url().endsWith("/clean") ? CLEAN : BROKEN }),
    );
    const broken = await checkPage(context, "http://selftest.local/broken", path.join(OUT, "self-test", `${name}-broken.png`));
    const clean = await checkPage(context, "http://selftest.local/clean", path.join(OUT, "self-test", `${name}-clean.png`));
    const found = new Set(broken.failures.map((f) => f.check));
    const contrastHits = broken.failures.filter((f) => f.check === "contrast").map((f) => f.detail);
    const expected = {
      "sideways-scroll": found.has("sideways-scroll"),
      "contrast (text)": contrastHits.some((d) => d.includes("Faint grey")),
      "contrast (placeholder)": contrastHits.some((d) => d.includes("placeholder")),
      wrapped: found.has("wrapped"),
      loading: found.has("loading"),
      "error-banner": found.has("error-banner"),
      console: found.has("console"),
      "inner-scroll (warning)": broken.warnings.some((w) => w.check === "inner-scroll"),
      "clean page passes": clean.failures.length === 0,
    };
    console.log(`\nSelf-test in ${name}:`);
    for (const [check, caught] of Object.entries(expected)) {
      console.log(`  ${caught ? "ok  " : "MISS"} ${check}`);
      ok &&= caught;
    }
    if (!expected["clean page passes"]) console.log("  clean page failures:", clean.failures);
    await browser.close();
  }
  console.log(ok ? "\nSelf-test passed: every planted problem was caught." : "\nSelf-test FAILED.");
  process.exit(ok ? 0 : 1);
}

async function main() {
  if (flag("self-test")) return selfTest();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const mock = await startMock(MOCK_PORT);
  const next = path.join(COPY, "node_modules", "next", "dist", "bin", "next");
  let server;
  try {
    if (!flag("no-build") || !fs.existsSync(path.join(COPY, ".next"))) {
      console.log(`Copying the site to ${COPY} and building it against made-up data…`);
      copyProject();
      await run(process.execPath, [next, "build"], { cwd: COPY, env: env() });
    }
    server = spawn(process.execPath, [next, "start", "-p", String(APP_PORT), "-H", "127.0.0.1"], { cwd: COPY, env: env(), stdio: "ignore" });
    await waitFor(APP_URL, 30_000);

    const results = [];
    for (const { name, browser } of await browsers()) {
      for (const viewport of WIDTHS) {
        const context = await newContext(browser, viewport);
        for (const p of PAGES.filter((x) => !only || only.includes(x))) {
          const file = `${p === "/" ? "home" : p.slice(1).replace(/\//g, "_")}.png`;
          const r = await checkPage(context, APP_URL + p, path.join(OUT, name, String(viewport.width), file));
          results.push({ engine: name, width: viewport.width, page: p, ...r });
          process.stdout.write(".");
        }
        await context.close();
      }
      await browser.close();
    }
    fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(results, null, 2));
    process.exitCode = printReport(results) ? 1 : 0;
  } finally {
    server?.kill();
    mock.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
