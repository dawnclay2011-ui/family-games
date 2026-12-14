import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  USER_COPY,
  buildSharePayload,
  buildSummary,
  createMemoryStorage,
  emptyRecord,
  formatDateHeading,
  getDayContent,
  getMark,
  getNote,
  loadRecord,
  messageForCopy,
  messageForShare,
  parsePlan,
  resolveMaterials,
  runCopy,
  runSend,
  setMark,
  setNote,
  storageKey,
  taskMark,
  todayKey,
} from "../checklist-model.js";

const here = dirname(fileURLToPath(import.meta.url));
const daily = join(here, "..");
const repo = join(daily, "..");
const plan = JSON.parse(readFileSync(join(daily, "plans.json"), "utf8"));
const parsed = parsePlan(plan);

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files.push(...walk(path));
    else files.push(path);
  }
  return files;
}

test("plans.json is the valid single plan", () => {
  assert.equal(parsed.ok, true, parsed.errors?.join(","));
  assert.equal(parsed.plan.children.cam.firstName, "Cam");
  assert.equal(parsed.plan.children.christian.firstName, "Christian");
  assert.equal(parsed.plan.children.cam.presentation, "compact");
  assert.equal(parsed.plan.children.christian.presentation, "guided");
  const nov12 = parsed.plan.days["2026-11-12"];
  assert.equal(nov12.status, "preparing");
  assert.equal(nov12.message, "Your plan is being prepared.");
  assert.deepEqual(nov12.tasks, []);
  assert.equal(Object.values(parsed.plan.days).every((day) => day.status === "preparing"), true);
  assert.equal(parsed.plan.sample.tasks.length >= 3, true);
  for (const task of parsed.plan.sample.tasks) {
    assert.equal(task.steps.length >= 1, true);
    assert.equal(task.finishedMeans.length > 0, true);
    assert.equal(/\b(Cam|Christian)\b/.test(JSON.stringify(task)), false);
  }
});

test("sample tasks never fill a real date", () => {
  const nov12 = getDayContent(parsed.plan, "plan", "2026-11-12");
  const today = getDayContent(parsed.plan, "plan", "2026-11-07");
  const preview = getDayContent(parsed.plan, "preview", "2026-11-12");
  assert.equal(nov12.phase, "preparing");
  assert.equal(nov12.message, "Your plan is being prepared.");
  assert.equal(today.phase, "preparing");
  assert.equal(today.message, USER_COPY.preparingDefault);
  assert.deepEqual(nov12.tasks, []);
  assert.equal(preview.phase, "tasks");
  assert.equal(preview.dateKey, "sample");
  assert.equal(preview.tasks.some((task) => task.id === "sample-read-card"), true);
  assert.match(preview.banner, /not a real assignment/i);
});

test("each page uses that child's plan and falls back to the shared day", () => {
  const rawNov12 = plan.days.find((day) => day.date === "2026-11-12");
  assert.deepEqual(rawNov12, {
    date: "2026-11-12",
    status: "preparing",
    message: "Your plan is being prepared.",
  });
  assert.deepEqual(plan.sample.tasks.map((task) => task.id), [
    "sample-read-card",
    "sample-three-sentences",
    "sample-count-six",
  ]);

  for (const child of ["cam", "christian"]) {
    const nov12 = getDayContent(parsed.plan, "plan", "2026-11-12", child);
    assert.equal(nov12.phase, "preparing");
    assert.equal(nov12.message, "Your plan is being prepared.");
    assert.deepEqual(nov12.tasks, []);
  }

  const cam13 = getDayContent(parsed.plan, "plan", "2026-11-13", "cam");
  assert.equal(cam13.phase, "tasks");
  assert.deepEqual(cam13.tasks.map((task) => task.title), [
    "Finish script planning for your woods movie",
    "Word puzzles: rebus puzzles, pages 1-5",
    "Cursive practice",
    "Optional: help set up the new laptop",
  ]);
  assert.equal(cam13.tasks.length, 4);
  assert.equal(/case|Cracked Tablet|Rune Stone|Salt and Gold|case-files/i.test(JSON.stringify(cam13)), false);
  assert.equal(JSON.stringify(cam13).includes(".pdf"), false);
  assert.equal(/\b(Christian|zoo|grandpa|sanctuary)\b|food truck|food-truck|Thanksgiving/i.test(JSON.stringify(cam13)), false);

  const christian13 = getDayContent(parsed.plan, "plan", "2026-11-13", "christian");
  assert.equal(christian13.phase, "tasks");
  assert.deepEqual(christian13.tasks.map((task) => task.title), [
    "Finish your zoo vs. sanctuary paragraph",
    "Finish your grandpa interview sheet",
    "Today's shift: Food Truck Shift 3: The Register Crashed",
    "Algebra review: Review Shift: Hold the Rounding",
    "Optional: Thanksgiving budget, Worksheet A Steps 1-3",
  ]);
  const budget = christian13.tasks[4];
  assert.deepEqual(budget.materials, []);
  assert.match(budget.instruction, /scale the recipes for 6/);
  assert.match(budget.instruction, /convert units/);
  assert.match(budget.instruction, /first estimate vs\. the \$50 target/);
  assert.equal(christian13.tasks[2].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/food-truck/day3/");
  assert.equal(christian13.tasks[3].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/food-truck/review/");
  assert.match(christian13.tasks[3].instruction, /six problems with hints/);
  assert.match(christian13.tasks[3].instruction, /Round only at the end/);
  assert.match(christian13.tasks[3].instruction, /Send the report to Mom when it clears/);
  const christianText = JSON.stringify(christian13);
  assert.equal(/\bCam\b|woods movie|rebus|cursive|Mesopotamia|laptop|case-files/i.test(christianText), false);
  assert.equal(/\b(answer|score|overdue|behind)\b|\blate\b/i.test(`${christianText}\n${JSON.stringify(cam13)}`), false);
  assert.equal(getDayContent(parsed.plan, "plan", "2026-11-13").phase, "preparing");

  const movieDays = {
    "2026-11-14": {
      movie: /prep for filming/,
      title: "Today's case: Daily Case #11: The Missing Script Page",
      href: "https://dawnclay2011-ui.github.io/family-games/case-files/day11/",
      short: true,
    },
    "2026-11-15": {
      movie: /Ouabache/,
      title: "Today's case: Daily Case #12: The Shot List Mix-Up",
      href: "https://dawnclay2011-ui.github.io/family-games/case-files/day12/",
      short: true,
    },
    "2026-11-17": {
      movie: null,
      title: "Today's case: Daily Case #13: Tracks in the Mud",
      href: "https://dawnclay2011-ui.github.io/family-games/case-files/day13/",
      short: false,
      later: {
        title: "Daily Case #14: The Old Park Mystery (if there's time)",
        href: "https://dawnclay2011-ui.github.io/family-games/case-files/day14/",
      },
      puzzle: "Word Puzzles Pack 2 (printed, do with Mom): solve puzzles 17-22 and write your answers",
      parachute: true,
      christianReady: true,
    },
  };
  for (const [date, expected] of Object.entries(movieDays)) {
    const cam = getDayContent(parsed.plan, "plan", date, "cam");
    const christian = getDayContent(parsed.plan, "plan", date, "christian");
    const offset = expected.movie ? 1 : 0;
    const extras = (expected.later ? 1 : 0) + (expected.puzzle ? 1 : 0) + (expected.parachute ? 1 : 0);
    assert.equal(cam.tasks.length, offset + 1 + extras, date);
    if (expected.movie) {
      assert.equal(cam.tasks[0].title, "Woods movie: today's step");
      assert.match(cam.tasks[0].instruction, expected.movie);
    } else {
      assert.equal(cam.tasks.some((task) => task.id === "woods-movie"), false, date);
    }
    assert.equal(cam.tasks[offset].title, expected.title);
    assert.equal(cam.tasks[offset].materials[0].href, expected.href);
    assert.equal(/short case/.test(cam.tasks[offset].instruction), expected.short, date);
    let next = offset + 1;
    if (expected.later) {
      assert.equal(cam.tasks[next].title, expected.later.title);
      assert.equal(cam.tasks[next].materials[0].href, expected.later.href);
      next += 1;
    }
    if (expected.puzzle) {
      assert.equal(cam.tasks[next].title, expected.puzzle);
      assert.deepEqual(cam.tasks[next].materials, []);
      assert.equal(/https?:|report/i.test(JSON.stringify(cam.tasks[next])), false);
      next += 1;
    }
    if (expected.parachute) {
      const parachute = cam.tasks.at(-1);
      assert.equal(parachute.title, "Make a parachute for your paratrooper with Mom, then test it");
      assert.deepEqual(parachute.materials, []);
    }
    if (expected.christianReady) {
      assert.equal(christian.phase, "tasks", date);
    } else {
      assert.equal(christian.phase, "preparing", date);
      assert.equal(christian.message, "Your plan is being prepared.");
      assert.deepEqual(christian.tasks, []);
    }
    assert.equal(/\bChristian\b|case files/i.test(JSON.stringify(cam.tasks)), false);
  }

  const christian17 = getDayContent(parsed.plan, "plan", "2026-11-17", "christian");
  assert.deepEqual(christian17.tasks.map((task) => task.title), [
    "Algebra review: Review Shift: Hold the Rounding",
    "Zoo vs. sanctuary argument paragraph",
    "Make a parachute for your paratrooper with Mom, then test it",
    "Food Truck Shift 4: Fall Festival Weekend",
  ]);
  assert.equal(christian17.tasks[0].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/food-truck/review/");
  assert.deepEqual(christian17.tasks[1].materials, []);
  assert.deepEqual(christian17.tasks[2].materials, []);
  assert.equal(christian17.tasks[3].title, "Food Truck Shift 4: Fall Festival Weekend");
  assert.equal(christian17.tasks[3].instruction, "Finish Shift 4 today and send the report to Mom. It isn't done until Mom has the report.");
  assert.equal(/Optional|If you have time/i.test(christian17.tasks[3].title + christian17.tasks[3].instruction), false);
  assert.equal(christian17.tasks[3].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/food-truck/day4/");
  const christian18 = getDayContent(parsed.plan, "plan", "2026-11-18", "christian");
  assert.deepEqual(christian18.tasks.map((task) => task.id), ["hold-the-rounding", "zoo-sanctuary"]);
  assert.equal(christian18.tasks[0].title, "Finish: Algebra review: Review Shift: Hold the Rounding");
  assert.deepEqual(christian18.tasks[0].steps, [
    "Open Review Shift: Hold the Rounding.",
    "Work the six problems, using the hints.",
    "Round only at the end.",
    "Send the report to Mom when it clears.",
  ]);
  assert.equal(christian18.tasks[0].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/food-truck/review/");
  assert.equal(christian18.tasks[0].finishedMeans, "You worked the six problems, and the report was sent to Mom.");
  assert.equal(christian18.tasks[1].title, "Finish: Zoo vs. sanctuary argument paragraph");
  assert.equal(christian18.tasks[1].instruction, "Follow your printed lesson page. The sentences are your own.");
  assert.deepEqual(christian18.tasks[1].materials, []);
  assert.equal(christian18.tasks.some((task) => task.id === "parachute"), false);
  const cam18 = getDayContent(parsed.plan, "plan", "2026-11-18", "cam");
  assert.deepEqual(cam18.tasks.map((task) => task.id), ["woods-case-13", "palmer-cursive", "woods-case-14"]);
  assert.equal(cam18.tasks[0].title, "Finish: Officer Cam's Case Files, Case #13");
  assert.equal(cam18.tasks[0].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/case-files/day13/");
  assert.equal(cam18.tasks[1].title, "Finish: Palmer cursive practice sheet");
  assert.equal(cam18.tasks[1].instruction, "Finish your printed Palmer cursive sheet.");
  assert.equal(cam18.tasks[1].finishedMeans, "Your Palmer cursive sheet is finished.");
  assert.deepEqual(cam18.tasks[1].materials, []);
  assert.equal(cam18.tasks[2].title, "If there's time: Case #14");
  assert.equal(cam18.tasks[2].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/case-files/day14/");
  assert.equal(cam18.tasks.some((task) => task.id === "parachute" || /17-22|puzzle-pack/.test(task.id + task.title)), false);

  const nov16 = plan.days.find((day) => day.date === "2026-11-16");
  assert.equal(nov16.status, "preparing");
  assert.equal(nov16.message, "Your plan is being prepared.");
  const cam16 = getDayContent(parsed.plan, "plan", "2026-11-16", "cam");
  const christian16 = getDayContent(parsed.plan, "plan", "2026-11-16", "christian");
  assert.deepEqual(cam16.tasks.map((task) => task.title), [
    "Carryover: Daily Case #12: The Shot List Mix-Up",
    "Today's case: Daily Case #13: Tracks in the Mud",
    "Word Puzzles Pack 2 (printed, do with Mom): solve puzzles 11-16 and write your answers",
  ]);
  assert.equal(cam16.tasks[0].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/case-files/day12/");
  assert.equal(cam16.tasks[1].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/case-files/day13/");
  assert.equal(cam16.tasks[2].id, "puzzle-pack-11");
  assert.equal(cam16.tasks[2].completed, true);
  assert.equal(taskMark(emptyRecord(), "2026-11-16", cam16.tasks[2]), "done");
  const unchecked = setMark(emptyRecord(), {
    dateKey: "2026-11-16",
    taskId: "puzzle-pack-11",
    version: 1,
    mark: "open",
    nowIso: "t",
  });
  assert.equal(taskMark(unchecked, "2026-11-16", cam16.tasks[2]), "open");
  assert.equal(cam16.tasks.some((task) => task.id === "woods-movie"), false);
  assert.deepEqual(christian16.tasks.map((task) => task.title), [
    "Carryover: Algebra review: Review Shift: Hold the Rounding",
    "Carryover: Finish your zoo vs. sanctuary paragraph",
    "Today's shift, if there is time: Food Truck Shift 4: Fall Festival Weekend",
  ]);
  assert.equal(christian16.tasks[0].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/food-truck/review/");
  assert.deepEqual(christian16.tasks[1].materials, []);
  assert.equal(christian16.tasks[2].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/food-truck/day4/");

  const previewChristian = getDayContent(parsed.plan, "preview", "2026-11-13", "christian");
  assert.equal(previewChristian.dateKey, "sample");
  assert.equal(previewChristian.tasks[0].id, "sample-read-card");

  const sharedReady = structuredClone(plan);
  sharedReady.days.push({
    date: "2026-11-21",
    status: "ready",
    tasks: [parsed.plan.sample.tasks[0]],
    children: {
      christian: { status: "preparing", message: "Your plan is being prepared." },
    },
  });
  const readyParsed = parsePlan(sharedReady);
  assert.equal(readyParsed.ok, true, readyParsed.errors?.join(","));
  assert.equal(getDayContent(readyParsed.plan, "plan", "2026-11-21", "cam").tasks[0].id, "sample-read-card");
  assert.equal(getDayContent(readyParsed.plan, "plan", "2026-11-21").tasks[0].id, "sample-read-card");
  assert.equal(getDayContent(readyParsed.plan, "plan", "2026-11-21", "christian").phase, "preparing");
  assert.equal(getDayContent(readyParsed.plan, "plan", "2026-11-21", "christian").message, "Your plan is being prepared.");
});

test("storage is separated by child, date, and task version", () => {
  assert.notEqual(storageKey("cam", "plan"), storageKey("christian", "plan"));
  assert.notEqual(storageKey("cam", "plan"), storageKey("cam", "preview"));
  let record = emptyRecord();
  record = setMark(record, { dateKey: "2026-11-01", taskId: "copy-lines", version: 1, mark: "done", nowIso: "t1" });
  record = setNote(record, { dateKey: "2026-11-01", note: "kept from earlier" });
  const untouched = JSON.parse(JSON.stringify(record));
  record = setMark(record, { dateKey: "2026-11-02", taskId: "copy-lines", version: 1, mark: "help", nowIso: "t2" });
  record = setMark(record, { dateKey: "2026-11-01", taskId: "copy-lines", version: 2, mark: "open", nowIso: "t3" });
  assert.equal(getMark(record, "2026-11-01", "copy-lines", 1), "done");
  assert.equal(getMark(record, "2026-11-01", "copy-lines", 2), "open");
  assert.equal(getMark(record, "2026-11-02", "copy-lines", 1), "help");
  assert.equal(getMark(record, "2026-11-03", "copy-lines", 1), "open");
  assert.equal(getNote(record, "2026-11-01"), "kept from earlier");
  assert.equal(getNote(record, "2026-11-02"), "");
  assert.equal(untouched.days["2026-11-01"].tasks["copy-lines"]["1"].mark, "done");
  const round = loadRecord(JSON.stringify(record));
  assert.equal(round.readOnly, false);
  assert.equal(getMark(round.record, "2026-11-01", "copy-lines", 1), "done");
});

test("unreadable saves are not treated as checks", () => {
  assert.equal(loadRecord(null).readOnly, false);
  assert.equal(loadRecord("{").readOnly, true);
  assert.deepEqual(loadRecord("{").record, emptyRecord());
  const future = loadRecord(JSON.stringify({ schemaVersion: 2, days: { "2026-11-01": { note: "keep" } } }));
  assert.equal(future.readOnly, true);
  assert.equal(getNote(future.record, "2026-11-01"), "");
});

test("summary lists only what was marked", () => {
  const summary = buildSummary({
    firstName: "Christian",
    heading: "Sample day",
    banner: parsed.plan.sample.banner,
    phase: "tasks",
    summaryLead: parsed.plan.presentations.guided.summaryLead,
    emptyFinished: parsed.plan.presentations.guided.emptyFinished,
    note: "The last count was tricky.",
    tasks: [
      { title: "Read the sample card out loud", mark: "done" },
      { title: "Write three sentences", mark: "open" },
      { title: "Count six objects", mark: "help" },
    ],
  });
  assert.match(summary, /^Christian\nSample day/);
  assert.match(summary, /Christian, here is what you marked/);
  assert.match(summary, /You marked finished:\n- Read the sample card out loud/);
  assert.match(summary, /Still on your list:\n- Write three sentences/);
  assert.match(summary, /You asked for help:\n- Count six objects/);
  assert.match(summary, /Your note:\nThe last count was tricky\./);
  assert.equal(summary.includes("You marked every task"), false);
  assert.equal(summary.includes("Mom received"), false);
  const withProgress = buildSummary({
    firstName: "Christian",
    heading: "Tuesday, November 17, 2026",
    phase: "tasks",
    summaryLead: parsed.plan.presentations.guided.summaryLead,
    emptyFinished: parsed.plan.presentations.guided.emptyFinished,
    note: "",
    tasks: [
      { title: "Hold the Rounding", mark: "done" },
      { title: "Zoo vs. sanctuary argument paragraph", mark: "progress" },
      { title: "Make a parachute", mark: "open" },
    ],
  });
  assert.match(withProgress, /You marked finished:\n- Hold the Rounding/);
  assert.match(withProgress, /In progress:\n- Zoo vs\. sanctuary argument paragraph/);
  assert.match(withProgress, /Still on your list:\n- Make a parachute/);
  assert.equal(withProgress.includes("You marked finished:\n- Zoo vs. sanctuary"), false);
  assert.equal(withProgress.includes("You marked every task"), false);
  const savedProgress = setMark(emptyRecord(), {
    dateKey: "2026-11-17",
    taskId: "hold-the-rounding",
    version: 1,
    mark: "progress",
    nowIso: "t",
  });
  assert.equal(getMark(loadRecord(JSON.stringify(savedProgress)).record, "2026-11-17", "hold-the-rounding", 1), "progress");
  const preparing = buildSummary({
    firstName: "Cam",
    heading: "Thursday, November 12, 2026",
    phase: "preparing",
    preparingMessage: "Your plan is being prepared.",
    preparingExtra: parsed.plan.presentations.compact.preparingExtra,
    note: "   ",
    tasks: [{ title: "Read the sample card out loud", mark: "done" }],
  });
  assert.match(preparing, /Your plan is being prepared\./);
  assert.equal(preparing.includes("Read the sample card"), false);
  assert.equal(preparing.includes("You marked finished"), false);
  const allDone = buildSummary({
    firstName: "Cam",
    heading: "Sample day",
    phase: "tasks",
    summaryLead: "here is what you marked for this day.",
    emptyFinished: "You have not marked anything finished yet.",
    note: "",
    tasks: [{ title: "Count six objects", mark: "done" }],
  });
  assert.match(allDone, /You marked every task on this list finished\./);
});

test("share payload has no address and no delivery claim", async () => {
  const text = "Christian\nSample day\nYour note:\nwindow-sill-note-9421";
  const payload = buildSharePayload({ firstName: "Christian", mode: "preview", text });
  assert.deepEqual(Object.keys(payload), ["title", "text"]);
  assert.equal(payload.url, undefined);
  assert.match(payload.text, /window-sill-note-9421/);
  assert.match(messageForShare("opened"), /^Sharing options opened\./);
  assert.equal(/Mom received|was delivered/i.test(messageForShare("opened")), false);
  assert.match(messageForShare("cancelled"), /still here/);
  assert.match(messageForShare("failed"), /Copy summary/);
  assert.match(messageForShare("unsupported"), /Copy summary/);
  assert.match(messageForCopy("blocked"), /select it and copy/);

  let seen;
  assert.equal((await runSend({
    share: async (data) => { seen = data; },
    title: payload.title,
    text: payload.text,
  })).outcome, "opened");
  assert.equal(seen.url, undefined);
  const abort = new Error("nope");
  abort.name = "AbortError";
  assert.equal((await runSend({ share: async () => { throw abort; }, title: "t", text: "x" })).outcome, "cancelled");
  assert.equal((await runSend({ share: async () => { throw new Error("down"); }, title: "t", text: "x" })).outcome, "failed");
  const missing = new Error("no share");
  missing.name = "UnsupportedError";
  assert.equal((await runSend({ share: async () => { throw missing; }, title: "t", text: "x" })).outcome, "unsupported");
  assert.equal((await runSend({ share: null, title: "t", text: "x" })).outcome, "unsupported");
  let copied = "";
  assert.equal((await runCopy({ clipboard: { writeText: async (value) => { copied = value; } }, text: "hello" })).outcome, "copied");
  assert.equal(copied, "hello");
  assert.equal((await runCopy({ clipboard: { writeText: async () => { throw new Error("denied"); } }, text: "hello" })).outcome, "blocked");
  assert.equal((await runCopy({ clipboard: null, text: "hello" })).outcome, "blocked");
});

test("material links stay on safe web addresses", () => {
  const base = "https://example.test/family-games/daily/plans.json";
  const good = resolveMaterials([
    { label: "Packet", href: "https://example.com/packet.pdf" },
    { label: "Card", href: "sample-reading.html" },
    { label: "Nested", href: "materials/packet.pdf" },
  ], base);
  assert.deepEqual(good.kept.map((item) => item.href), [
    "https://example.com/packet.pdf",
    "https://example.test/family-games/daily/sample-reading.html",
    "https://example.test/family-games/daily/materials/packet.pdf",
  ]);
  const bad = [
    "javascript:alert(1)",
    "data:text/html,hi",
    "mailto:person@example.com",
    "tel:15555550123",
    "//evil.example/a",
    "../cam/index.html",
    "/christian/",
    "https://user:pass@example.com/a",
    "http://example.com/a b",
  ];
  for (const href of bad) {
    const result = resolveMaterials([{ label: "Nope", href }], base);
    assert.equal(result.kept.length, 0, href);
    assert.equal(result.dropped, 1, href);
  }
});

test("bad plans are rejected instead of shown", () => {
  const withTasks = structuredClone(plan);
  withTasks.days[0].tasks = parsed.plan.sample.tasks;
  assert.equal(parsePlan(withTasks).ok, false);
  assert.equal(parsePlan(withTasks).errors.includes("preparing_has_tasks"), true);

  const sneaky = structuredClone(plan);
  sneaky.presentations.guided.pageLead = "This one is easier.";
  assert.equal(parsePlan(sneaky).errors.includes("presentation_label"), true);

  const link = structuredClone(plan);
  link.sample.materials[0].href = "javascript:alert(1)";
  assert.equal(parsePlan(link).errors.includes("material_href"), true);

  const unknown = structuredClone(plan);
  unknown.days[0].children = { alex: { status: "preparing" } };
  assert.equal(parsePlan(unknown).errors.includes("child_day"), true);

  const childTasks = structuredClone(plan);
  childTasks.days.push({
    date: "2026-11-20",
    status: "preparing",
    message: "Your plan is being prepared.",
    children: { cam: { status: "preparing", tasks: parsed.plan.sample.tasks } },
  });
  assert.equal(parsePlan(childTasks).errors.includes("preparing_has_tasks"), true);
});

test("local dates do not shift through UTC", () => {
  assert.equal(todayKey(new Date(2026, 10, 7, 23, 30)), "2026-11-07");
  assert.equal(todayKey(new Date(2026, 10, 12, 0, 30)), "2026-11-12");
  assert.match(formatDateHeading("2026-11-12"), /Thursday, November 12, 2026/);
});

test("pages and scripts do not publish private or sibling routes", () => {
  const cam = readFileSync(join(daily, "cam/index.html"), "utf8");
  const christian = readFileSync(join(daily, "christian/index.html"), "utf8");
  const previewCam = readFileSync(join(daily, "preview/cam/index.html"), "utf8");
  const previewChristian = readFileSync(join(daily, "preview/christian/index.html"), "utf8");
  assert.match(cam, /data-child="cam"/);
  assert.match(christian, /data-child="christian"/);
  assert.equal(/\bChristian\b/.test(cam + previewCam), false);
  assert.equal(/\bCam\b/.test(christian + previewChristian), false);
  assert.match(previewCam, /data-mode="preview"/);
  assert.match(previewChristian, /data-mode="preview"/);
  for (const html of [cam, christian, previewCam, previewChristian]) {
    assert.equal(html.includes("href=\"/"), false);
    assert.equal(html.includes("src=\"/"), false);
    assert.match(html, /form-action 'none'/);
  }
  const rootIndex = readFileSync(join(repo, "index.html"), "utf8");
  // Each boy starts on his own page. The home page does not open the shared
  // daily index, a preview, or a score.
  const hrefs = [...rootIndex.matchAll(/href="([^"]*)"/g)].map((match) => match[1]);
  assert.deepEqual(hrefs, [
    "daily/cam/",
    "daily/christian/",
    "case-files/",
    "food-truck/",
  ]);
  assert.match(rootIndex, /My day: Cam/);
  assert.match(rootIndex, /My day: Christian/);
  assert.equal(rootIndex.includes("preview"), false);
  assert.equal(hrefs.some((href) => href.includes("?")), false);
  assert.equal(/\b(score|points|best|rank)\b/i.test(rootIndex), false);
  const js = readFileSync(join(daily, "checklist.js"), "utf8");
  const model = readFileSync(join(daily, "checklist-model.js"), "utf8");
  assert.equal((js.match(/fetch\(/g) || []).length, 1);
  assert.match(js, /fetch\(options\.plansUrl/);
  assert.equal(/console\.(log|debug|info|warn|error|trace)\s*\(/.test(js + model), false);
  assert.equal(/location\.(search|hash)\s*=|history\.pushState|sendBeacon|XMLHttpRequest|formsubmit|mailto:|MOM_EMAIL/.test(js + model), false);
});

test("Christian December 11 starts with the Algebra I mid-year check-in", () => {
  const raw = plan.days.find((day) => day.date === "2026-12-11");
  assert.equal(raw.status, "preparing");
  assert.equal(raw.message, "Your plan is being prepared.");
  assert.deepEqual(raw.children.cam.tasks.map((task) => task.id), [
    "handwriting",
    "detectives-report",
    "word-puzzles-pack-3",
  ]);
  assert.equal(raw.children.christian.status, "ready");
  assert.equal(raw.children.christian.tasks.length, 2);
  const [algebra, history] = raw.children.christian.tasks;
  assert.deepEqual(algebra, {
    id: "algebra-1-midyear-checkin",
    version: 1,
    title: "Algebra I: Mid-Year Check-In",
    instruction:
      "Independent mid-year check-in (12 core problems plus 2 optional stretch problems, about 20–30 minutes, no hints, single submission). Work carefully on paper and show your steps in the work boxes.",
    steps: [
      "Open the Algebra I Mid-Year Check-In link.",
      "Work through all 12 core problems on your own with no hints (write \"not sure yet\" if you truly get stuck, rather than leaving a box blank).",
      "Show your steps and reasoning in the required work boxes.",
      "Try the 2 optional stretch problems if you want a challenge.",
      "Submit your check-in once you've checked over your work.",
    ],
    finishedMeans: "Your check-in is submitted with all 12 core problems and required work boxes answered.",
    materials: [
      {
        label: "Algebra I Mid-Year Check-In",
        href: "https://dawnclay2011-ui.github.io/family-games/math/algebra-1-midyear-checkin/",
      },
    ],
  });
  assert.deepEqual(history, {
    id: "history-museum-notes",
    version: 1,
    title: "History Museum Notes, After the Tour",
    instruction:
      "Do this after the Festival of Gingerbread tour at The History Center in Fort Wayne. Use History Museum Notes, After the Tour, printed in your binder as packet p. 5 (U.S. History, USH.10.2). It takes about 15–20 minutes. Write in your own words.",
    steps: [
      "Open packet p. 5 in your binder: History Museum Notes, After the Tour.",
      "Write three things you saw on the tour, in your own words. A thing can be an artifact, a photo, a room, or a display. Add a rough date if a label gave one.",
      "Pick one fact you had an idea about before you read its label. It might be who made something, when, or what it was used for.",
      "Write what you thought before reading the label, then write what the label says.",
      "Write whether they matched. If not, write which you trust more and why. A museum label is one telling of the story, so think about whose point of view it shows.",
      "Write one question the tour didn't answer that you'd like to look into. It might be who made this, why it was kept, what happened next, or whose story isn't on the label.",
    ],
    finishedMeans:
      "Packet p. 5 is filled in, in your own words: three things you saw, one fact checked against a museum label (what you thought, what the label says, whether they matched, and which you trust more and why), and one question the tour didn't answer.",
  });
  assert.equal(/https?:|www\./.test(JSON.stringify(history)), false);
  assert.equal(/\bCam\b/.test(JSON.stringify(algebra)), false);
  assert.equal(/\bCam\b/.test(JSON.stringify(history)), false);

  const christian = getDayContent(parsed.plan, "plan", "2026-12-11", "christian");
  assert.equal(christian.phase, "tasks");
  assert.equal(christian.tasks[0].title, "Algebra I: Mid-Year Check-In");
  assert.equal(christian.tasks[0].materials[0].href, "https://dawnclay2011-ui.github.io/family-games/math/algebra-1-midyear-checkin/");
  assert.equal(christian.tasks[1].title, "History Museum Notes, After the Tour");
  assert.deepEqual(christian.tasks[1].materials, []);
  const cam = getDayContent(parsed.plan, "plan", "2026-12-11", "cam");
  assert.equal(cam.tasks.some((item) => item.id === "history-museum-notes"), false);
  assert.equal(cam.tasks.some((item) => item.id === "algebra-1-midyear-checkin"), false);
  assert.equal(cam.tasks[2].title, "Word Puzzles Pack 3: Friday half (puzzles 23-28)");
  assert.equal(getDayContent(parsed.plan, "plan", "2026-12-11").phase, "preparing");
});

test("Christian December 14 keeps the Algebra carry-forward and the English and Biology check-in", () => {
  const raw = plan.days.find((day) => day.date === "2026-12-14");
  assert.equal(raw.status, "preparing");
  assert.equal(raw.message, "Your plan is being prepared.");
  assert.deepEqual(raw.children.christian.tasks.map((task) => task.id), [
    "algebra-1-midyear-checkin",
    "english-biology-midyear-checkin",
  ]);
  assert.equal(raw.children.christian.tasks.some((task) => task.id === "know-who-you-are-spoken"), false);
  const algebra = raw.children.christian.tasks[0];
  assert.equal(algebra.title, "Algebra I: Mid-Year Check-In (carries forward from Friday)");
  assert.equal(algebra.version, 1);
  assert.equal(
    algebra.materials[0].href,
    "https://dawnclay2011-ui.github.io/family-games/math/algebra-1-midyear-checkin/"
  );
  const checkin = raw.children.christian.tasks[1];
  assert.equal(checkin.title, "English 9 + Biology I: Mid-Year Check-In");
  assert.equal(checkin.version, 1);
  assert.match(checkin.instruction, /Independent/);
  assert.match(checkin.instruction, /No hints/);
  assert.equal(checkin.finishedMeans, "Submitted with all required boxes answered.");
  assert.equal(
    checkin.materials[0].href,
    "https://dawnclay2011-ui.github.io/family-games/checkins/english-biology-midyear/"
  );
  assert.equal(/\bCam\b/.test(JSON.stringify(checkin)), false);
  const christian = getDayContent(parsed.plan, "plan", "2026-12-14", "christian");
  assert.equal(christian.phase, "tasks");
  assert.equal(christian.tasks[1].title, "English 9 + Biology I: Mid-Year Check-In");
  assert.equal(getDayContent(parsed.plan, "plan", "2026-12-14").phase, "preparing");
});

test("committed checklist copy stays free of private and unapproved topic text", () => {
  const files = walk(daily).filter((path) => !relative(daily, path).startsWith("test"));
  const visible = files.filter((path) => /\.(html|css|json|md)$/.test(path));
  const text = visible.map((path) => readFileSync(path, "utf8")).join("\n");
  const copy = Object.values(USER_COPY).join("\n");
  const shown = `${text}\n${copy}`;
  const withoutDisclaimer = shown.replaceAll("not a grade", "");
  assert.equal(/grade/i.test(withoutDisclaimer), false);
  const banned = [
    /formsubmit/i,
    /mailto:/i,
    /tel:/i,
    /javascript:/i,
    /sendBeacon/,
    /google-analytics/i,
    /gtag\(/,
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
    /\b\d{3}[-.)]\d{3}[-.]\d{4}\b/,
    /\b(custody|birthdate|birth date|adhd|dyslexia|autism|iep)\b/i,
    /\bscore\b/i,
  ];
  for (const pattern of banned) assert.equal(pattern.test(shown), false, String(pattern));
  const topic = /\b(easier|harder|younger|older|overdue|zoo)\b|food truck|food-truck|tycoon|case files/i;
  const chromeText = visible
    .filter((path) => relative(daily, path) !== "plans.json")
    .map((path) => readFileSync(path, "utf8"))
    .join("\n");
  assert.equal(topic.test(chromeText), false);
  assert.equal(topic.test(JSON.stringify(plan.sample)), false);
  assert.equal(topic.test(JSON.stringify(plan.presentations)), false);
  for (const day of plan.days) {
    const shared = {
      date: day.date,
      status: day.status,
      message: day.message,
      tasks: day.tasks,
      materials: day.materials,
    };
    assert.equal(topic.test(JSON.stringify(shared)), false, day.date);
    if (day.children?.cam) {
      const camText = day.date === "2026-11-18"
        ? JSON.stringify(day.children.cam).replace("Officer Cam's Case Files, Case #13", "")
        : JSON.stringify(day.children.cam);
      assert.equal(topic.test(camText), false, `${day.date} cam`);
    }
    const christianDecember = [
      "2026-12-10",
      "2026-12-11",
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
    ];
    if (day.date === "2026-11-13" || day.date === "2026-11-16" || day.date === "2026-11-17" || day.date === "2026-11-18") {
      assert.match(JSON.stringify(day.children.christian), /\bzoo\b/);
      assert.match(JSON.stringify(day.children.christian), /food-truck/);
    } else if (christianDecember.includes(day.date)) {
      assert.equal(day.children.christian.status, "ready", day.date);
      assert.equal(day.children.christian.tasks.length >= 1, true, day.date);
    } else {
      assert.equal(day.children?.christian, undefined, day.date);
    }
  }
  assert.match(readFileSync(join(daily, "README.md"), "utf8"), /schemaVersion/);
  assert.match(readFileSync(join(daily, "README.md"), "utf8"), /finishedMeans/);
  assert.match(readFileSync(join(daily, "README.md"), "utf8"), /plans\.json/);
});

test("memory storage can save and withhold", () => {
  const storage = createMemoryStorage();
  assert.equal(storage.read("missing"), null);
  storage.write("daily-checklist:v1:cam", "{\"schemaVersion\":1,\"days\":{}}");
  assert.match(storage.read("daily-checklist:v1:cam"), /schemaVersion/);
  storage.remove("daily-checklist:v1:cam");
  assert.equal(storage.read("daily-checklist:v1:cam"), null);
});
