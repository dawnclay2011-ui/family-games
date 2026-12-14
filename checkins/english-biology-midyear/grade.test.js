import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const g = require("./grade.js");

function nodeHash(s) {
  return createHash("sha256").update(s).digest("hex");
}

function passageWords(html) {
  const block = html.match(/<article class="passage"[\s\S]*?<\/article>/);
  assert.ok(block, "passage missing");
  const text = block[0]
    .replace(/<h3[\s\S]*?<\/h3>/, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.split(" ").filter(Boolean);
}

test("sha256 matches Node crypto", () => {
  assert.equal(g.sha256hex("abc"), nodeHash("abc"));
  assert.equal(g.sha256hex(""), nodeHash(""));
  assert.equal(g.sha256hex("not sure yet"), nodeHash("not sure yet"));
});

test("stored hashes are sha256 digests and are not the answer text", () => {
  const src = readFileSync(join(here, "grade.js"), "utf8");
  for (const [name, hashes] of Object.entries(g.ANSWER_HASH)) {
    assert.ok(Array.isArray(hashes) && hashes.length >= 1, name);
    for (const hash of hashes) {
      assert.match(hash, /^[0-9a-f]{64}$/);
      assert.equal(src.includes(hash), true);
    }
  }
  assert.equal(src.includes("glucose"), false);
  assert.equal(src.includes("carbon dioxide"), false);
  assert.equal(src.includes("correct answer"), false);
});

test("not sure, blank, and review stay distinct from a wrong answer", () => {
  assert.equal(g.gradeField("b3", "   ").status, "blank");
  assert.equal(g.gradeField("b3", "not sure yet").status, "not-sure");
  assert.equal(g.gradeField("b3", "I'm not sure yet").status, "not-sure");
  assert.equal(g.gradeField("a1", "unsure").status, "not-sure");
  assert.equal(g.gradeField("b3", "purple marshmallow").status, "incorrect");
  assert.equal(g.gradeField("a7", "").label, "For parent review");
  assert.equal(g.gradeField("a7", "Mara learns to read the rings.").label, "For parent review");
  assert.equal(g.gradeField("b5_why", "not sure yet").label, "For parent review");
});

test("phrase cleanup does not treat an unrelated pair as empty", () => {
  assert.equal(g.normalizeAnswer("b3", "The main products are bread and water."), "bread water");
  assert.equal(g.normalizeAnswer("b5_gas", "not sure yet"), "not sure yet");
  assert.equal(g.gradeField("b3", "bread and water").status, "incorrect");
});

test("per-domain summary counts auto items, not-sure, and open-ended review", () => {
  const answers = {};
  g.FIELDS.forEach((f) => {
    answers[f.name] = f.type === "radio" ? "unsure" : "not sure yet";
  });
  answers.b3 = "purple marshmallow";
  const graded = g.gradeAll(answers);
  const byId = Object.fromEntries(graded.sections.map((s) => [s.id, s]));
  assert.equal(byId["ela-ideas"].notSure, 3);
  assert.equal(byId["ela-ideas"].review, 1);
  assert.equal(byId["ela-ideas"].autoTotal, 3);
  assert.match(byId["ela-ideas"].line, /3 not sure yet/);
  assert.match(byId["ela-ideas"].line, /Open-ended: For parent review/);
  assert.equal(byId["ela-write"].autoTotal, 0);
  assert.match(byId["ela-write"].line, /PROPOSED 9-10\.W\.1/);
  assert.match(byId["ela-write"].line, /open-ended, for parent review/);
  assert.equal(byId["bio-photo"].incorrect, 1);
  assert.equal(byId["bio-photo"].notSure, 1);
  assert.match(byId["bio-cells"].line, /HS-LS1-1 \(PROPOSED\)/);
  assert.match(graded.summary, /HS-LS2-3/);
  assert.match(graded.summary, /HS-LS2-4/);
  assert.doesNotMatch(graded.summary, /purple marshmallow/);

  const built = g.buildReport(answers, 31 * 60 + 5);
  assert.equal(built.report["Course"], "English 9 + Biology I");
  assert.equal(built.report["Active Time Spent"], "31 min 5 sec");
  assert.equal(built.report["Per-domain summary"], graded.summary);
  assert.equal(built.report["A1 — Central idea"], "I'm not sure yet");
  assert.equal(built.report["A1 — Central idea — auto-grade"], "not sure yet");
  assert.equal(built.report["A3 — Quoted line"], "not sure yet");
  assert.equal(built.report["A3 — Quoted line — review"], "For parent review");
  assert.equal(built.report["A7 — Written response — review"], "For parent review");
  assert.equal(built.report["B3 — Photosynthesis products"], "purple marshmallow");
  assert.equal(built.report["B3 — Photosynthesis products — auto-grade"], "incorrect");
  assert.equal(built.report["B5 — Why the balloon inflates — review"], "For parent review");
  assert.equal(built.report["B8 — Why stored energy drops at each step — review"], "For parent review");
  for (const f of g.FIELDS) {
    const key = f.q + " — " + f.label;
    assert.equal(Object.prototype.hasOwnProperty.call(built.report, key), true, key);
  }
  assert.equal(JSON.stringify(built.report).includes("glucose"), false);
});

test("active time formatting", () => {
  assert.equal(g.formatActive(0), "0 min 0 sec");
  assert.equal(g.formatActive(31 * 60 + 5), "31 min 5 sec");
  assert.equal(g.formatActive(31 * 60 + 5.9), "31 min 5 sec");
  assert.equal(g.formatActive(3661), "1 hr 1 min 1 sec");
});

test("page keeps a readable answer key out of the source", () => {
  const files = ["grade.js", "checkin.js", "index.html"].map((name) => readFileSync(join(here, name), "utf8"));
  const banned = ["glucose", "C6H12O6", "PARENT-ONLY"];
  for (const src of files) {
    for (const secret of banned) assert.equal(src.includes(secret), false, secret);
  }
  const joined = files.join("\n");
  assert.match(joined, /8caedc1e9653325b52b367e2e172d2a3/);
  assert.match(joined, /Game Report: Christian – English 9 \+ Biology I Mid-Year Check-In/);
  assert.equal(joined.includes("formsubmit.co/ajax/"), true);
});

test("markup is the English and Biology check-in", () => {
  const html = readFileSync(join(here, "index.html"), "utf8");
  const words = passageWords(html);
  assert.ok(words.length >= 300 && words.length <= 400, "passage words " + words.length);
  assert.match(html, /The Map in the Bark/);
  for (const id of ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8"]) {
    assert.match(html, new RegExp('data-q="' + id + '"'));
  }
  assert.match(html, /9-10\.RC\.4/);
  assert.match(html, /9-10\.RC\.13/);
  assert.match(html, /9-10\.RC\.1/);
  assert.match(html, /9-10\.RC\.9/);
  assert.match(html, /9-10\.RC\.5/);
  assert.match(html, /9-10\.RC\.6/);
  assert.match(html, /PROPOSED · 9-10\.W\.1/);
  assert.match(html, /PROPOSED · HS-LS1-1/);
  assert.match(html, /HS-LS1-5/);
  assert.match(html, /HS-LS1-7/);
  assert.match(html, /HS-LS2-3/);
  assert.match(html, /HS-LS2-4/);
  assert.match(html, /30–40 minutes/);
  assert.match(html, /8,000/);
  assert.match(html, />800</);
  assert.match(html, />80</);
  assert.match(html, />8</);
  assert.match(html, /@media print/);
  assert.equal(g.FIELDS.length, 17);
  assert.equal(g.FIELDS.filter((f) => f.required).length, 17);
  assert.deepEqual(g.FIELDS.filter((f) => f.kind === "review").map((f) => f.name), [
    "a3_quote", "a7", "b5_why", "b8"
  ]);
  assert.equal(g.FIELDS.filter((f) => f.type === "radio").length, 11);
});
