/**
 * Headless smoke test for the English 9 + Biology I mid-year check-in.
 * Preview mode checks rendering and validation without sending.
 * Normal mode intercepts FormSubmit and checks the report payload.
 */
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

function loadPuppeteer() {
  const local = createRequire(import.meta.url);
  try { return local("puppeteer-core"); } catch (e) {}
  return createRequire("/tmp/ppt/package.json")("puppeteer-core");
}
const puppeteer = loadPuppeteer();

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css" };

function startServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const rel = decodeURIComponent(url.pathname);
    const path = join(root, rel === "/" ? "index.html" : rel.replace(/^\/+/, ""));
    if (!path.startsWith(root)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const body = readFileSync(path);
      res.writeHead(200, { "Content-Type": TYPES[extname(path)] || "application/octet-stream" });
      res.end(body);
    } catch (e) {
      res.writeHead(404).end("missing");
    }
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function track(page) {
  const errors = [];
  page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push("console: " + msg.text());
  });
  return errors;
}

async function setField(page, id, value) {
  await page.$eval("#" + id, (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);
}

async function fillHonest(page) {
  const radios = ["a1", "a2", "a3", "a4", "a5", "a6", "b1", "b2", "b4", "b6", "b7"];
  for (const name of radios) await page.click("#" + name + "_unsure");
  await setField(page, "a3_quote", "not sure yet");
  await setField(page, "a7", "not sure yet");
  await setField(page, "b3", "purple marshmallow");
  await setField(page, "b5_gas", "not sure yet");
  await setField(page, "b5_why", "I am not sure why the balloon changes size.");
  await setField(page, "b8", "not sure yet");
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function overflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return {
      overflow: doc.scrollWidth - doc.clientWidth,
      passage: document.getElementById("passage").innerText.includes("The Map in the Bark"),
      chart: document.body.innerText.includes("8,000") && document.body.innerText.includes("Grasshoppers"),
      submit: document.getElementById("submitBtn").getBoundingClientRect().width > 40
    };
  });
}

const server = await startServer();
const port = server.address().port;
const base = "http://127.0.0.1:" + port + "/checkins/english-biology-midyear/index.html";
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"]
});

try {
  const preview = await browser.newPage();
  const previewErrors = track(preview);
  const previewPosts = [];
  await preview.setRequestInterception(true);
  preview.on("request", (req) => {
    if (req.url().includes("formsubmit.co")) previewPosts.push(req.url());
    req.continue();
  });
  await preview.setViewport({ width: 390, height: 844, isMobile: true });
  await preview.goto(base + "?preview=1", { waitUntil: "networkidle0" });
  await preview.waitForSelector("#a1_unsure");
  const mobile = await overflow(preview);
  assert(mobile.overflow <= 1, "mobile overflow " + mobile.overflow);
  assert(mobile.passage && mobile.chart && mobile.submit, "mobile content missing");

  await preview.setViewport({ width: 820, height: 1100 });
  const tablet = await overflow(preview);
  assert(tablet.overflow <= 1, "tablet overflow " + tablet.overflow);

  const rendered = await preview.evaluate(() => {
    const problems = [...document.querySelectorAll(".problem")].map((el) => el.getAttribute("data-q"));
    const required = [...document.querySelectorAll("input, textarea")].filter((el) => el.required).map((el) => el.id || el.name);
    return {
      problems,
      intro: document.getElementById("intro").textContent,
      badge: document.getElementById("previewBadge") && document.getElementById("previewBadge").textContent,
      time: document.body.innerText.includes("30–40 minutes"),
      requiredCount: required.length,
      words: document.getElementById("passage").innerText.split(/\s+/).filter(Boolean).length
    };
  });
  assert(rendered.problems.join(",") === "A1,A2,A3,A4,A5,A6,A7,B1,B2,B3,B4,B5,B6,B7,B8", rendered.problems.join(","));
  assert(rendered.intro.includes("I'm not sure yet"), "intro missing");
  assert(rendered.badge === "Preview – reports off", "preview badge");
  assert(rendered.time, "time missing");
  assert(rendered.requiredCount === 17, "required count " + rendered.requiredCount);
  assert(rendered.words >= 300 && rendered.words <= 420, "visible passage words " + rendered.words);

  await preview.click("#submitBtn");
  const invalid = await preview.evaluate(() => {
    const alert = document.getElementById("formAlert");
    const missing = [...document.querySelectorAll(".missing")].map((el) => el.id);
    return {
      hidden: alert.hidden,
      text: alert.textContent,
      missing,
      disabled: document.getElementById("b3").disabled
    };
  });
  assert(!invalid.hidden && invalid.text.includes("not sure yet"), "validation message: " + invalid.text);
  assert(invalid.missing.length === 17, "highlighted " + invalid.missing.join(","));
  assert(invalid.disabled === false, "inputs locked before a real submit");
  assert(previewPosts.length === 0, "preview posted to FormSubmit");

  await pageClickSaved(preview);
  await preview.waitForFunction(() => document.getElementById("activeTime").textContent !== "0 min 0 sec", { timeout: 4000 });
  await preview.reload({ waitUntil: "networkidle0" });
  const saved = await preview.evaluate(() => ({
    quote: document.getElementById("a3_quote").value,
    checked: document.getElementById("a1_unsure").checked,
    time: document.getElementById("activeTime").textContent
  }));
  assert(saved.quote === "not sure yet", "quote was not restored");
  assert(saved.checked === true, "radio was not restored");
  assert(saved.time !== "0 min 0 sec", "active time was not restored: " + saved.time);

  await fillHonest(preview);
  await preview.click("#submitBtn");
  const previewDone = await preview.evaluate(() => ({
    text: document.getElementById("formAlert").textContent,
    disabled: document.getElementById("b3").disabled
  }));
  assert(previewDone.text.includes("Preview – reports off"), previewDone.text);
  assert(previewDone.disabled === false, "preview locked the form");
  assert(previewPosts.length === 0, "preview posted after a complete form");
  assert(previewErrors.length === 0, "preview console errors:\n" + previewErrors.join("\n"));

  const live = await browser.newPage();
  const liveErrors = track(live);
  const posts = [];
  await live.setRequestInterception(true);
  live.on("request", (req) => {
    if (req.url().includes("formsubmit.co")) {
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Accept"
      };
      if (req.method() === "OPTIONS") {
        req.respond({ status: 204, headers });
        return;
      }
      posts.push({ url: req.url(), method: req.method(), body: req.postData() || "" });
      req.respond({
        status: 200,
        contentType: "application/json",
        headers,
        body: JSON.stringify({ success: "true" })
      });
      return;
    }
    req.continue();
  });
  await live.setViewport({ width: 1280, height: 900 });
  await live.goto(base, { waitUntil: "networkidle0" });
  await live.waitForSelector("#b8");
  assert(await live.$("#previewBadge") === null, "normal mode showed the preview badge");
  await fillHonest(live);
  await live.waitForFunction(() => document.getElementById("activeTime").textContent !== "0 min 0 sec", { timeout: 4000 });
  await live.click("#submitBtn");
  await live.waitForSelector("#confirmation:not([hidden])");
  assert(posts.length === 1, "FormSubmit calls: " + posts.length);
  assert(posts[0].method === "POST", posts[0].method);
  assert(posts[0].url.includes("/ajax/8caedc1e9653325b52b367e2e172d2a3"), posts[0].url);
  const payload = JSON.parse(posts[0].body);
  assert(payload._subject === "Game Report: Christian – English 9 + Biology I Mid-Year Check-In", payload._subject);
  assert(payload._template === "box" && payload._captcha === "false", "formsubmit flags");
  assert(payload.Player === "Christian (age 14)", payload.Player);
  assert(payload.Course === "English 9 + Biology I", payload.Course);
  assert(payload.Game === "English 9 + Biology I Mid-Year Check-In", payload.Game);
  assert(/^\d+ min \d+ sec$/.test(payload["Active Time Spent"]), payload["Active Time Spent"]);
  assert(payload.Date && payload.Date.includes("ET"), payload.Date);
  const summary = payload["Per-domain summary"];
  for (const title of [
    "English: central ideas, tone, and inference",
    "English: vocabulary, structure, and purpose",
    "English: written response",
    "Biology: cell structure and energy organelles",
    "Biology: photosynthesis and cellular respiration",
    "Biology: yeast, gas, and the balloon",
    "Biology: DNA and protein",
    "Biology: energy flow in an ecosystem"
  ]) assert(summary.includes(title), "summary missing " + title);
  assert(summary.includes("For parent review"), "summary review flag");
  assert(summary.includes("not sure yet"), summary);
  assert(payload["A1 — Central idea"] === "I'm not sure yet", payload["A1 — Central idea"]);
  assert(payload["A1 — Central idea — auto-grade"] === "not sure yet");
  assert(payload["A3 — Quoted line"] === "not sure yet");
  assert(payload["A3 — Quoted line — review"] === "For parent review");
  assert(payload["A7 — Written response"] === "not sure yet");
  assert(payload["B3 — Photosynthesis products"] === "purple marshmallow");
  assert(payload["B3 — Photosynthesis products — auto-grade"] === "incorrect");
  assert(payload["B5 — Gas that inflates the balloon — auto-grade"] === "not sure yet");
  assert(payload["B5 — Why the balloon inflates"].includes("balloon"));
  assert(payload["B5 — Why the balloon inflates — review"] === "For parent review");
  assert(payload["B8 — Why stored energy drops at each step — review"] === "For parent review");
  for (const id of ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8"]) {
    const keys = Object.keys(payload).filter((k) => k.startsWith(id + " "));
    assert(keys.length >= 2, "payload missing " + id);
  }
  assert(!JSON.stringify(payload).includes("glucose"), "payload revealed a product name that was not typed");
  const screen = await live.evaluate(() => {
    const text = document.body.innerText;
    return {
      submitted: document.querySelector("#confirmation h2") && document.querySelector("#confirmation h2").textContent,
      locked: document.getElementById("b3").disabled && document.getElementById("a7").disabled && document.getElementById("a1_unsure").disabled,
      submitHidden: document.getElementById("submitBar").hidden,
      leaked: /auto-graded|For parent review|incorrect/.test(text),
      backup: !!document.querySelector("#confirmation .backup-actions button")
    };
  });
  assert(screen.submitted === "Submitted", screen.submitted);
  assert(screen.locked && screen.submitHidden, "form did not lock");
  assert(screen.leaked === false, "score text was shown to the student");
  assert(screen.backup, "backup actions missing");

  const callsAfter = posts.length;
  await live.reload({ waitUntil: "networkidle0" });
  const again = await live.evaluate(() => ({
    submitted: document.querySelector("#confirmation h2") && document.querySelector("#confirmation h2").textContent,
    quote: document.getElementById("a3_quote").value,
    locked: document.getElementById("b8").disabled,
    products: document.getElementById("b3").value,
    checked: document.getElementById("b7_unsure").checked
  }));
  assert(again.submitted === "Submitted" && again.locked, "lock did not survive refresh");
  assert(again.quote === "not sure yet" && again.products === "purple marshmallow" && again.checked, "answers did not survive refresh");
  assert(posts.length === callsAfter, "refresh sent another report");
  assert(liveErrors.length === 0, "console errors:\n" + liveErrors.join("\n"));

  await live.screenshot({ path: "/opt/cursor/artifacts/checkin-submitted-desktop.png", fullPage: false });
  await live.setViewport({ width: 390, height: 844, isMobile: true });
  await live.screenshot({ path: "/opt/cursor/artifacts/checkin-submitted-mobile.png", fullPage: false });
  await preview.screenshot({ path: "/opt/cursor/artifacts/checkin-tablet-passage.png", fullPage: false });

  console.log("smoke ok");
  console.log("active time:", payload["Active Time Spent"]);
  console.log("summary lines:", summary.split("\n").length);
} finally {
  await browser.close();
  server.close();
}

async function pageClickSaved(page) {
  await page.click("#a1_unsure");
  await setField(page, "a3_quote", "not sure yet");
}
