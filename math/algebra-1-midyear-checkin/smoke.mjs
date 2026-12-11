/**
 * Headless smoke test for the Algebra I mid-year check-in.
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

const WORK = {
  q1_work: "I distributed 3 and combined like terms.",
  q3_why: "The negative did not distribute onto the second term.",
  q4_work: "Dividing by a negative reverses the inequality sign.",
  q5_work: "I substituted the expression for y into the first equation.",
  q6_work: "h + p = 45 and 4h + 3p = 158.",
  q8_why: "The first differences are not constant.",
  q9_work: "I raised the numerator to the third power, then divided.",
  q10_work: "I multiplied the binomials, then subtracted the trinomial.",
  q11b: "500 is the starting amount and 2 is the growth factor.",
  q12_work: "I rounded the power before multiplying."
};

async function fillCore(page) {
  await setField(page, "q1_answer", "x = 5");
  await setField(page, "q2_slope", "not sure yet");
  await setField(page, "q2_equation", "not sure yet");
  await setField(page, "q3_step", "not sure yet");
  await setField(page, "q3_correct_x", "not sure yet");
  await setField(page, "q4_answer", "not sure yet");
  await setField(page, "q5_x", "not sure yet");
  await setField(page, "q5_y", "not sure yet");
  await setField(page, "q6_hotdogs", "not sure yet");
  await setField(page, "q6_pretzels", "not sure yet");
  await setField(page, "q7a", "not sure yet");
  await setField(page, "q7b", "not sure yet");
  await setField(page, "q8_range", "not sure yet");
  await setField(page, "q9_answer", "not sure yet");
  await setField(page, "q10_answer", "not sure yet");
  await setField(page, "q11a", "not sure yet");
  await setField(page, "q12_value", "$528.00");
  for (const [id, value] of Object.entries(WORK)) await setField(page, id, value);
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const server = await startServer();
const port = server.address().port;
const base = "http://127.0.0.1:" + port + "/math/algebra-1-midyear-checkin/index.html";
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
  await preview.goto(base + "?preview=1", { waitUntil: "networkidle0" });
  await preview.waitForSelector("#q1_answer");
  const rendered = await preview.evaluate(() => {
    const problems = [...document.querySelectorAll(".problem")].map((el) => el.getAttribute("data-q"));
    const labels = [...document.querySelectorAll("label")].map((el) => el.textContent);
    const required = [...document.querySelectorAll("input, textarea")].filter((el) => el.required).map((el) => el.id);
    const optional = [...document.querySelectorAll("#stretch input, #stretch textarea")].map((el) => ({ id: el.id, required: el.required }));
    return {
      problems,
      intro: document.getElementById("intro").textContent,
      badge: document.getElementById("previewBadge") && document.getElementById("previewBadge").textContent,
      course: document.body.innerText.includes("Algebra I (IDOE 2520)"),
      time: document.body.innerText.includes("20–30 minutes"),
      calc: document.body.innerText.includes("Basic or scientific calculator allowed for arithmetic"),
      labels,
      requiredCount: required.length,
      optional,
      sections: [...document.querySelectorAll(".section h2")].map((el) => el.textContent)
    };
  });
  assert(rendered.problems.join(",") === "1,2,3,4,5,6,7,8,9,10,11,12,13,14", "problems: " + rendered.problems.join(","));
  assert(rendered.intro.startsWith("This is an independent mid-year check-in"), "intro missing");
  assert(rendered.badge === "Preview – reports off", "preview badge");
  assert(rendered.course && rendered.time && rendered.calc, "header facts missing");
  assert(rendered.requiredCount === 27, "required count " + rendered.requiredCount);
  assert(rendered.optional.length === 5 && rendered.optional.every((o) => !o.required), "stretch should be optional");
  assert(rendered.sections.length === 6, "sections " + rendered.sections.length);
  assert(rendered.labels.includes("x =") && rendered.labels.includes("Range of g(x):") && rendered.labels.includes("Value after 5 years ($):"), "labels");

  await preview.click("#submitBtn");
  const invalid = await preview.evaluate(() => {
    const alert = document.getElementById("formAlert");
    const missing = [...document.querySelectorAll(".missing")].map((el) => el.id);
    const stretchMissing = [...document.querySelectorAll("#stretch .missing")].map((el) => el.id);
    return { hidden: alert.hidden, text: alert.textContent, missing, stretchMissing, disabled: document.getElementById("q1_answer").disabled };
  });
  assert(!invalid.hidden && invalid.text.includes("not sure yet"), "validation message: " + invalid.text);
  assert(invalid.missing.length === 27, "highlighted " + invalid.missing.length);
  assert(invalid.stretchMissing.length === 0, "stretch was highlighted");
  assert(invalid.disabled === false, "inputs locked before a real submit");
  assert(previewPosts.length === 0, "preview posted to FormSubmit");

  await setField(preview, "q1_answer", "x = 5");
  await preview.waitForFunction(() => document.getElementById("activeTime").textContent !== "0 min 0 sec", { timeout: 4000 });
  await preview.reload({ waitUntil: "networkidle0" });
  const saved = await preview.evaluate(() => ({
    answer: document.getElementById("q1_answer").value,
    time: document.getElementById("activeTime").textContent
  }));
  assert(saved.answer === "x = 5", "answer was not restored");
  assert(saved.time !== "0 min 0 sec", "active time was not restored: " + saved.time);

  await fillCore(preview);
  await preview.click("#submitBtn");
  const previewDone = await preview.evaluate(() => ({
    text: document.getElementById("formAlert").textContent,
    disabled: document.getElementById("q1_answer").disabled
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
  await live.goto(base, { waitUntil: "networkidle0" });
  await live.waitForSelector("#q14_why");
  assert(await live.$("#previewBadge") === null, "normal mode showed the preview badge");
  await fillCore(live);
  await live.waitForFunction(() => document.getElementById("activeTime").textContent !== "0 min 0 sec", { timeout: 4000 });
  await live.click("#submitBtn");
  await live.waitForSelector("#confirmation:not([hidden])");
  assert(posts.length === 1, "FormSubmit calls: " + posts.length);
  assert(posts[0].method === "POST", posts[0].method);
  assert(posts[0].url.includes("/ajax/8caedc1e9653325b52b367e2e172d2a3"), posts[0].url);
  const payload = JSON.parse(posts[0].body);
  assert(payload._subject === "Game Report: Christian – Algebra I Mid-Year Check-In", payload._subject);
  assert(payload._template === "box" && payload._captcha === "false", "formsubmit flags");
  assert(payload.Player === "Christian (age 14)", payload.Player);
  assert(payload.Course === "Algebra I (IDOE 2520)", payload.Course);
  assert(payload.Game === "Algebra I Mid-Year Check-In", payload.Game);
  assert(/^\d+ min \d+ sec$/.test(payload["Active Time Spent"]), payload["Active Time Spent"]);
  assert(payload.Date && payload.Date.includes("ET"), payload.Date);
  const summary = payload["Per-domain summary"];
  for (const title of [
    "Linear Equations, Slope & Rate of Change",
    "Systems of Equations & Linear Inequalities",
    "Functions — Notation, Evaluating, Domain & Range",
    "Exponents & Polynomials",
    "Exponential Growth & Decay",
    "Stretch: Factoring & Quadratics"
  ]) assert(summary.includes(title), "summary missing " + title);
  assert(summary.includes("For STEM Lab review"), "summary review flag");
  assert(summary.includes("Q12 early-rounding error"), summary);
  assert(summary.includes("not attempted"), summary);
  assert(payload["Q1 — x ="] === "x = 5", payload["Q1 — x ="]);
  assert(payload["Q1 — x = — auto-grade"] === "correct", payload["Q1 — x = — auto-grade"]);
  assert(payload["Q1 — Show your main steps:"] .includes("distributed"), "q1 work");
  assert(payload["Q1 — Show your main steps: — review"] === "For STEM Lab review");
  assert(payload["Q12 — Value after 5 years ($):"] === "$528.00");
  assert(payload["Q12 — Value after 5 years ($): — auto-grade"] === "early-rounding error");
  assert(payload["Q12 — Show your calculation (including the unrounded value before rounding): — review"] === "For STEM Lab review");
  assert(payload["Q8 — Why is h not linear? — review"] === "For STEM Lab review");
  assert(payload["Q13 — Factored form: — auto-grade"] === "not attempted");
  assert(payload["Q14 — Why can it have two different solutions? — review"] === "For STEM Lab review");
  for (let n = 1; n <= 14; n++) {
    const keys = Object.keys(payload).filter((k) => k.startsWith("Q" + n + " "));
    assert(keys.length >= 2, "payload missing Q" + n);
  }
  assert(!JSON.stringify(payload).includes("532.45"), "payload revealed the rounded value");
  assert(!JSON.stringify(payload).includes("y=-2x+3"), "payload revealed an untyped answer");
  const screen = await live.evaluate(() => {
    const text = document.body.innerText;
    return {
      submitted: document.querySelector("#confirmation h2") && document.querySelector("#confirmation h2").textContent,
      locked: document.getElementById("q1_answer").disabled && document.getElementById("q14_why").disabled,
      submitHidden: document.getElementById("submitBar").hidden,
      leaked: /auto-graded|early-rounding|For STEM Lab review/.test(text),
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
    answer: document.getElementById("q1_answer").value,
    locked: document.getElementById("q12_value").disabled,
    value: document.getElementById("q12_value").value
  }));
  assert(again.submitted === "Submitted" && again.locked, "lock did not survive refresh");
  assert(again.answer === "x = 5" && again.value === "$528.00", "answers did not survive refresh");
  assert(posts.length === callsAfter, "refresh sent another report");
  assert(liveErrors.length === 0, "console errors:\n" + liveErrors.join("\n"));

  console.log("smoke ok");
  console.log("active time:", payload["Active Time Spent"]);
  console.log("summary lines:", summary.split("\n").length);
} finally {
  await browser.close();
  server.close();
}
