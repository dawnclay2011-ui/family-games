import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const here = dirname(fileURLToPath(import.meta.url));
const pages = [
  "index.html",
  "class-1/index.html",
  "class-2/index.html",
  "class-3/index.html",
  "class-4/index.html",
  "class-5/index.html",
  "assignment/index.html",
  "unit-test/index.html",
];
const keys = {
  "index.html": "csTrustTruthAiSyllabus",
  "class-1/index.html": "csTrustTruthAiClass1",
  "class-2/index.html": "csTrustTruthAiClass2",
  "class-3/index.html": "csTrustTruthAiClass3",
  "class-4/index.html": "csTrustTruthAiClass4",
  "class-5/index.html": "csTrustTruthAiClass5",
  "assignment/index.html": "csTrustTruthAiAssignment",
  "unit-test/index.html": "csTrustTruthAiTest",
};

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files.push(...walk(path));
    else files.push(path);
  }
  return files;
}

test("each unit page states the objective, the standard area, and finished evidence", () => {
  for (const rel of pages) {
    const html = readFileSync(join(here, rel), "utf8");
    assert.match(html, /Learning objective:/, rel);
    assert.match(html, /Indiana standard area:/, rel);
    assert.match(html, /Finished means:/, rel);
    assert.match(html, /does not award credit or a grade/, rel);
    assert.match(html, /Print \/ save as PDF/, rel);
    assert.match(html, new RegExp("data-storage-key=\"" + keys[rel] + "\""), rel);
    assert.match(html, /lesson\.js/, rel);
    assert.match(html, new RegExp("key: \"" + keys[rel] + "\""), rel);
    assert.equal(/\bCam\b/.test(html), false, rel);
    assert.equal(/answer key|model answer|strong answer/i.test(html), false, rel);
  }
});

test("pages link to each other and name no answer list", () => {
  const syllabus = readFileSync(join(here, "index.html"), "utf8");
  for (const href of ["class-1/", "class-2/", "class-3/", "class-4/", "class-5/", "assignment/", "unit-test/"]) {
    assert.match(syllabus, new RegExp("href=\"" + href + "\""), href);
  }
  const testPage = readFileSync(join(here, "unit-test/index.html"), "utf8");
  assert.match(testPage, /This page does not show answers/);
  assert.equal((testPage.match(/<h3>/g) || []).length >= 1, true);
  const lesson = readFileSync(join(here, "lesson.js"), "utf8");
  assert.match(lesson, /localStorage\.setItem/);
  const all = walk(here)
    .filter((path) => /\.(html|js|css)$/.test(path) && !path.endsWith("page-check.test.js"))
    .map((path) => readFileSync(path, "utf8"))
    .join("\n");
  assert.equal(/\b(sibling|brother|sister)\b/i.test(all), false);
  assert.equal(/answer key|model answer/i.test(all), false);
});
