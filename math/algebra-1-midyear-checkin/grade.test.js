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

const ACCEPTED = {
  q1_answer: ["5", "x=5", "x = 5", "X = 5"],
  q2_slope: ["-2", "m=-2", "m = -2", "−2", "slope = -2"],
  q2_equation: ["y=-2x+3", "y = -2x + 3", "y=3-2x", "Y = 3 - 2x"],
  q3_step: ["1", "step 1", "Step 1", "step1"],
  q3_correct_x: ["-3", "x=-3", "x = -3", "x = −3"],
  q4_answer: ["x>=-5", "x >= -5", "-5<=x", "x ≥ -5", "−5 ≤ x"],
  q5_x: ["5", "x=5", "x = 5"],
  q5_y: ["3", "y=3", "y = 3"],
  q6_hotdogs: ["23", "23 hot dogs"],
  q6_pretzels: ["22", "22 pretzels"],
  q7a: ["23", "f(-3)=23", "f(-3) = 23"],
  q7b: ["5", "x=5", "x = 5"],
  q8_range: ["{4, 7, 10, 13}", "4, 7, 10, 13", "13, 10, 7, 4"],
  q9_answer: ["2x^4/y^2", "(2x^4)/(y^2)", "(2x^4)/y^2", "2x^4/(y^2)", "2x⁴/y²"],
  q10_answer: ["x^2+11x-16", "x^2 + 11x - 16", "1x^2+11x-16", "x² + 11x − 16"],
  q11a: ["8000", "8,000", "8000 cells", "8,000 cells"],
  q12_value: ["532.45", "$532.45", "$ 532.45"],
  q13_factored: ["(x-3)(x-4)", "(x-4)(x-3)", "(x-3)(x-4)=0", "(x - 3)(x - 4) = 0"],
  q13_solutions: ["3,4", "4, 3", "3 and 4", "x=3, x=4", "x=4 and x=3", "x=3,4", "x=4,3"],
  q14_factored: ["(2x-3)(x+4)", "(x+4)(2x-3)", "(2x - 3)(x + 4) = 0"],
  q14_solutions: ["3/2, -4", "-4, 3/2", "1.5, -4", "x=3/2 and x=-4", "x=-4, x=1.5", "x=1.5 and x=-4"]
};

function nodeHash(s) {
  return createHash("sha256").update(s).digest("hex");
}

test("sha256 matches Node crypto", () => {
  assert.equal(g.sha256hex("abc"), nodeHash("abc"));
  assert.equal(g.sha256hex(""), nodeHash(""));
  assert.equal(g.sha256hex("5"), nodeHash("5"));
});

test("accepted forms normalize together and match the stored hash", () => {
  for (const [name, forms] of Object.entries(ACCEPTED)) {
    const norms = forms.map((form) => g.normalizeAnswer(name, form));
    assert.equal(new Set(norms).size, 1, name + " split into " + norms.join(" | "));
    const hash = nodeHash(norms[0]);
    assert.equal(g.ANSWER_HASH[name], hash, name);
    for (const form of forms) {
      assert.equal(g.gradeField(name, form).status, "correct", name + " / " + form);
    }
  }
});

test("near misses are not marked correct", () => {
  assert.equal(g.gradeField("q1_answer", "4").status, "incorrect");
  assert.equal(g.gradeField("q2_equation", "y=-2x+4").status, "incorrect");
  assert.equal(g.gradeField("q4_answer", "x<=-5").status, "incorrect");
  assert.equal(g.gradeField("q8_range", "{4, 7, 10}").status, "incorrect");
  assert.equal(g.gradeField("q9_answer", "2x^4y^-2").status, "incorrect");
  assert.equal(g.gradeField("q10_answer", "x^2+11x+16").status, "incorrect");
  assert.equal(g.gradeField("q12_value", "532.4").status, "incorrect");
  assert.equal(g.gradeField("q13_solutions", "3").status, "incorrect");
});

test("Q12 early rounding is flagged and is not correct", () => {
  for (const raw of ["528", "528.00", "$528.00", "$528", "528.0"]) {
    assert.equal(g.gradeField("q12_value", raw).status, "early-rounding", raw);
    assert.equal(g.normalizeAnswer("q12_value", raw), "528");
  }
});

test("blank core fields and blank stretch fields are different", () => {
  assert.equal(g.gradeField("q1_answer", "   ").status, "blank");
  assert.equal(g.gradeField("q13_factored", "").status, "not-attempted");
  assert.equal(g.gradeField("q14_why", "").label, "For STEM Lab review");
  assert.equal(g.gradeField("q1_work", "I tried distributing.").label, "For STEM Lab review");
});

test("per-domain summary counts core, stretch, review, and early rounding", () => {
  const answers = {};
  for (const [name, forms] of Object.entries(ACCEPTED)) answers[name] = forms[0];
  g.FIELDS.filter((f) => f.kind === "review").forEach((f) => {
    answers[f.name] = "Shown work for " + f.name;
  });
  const perfect = g.gradeAll(answers);
  const byId = Object.fromEntries(perfect.sections.map((s) => [s.id, s]));
  assert.deepEqual([byId.linear.correct, byId.linear.autoTotal], [5, 5]);
  assert.deepEqual([byId.systems.correct, byId.systems.autoTotal], [5, 5]);
  assert.deepEqual([byId.functions.correct, byId.functions.autoTotal], [3, 3]);
  assert.deepEqual([byId.exponents.correct, byId.exponents.autoTotal], [2, 2]);
  assert.deepEqual([byId.exponential.correct, byId.exponential.autoTotal], [2, 2]);
  assert.deepEqual([byId.stretch.correct, byId.stretch.autoTotal], [4, 4]);
  assert.match(perfect.summary, /Linear Equations, Slope & Rate of Change \(Q1–Q3, AI\.L\.1, AI\.L\.2, AI\.L\.3\): 5\/5 auto-graded correct/);
  assert.match(perfect.summary, /Open-ended: For STEM Lab review/);
  assert.doesNotMatch(perfect.summary, /y=-2x\+3/);
  assert.doesNotMatch(perfect.summary, /2x\^4\/y\^2/);
  assert.doesNotMatch(perfect.summary, /532\.45/);

  answers.q12_value = "$528.00";
  answers.q13_factored = "";
  answers.q13_solutions = "";
  answers.q14_factored = "";
  answers.q14_solutions = "";
  const mixed = g.gradeAll(answers);
  const exp = mixed.sections.find((s) => s.id === "exponential");
  const stretch = mixed.sections.find((s) => s.id === "stretch");
  assert.equal(exp.correct, 1);
  assert.equal(exp.early, 1);
  assert.match(exp.line, /1\/2 auto-graded correct \(Q12 early-rounding error\)/);
  assert.equal(stretch.notAttempted, 4);
  assert.match(stretch.line, /0\/4 auto-graded correct \(4 not attempted\)/);

  const built = g.buildReport(answers, 18 * 60 + 40);
  assert.equal(built.report["Course"], "Algebra I (IDOE 2520)");
  assert.equal(built.report["Active Time Spent"], "18 min 40 sec");
  assert.equal(built.report["Per-domain summary"], mixed.summary);
  assert.equal(built.report["Q1 — x ="], "5");
  assert.equal(built.report["Q1 — x = — auto-grade"], "correct");
  assert.equal(built.report["Q1 — Show your main steps: — review"], "For STEM Lab review");
  assert.equal(built.report["Q12 — Value after 5 years ($): — auto-grade"], "early-rounding error");
  assert.equal(built.report["Q8 — Why is h not linear? — review"], "For STEM Lab review");
  assert.equal(built.report["Q13 — Factored form: — auto-grade"], "not attempted");
  assert.equal(built.report["Q14 — Why can it have two different solutions? — review"], "For STEM Lab review");
  for (let n = 1; n <= 14; n++) {
    const keys = Object.keys(built.report).filter((k) => k.startsWith("Q" + n + " "));
    assert.ok(keys.length >= 2, "missing Q" + n);
  }
  assert.equal(built.report["Q12 — Value after 5 years ($):"], "$528.00");
  assert.equal(JSON.stringify(built.report).includes("532.45"), false);
});

test("active time formatting", () => {
  assert.equal(g.formatActive(0), "0 min 0 sec");
  assert.equal(g.formatActive(18 * 60 + 40), "18 min 40 sec");
  assert.equal(g.formatActive(18 * 60 + 40.9), "18 min 40 sec");
  assert.equal(g.formatActive(3661), "1 hr 1 min 1 sec");
});

test("student page keeps the answer key out of the source", () => {
  const files = ["grade.js", "checkin.js", "index.html"].map((name) => readFileSync(join(here, name), "utf8"));
  const banned = [
    "y=-2x+3",
    "y=3-2x",
    "2x^4/y^2",
    "x^2+11x-16",
    "532.45",
    "532.446375",
    "(x-3)(x-4)",
    "(2x-3)(x+4)",
    "4,7,10,13",
    "x>=-5",
    "8000"
  ];
  for (const src of files) {
    for (const secret of banned) assert.equal(src.includes(secret), false, secret);
  }
});

test("page markup matches the 14-problem check-in", () => {
  const html = readFileSync(join(here, "index.html"), "utf8");
  const intro = html.match(/id="intro">([^<]+)</);
  assert.ok(intro);
  assert.equal(intro[1], "This is an independent mid-year check-in across Algebra I. There are 12 core problems and 2 stretch problems at the end. There are no hints and no retries — just show what you actually know right now. A basic or scientific calculator is fine for arithmetic, but show your setup or steps where asked. If you aren't sure on a problem, write what you tried or \"not sure yet\" instead of guessing wildly. That helps us skip what you already own and spend time only where it counts.");
  for (let n = 1; n <= 14; n++) assert.match(html, new RegExp('data-q="' + n + '"'));
  assert.match(html, /Section 1: Linear Equations, Slope &amp; Rate of Change/);
  assert.match(html, /Section 2: Systems of Equations &amp; Linear Inequalities/);
  assert.match(html, /Section 3: Functions — Notation, Evaluating, Domain &amp; Range/);
  assert.match(html, /Section 4: Exponents &amp; Polynomials/);
  assert.match(html, /Section 5: Exponential Growth &amp; Decay/);
  assert.match(html, /Section 6: Stretch Problems — Factoring &amp; Quadratics/);
  assert.match(html, /IDOE 2520/);
  assert.match(html, /20–30 minutes/);
  assert.match(html, /@media print/);
  assert.equal(g.FIELDS.length, 32);
  assert.equal(g.FIELDS.filter((f) => f.required).length, 27);
  assert.equal(g.FIELDS.filter((f) => !f.required).length, 5);
  assert.deepEqual(g.FIELDS.filter((f) => f.kind === "review").map((f) => f.name), [
    "q1_work", "q3_why", "q4_work", "q5_work", "q6_work", "q8_why",
    "q9_work", "q10_work", "q11b", "q12_work", "q14_why"
  ]);
});
