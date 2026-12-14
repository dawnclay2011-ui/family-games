/* English 9 + Biology I mid-year check-in grader.
   Accepted answers are stored only as SHA-256 hashes of normalized strings.
   This file never includes the parent answer key. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ElaBioGrade = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var UNSURE = "I'm not sure yet";

  function choice(value, text) {
    return { value: value, text: text };
  }

  function withUnsure(options) {
    return options.concat([choice("unsure", UNSURE)]);
  }

  var FIELDS = [
    {
      name: "a1", q: "A1", label: "Central idea", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "Rings are only decoration, and the snow is there so the rings can be photographed."),
        choice("b", "Rings record age and hard years, and that record can change how a person sees living trees."),
        choice("c", "Drought always kills an oak, and the old logging road should be closed for good."),
        choice("d", "The family owns the woodlot, and nobody carried a phone when the oak was a sapling.")
      ])
    },
    {
      name: "a2", q: "A2", label: "Word choice and tone", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "It jokes about the damage, as if the injury is funny."),
        choice("b", "It sounds panicked, as if the oak is about to collapse."),
        choice("c", "It sounds steady and respectful, as if the injury is something the tree lived through."),
        choice("d", "It sounds angry at Mara for looking at the stump.")
      ])
    },
    {
      name: "a3", q: "A3", label: "Inference", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "The rings prove the uncle made up the story about the drought."),
        choice("b", "The oak stopped adding wood forever once it was about twenty years old."),
        choice("c", "If you look closely, a stump can hold full written sentences."),
        choice("d", "Growth nearly stopped in those years. The drought fits, but the wood never writes the word drought.")
      ])
    },
    { name: "a3_quote", q: "A3", label: "Quoted line", type: "textarea", required: true, kind: "review", rows: 4 },
    {
      name: "a4", q: "A4", label: "Vocabulary in context: pinched", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "became much narrower"),
        choice("b", "were painted a darker color"),
        choice("c", "fell off the stump"),
        choice("d", "were counted twice by mistake")
      ])
    },
    {
      name: "a5", q: "A5", label: "Text structure", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "She tells the oak's life backward, in equal scenes, from the cut back to the sprout."),
        choice("b", "She compares three kinds of trees and ranks them from strongest to weakest."),
        choice("c", "She moves from the tree's age, to what ring width shows, to what the scar shows, and then to why the record matters for living trees."),
        choice("d", "She lists logging laws and then argues for a new rule.")
      ])
    },
    {
      name: "a6", q: "A6", label: "Purpose of the ending", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "It proves that nobody should ever cut down a tree."),
        choice("b", "It admits a limit, then shows why the record in the rings still matters."),
        choice("c", "It advertises the notebook Mara uses."),
        choice("d", "It gives the steps for planting a new oak.")
      ])
    },
    { name: "a7", q: "A7", label: "Written response", type: "textarea", required: true, kind: "review", rows: 8 },
    {
      name: "b1", q: "B1", label: "Where a protein is assembled", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "Cell wall"),
        choice("b", "Large central vacuole"),
        choice("c", "Ribosome"),
        choice("d", "Chloroplast")
      ])
    },
    {
      name: "b2", q: "B2", label: "Chloroplast and mitochondrion", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "Both the chloroplast and the mitochondrion only store extra water for the cell."),
        choice("b", "A chloroplast releases usable energy from food, and a mitochondrion captures light and stores it in food molecules."),
        choice("c", "Animal cells rely on chloroplasts, and plant cells do not have mitochondria."),
        choice("d", "A chloroplast captures light energy and stores it in food molecules, and a mitochondrion releases usable energy from food molecules.")
      ])
    },
    { name: "b3", q: "B3", label: "Photosynthesis products", type: "text", required: true, kind: "auto", norm: "phrase" },
    {
      name: "b4", q: "B4", label: "Cellular respiration", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "Light energy is stored in the cell for the first time."),
        choice("b", "Bonds in food molecules and oxygen are broken, new compounds form, and the cell gains a net transfer of usable energy."),
        choice("c", "The cell destroys energy so it can stay cool."),
        choice("d", "Food is copied straight into a strand of DNA.")
      ])
    },
    { name: "b5_gas", q: "B5", label: "Gas that inflates the balloon", type: "text", required: true, kind: "auto", norm: "phrase" },
    { name: "b5_why", q: "B5", label: "Why the balloon inflates", type: "textarea", required: true, kind: "review", rows: 4 },
    {
      name: "b6", q: "B6", label: "What a gene's base order determines", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "Only the color of the cell wall, with no change to the protein"),
        choice("b", "How much sunlight the cell can reflect"),
        choice("c", "The order of amino acids, which affects the protein's shape and the job it can do"),
        choice("d", "The number of cells in the body, not the protein itself")
      ])
    },
    {
      name: "b7", q: "B7", label: "Energy in the shrews compared with the grasshoppers", type: "radio", required: true, kind: "auto", norm: "letter",
      options: withUnsure([
        choice("a", "about 1/100"),
        choice("b", "about 1/10"),
        choice("c", "about the same amount"),
        choice("d", "about 10 times as much")
      ])
    },
    { name: "b8", q: "B8", label: "Why stored energy drops at each step", type: "textarea", required: true, kind: "review", rows: 5 }
  ];

  var SECTIONS = [
    { id: "ela-ideas", title: "English: central ideas, tone, and inference", standard: "9-10.RC.4, 9-10.RC.13, 9-10.RC.1", items: ["A1", "A2", "A3"] },
    { id: "ela-craft", title: "English: vocabulary, structure, and purpose", standard: "9-10.RC.9, 9-10.RC.5, 9-10.RC.6", items: ["A4", "A5", "A6"] },
    { id: "ela-write", title: "English: written response", standard: "PROPOSED 9-10.W.1", items: ["A7"] },
    { id: "bio-cells", title: "Biology: cell structure and energy organelles", standard: "HS-LS1-1 (PROPOSED), HS-LS1-5, HS-LS1-7", items: ["B1", "B2"] },
    { id: "bio-photo", title: "Biology: photosynthesis and cellular respiration", standard: "HS-LS1-5, HS-LS1-7", items: ["B3", "B4"] },
    { id: "bio-yeast", title: "Biology: yeast, gas, and the balloon", standard: "HS-LS2-3", items: ["B5"] },
    { id: "bio-dna", title: "Biology: DNA and protein", standard: "HS-LS1-1", items: ["B6"] },
    { id: "bio-eco", title: "Biology: energy flow in an ecosystem", standard: "HS-LS2-4", items: ["B7", "B8"] }
  ];

  var ANSWER_HASH = {
    a1: ["3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d"],
    a2: ["2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6"],
    a3: ["18ac3e7343f016890c510e93f935261169d9e3f565436429830faf0934f4f8e4"],
    a4: ["ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb"],
    a5: ["2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6"],
    a6: ["3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d"],
    b1: ["2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6"],
    b2: ["18ac3e7343f016890c510e93f935261169d9e3f565436429830faf0934f4f8e4"],
    b3: [
      "600d78f2055628db7d7df5ee4834043375b7ad03f2e963350d2146b0744381c9",
      "4f5dfc8114684b389dbad9094aaaa07d6b3487b2a49b7cfa18cbea240f0b88c2",
      "b009686abea8ccfa4d88f1383c96912f5b7b4f9b81a3883d89a55a4e611911e8",
      "dea2fcf05c4873bb13d05fc36897df5a5be365e4983716b79818e128f3a1030a",
      "34e9655d1d2d3a74755085a3e9fa4aff1bf7a6aaad958b32fda698bbace881a3",
      "72bef6baeb7e19dbebbbbe86be8cc19aceec6c4a703b24bbab001699a92239de",
      "064714ee4f7e4c9125fd2104e0e5d7fa71311340badd6299b0fb3880bb22cfc7",
      "6ba0dbc30e408e5f3cafc692e853ac00eb55aef352ed2a6d8dc91aada14d9cd4",
      "598c0bce40f68a92e3f4bc219b09614a17d8cafe5c645d10371fb6fd7fd54612",
      "8083247e5e3a41fc188f7e07a2ad6c44851d76a2862ea950d856059db2d88934",
      "892ebf619322c066990c3366ebb18ced9d4f0b0491392f4c63e9561c7c44c41b",
      "793df34780cf70ced22798d3d747591d64cb5d686908f56a8ff8628ab77a867f",
      "a84f02cf97fad22a446432b0a0165101aa9e1457b3f664436aa0dc74eccdc1c4"
    ],
    b4: ["3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d"],
    b5_gas: [
      "ddf74783a6568c47ff2cc7906d8bc06f320c17db02cc7ea0a95ccea39247327e",
      "b6483f69d2e826174411d8b021baa7e9f1c3fa95a16f49f1ecc0ac2c4f602c2f",
      "06c09605022d1166d220ae42ea3da422f9ba9338fafa46208cb2effd675bc709"
    ],
    b6: ["2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6"],
    b7: ["3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d"]
  };

  var FIELD_BY = {};
  FIELDS.forEach(function (f) { FIELD_BY[f.name] = f; });

  var FILLER = {
    and: 1, the: 1, a: 1, an: 1, of: 1, plus: 1, with: 1, both: 1, main: 1, two: 1,
    product: 1, products: 1, are: 1, is: 1, produced: 1, gas: 1, gases: 1, that: 1,
    it: 1, makes: 1, make: 1, from: 1, during: 1, this: 1, in: 1, to: 1, by: 1, for: 1, its: 1
  };

  function frac32(x) {
    return Math.floor((x - Math.floor(x)) * 4294967296) >>> 0;
  }
  function firstPrimes(n) {
    var out = [];
    for (var c = 2; out.length < n; c++) {
      var prime = true;
      for (var i = 2; i * i <= c; i++) if (c % i === 0) { prime = false; break; }
      if (prime) out.push(c);
    }
    return out;
  }
  var PRIMES = firstPrimes(64);
  var K = PRIMES.map(function (p) { return frac32(Math.cbrt(p)); });
  var HINIT = PRIMES.slice(0, 8).map(function (p) { return frac32(Math.sqrt(p)); });

  function rotr(n, x) { return (x >>> n) | (x << (32 - n)); }

  function sha256hex(str) {
    var bytes = new TextEncoder().encode(String(str));
    var len = bytes.length;
    var padLen = len + 1 + 8;
    var rem = padLen % 64;
    if (rem) padLen += 64 - rem;
    var buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[len] = 0x80;
    var view = new DataView(buf.buffer);
    view.setUint32(padLen - 8, Math.floor(len / 0x20000000));
    view.setUint32(padLen - 4, (len << 3) >>> 0);
    var h0 = HINIT[0], h1 = HINIT[1], h2 = HINIT[2], h3 = HINIT[3];
    var h4 = HINIT[4], h5 = HINIT[5], h6 = HINIT[6], h7 = HINIT[7];
    var w = new Uint32Array(64);
    for (var i = 0; i < padLen; i += 64) {
      for (var t = 0; t < 16; t++) w[t] = view.getUint32(i + t * 4);
      for (t = 16; t < 64; t++) {
        var s0 = rotr(7, w[t - 15]) ^ rotr(18, w[t - 15]) ^ (w[t - 15] >>> 3);
        var s1 = rotr(17, w[t - 2]) ^ rotr(19, w[t - 2]) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (t = 0; t < 64; t++) {
        var S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        var S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(function (x) {
      return x.toString(16).padStart(8, "0");
    }).join("");
  }

  function baseNorm(s) {
    var t = String(s == null ? "" : s);
    t = t.replace(/[\u2212\u2013\u2014]/g, "-");
    t = t.replace(/\u00a0/g, " ");
    t = t.trim().toLowerCase();
    t = t.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
    t = t.replace(/\s+/g, " ");
    return t;
  }

  function cleaned(raw) {
    var t = baseNorm(raw);
    t = t.replace(/[\u2080-\u2089]/g, function (ch) {
      return String(ch.charCodeAt(0) - 0x2080);
    });
    t = t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (ch) {
      return "0123456789"["⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)];
    });
    t = t.replace(/['’]/g, "");
    t = t.replace(/[^a-z0-9]+/g, " ");
    t = t.replace(/\s+/g, " ").trim();
    return t;
  }

  function isNotSure(raw) {
    var t = cleaned(raw);
    return t === "not sure yet" || t === "not sure" || t === "im not sure yet" ||
      t === "i am not sure" || t === "i am not sure yet" || t === "idk" ||
      t === "i dont know" || t === "i do not know" || t === "unsure" ||
      t === "no idea" || t === "i am unsure" || t === "dont know";
  }

  function normLetter(raw) {
    var t = cleaned(raw).replace(/^option\s+/, "");
    if (/^[a-d]$/.test(t)) return t;
    return t;
  }

  function normPhrase(raw) {
    var t = cleaned(raw).replace(/\b([a-z]{1,3})\s+(\d)\b/g, "$1$2");
    var words = t.split(" ").filter(function (w) { return w && !FILLER[w]; });
    words.sort();
    return words.join(" ");
  }

  function normalizeAnswer(name, raw) {
    var field = FIELD_BY[name];
    if (!field || field.kind === "review") return String(raw == null ? "" : raw).trim();
    if (field.norm === "letter") return normLetter(raw);
    return normPhrase(raw);
  }

  function optionText(field, value) {
    var options = field.options || [];
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === value) return options[i].text;
    }
    return "";
  }

  function displayAnswer(field, raw) {
    var student = raw == null ? "" : String(raw);
    if (!student.trim()) return "(blank)";
    if (field.type === "radio") {
      var text = optionText(field, student.trim());
      return text || student.trim();
    }
    return student;
  }

  function statusLabel(status) {
    if (status === "correct") return "correct";
    if (status === "incorrect") return "incorrect";
    if (status === "blank") return "blank";
    if (status === "not-sure") return "not sure yet";
    if (status === "review") return "For parent review";
    return status;
  }

  function gradeField(name, raw) {
    var field = FIELD_BY[name];
    var student = raw == null ? "" : String(raw);
    if (!field) return { status: "incorrect", label: "incorrect" };
    if (field.kind === "review") return { status: "review", label: "For parent review" };
    if (!student.trim()) return { status: "blank", label: "blank" };
    if (isNotSure(student)) return { status: "not-sure", label: "not sure yet" };
    var norm = normalizeAnswer(name, student);
    var hash = sha256hex(norm);
    var accepted = ANSWER_HASH[name] || [];
    if (accepted.indexOf(hash) !== -1) return { status: "correct", label: "correct" };
    return { status: "incorrect", label: "incorrect" };
  }

  function gradeAll(answers) {
    var fields = {};
    FIELDS.forEach(function (f) {
      fields[f.name] = gradeField(f.name, answers ? answers[f.name] : "");
    });
    var sections = SECTIONS.map(function (section) {
      var correct = 0, incorrect = 0, blank = 0, notSure = 0, review = 0;
      section.items.forEach(function (q) {
        FIELDS.filter(function (f) { return f.q === q; }).forEach(function (f) {
          var st = fields[f.name].status;
          if (st === "correct") correct++;
          else if (st === "incorrect") incorrect++;
          else if (st === "blank") blank++;
          else if (st === "not-sure") notSure++;
          else if (st === "review") review++;
        });
      });
      var autoTotal = correct + incorrect + blank + notSure;
      var span = section.items.length === 1
        ? section.items[0]
        : section.items[0] + "–" + section.items[section.items.length - 1];
      var line = section.title + " (" + span + ", " + section.standard + "): ";
      if (!autoTotal) {
        line += "open-ended, for parent review";
      } else {
        line += correct + "/" + autoTotal + " auto-graded correct";
        var notes = [];
        if (incorrect) notes.push(incorrect + " incorrect");
        if (blank) notes.push(blank + " blank");
        if (notSure) notes.push(notSure + " not sure yet");
        if (notes.length) line += " (" + notes.join("; ") + ")";
        if (review) line += ". Open-ended: For parent review";
      }
      return {
        id: section.id,
        title: section.title,
        standard: section.standard,
        items: section.items.slice(),
        correct: correct,
        incorrect: incorrect,
        blank: blank,
        notSure: notSure,
        review: review,
        autoTotal: autoTotal,
        line: line
      };
    });
    return { fields: fields, sections: sections, summary: sections.map(function (s) { return s.line; }).join("\n") };
  }

  function formatActive(seconds) {
    var s = Math.max(0, Math.floor(Number(seconds) || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    if (h) return h + " hr " + m + " min " + sec + " sec";
    return m + " min " + sec + " sec";
  }

  function buildReport(answers, activeSec) {
    var graded = gradeAll(answers || {});
    var report = {
      "Course": "English 9 + Biology I",
      "Active Time Spent": formatActive(activeSec),
      "Per-domain summary": graded.summary
    };
    FIELDS.forEach(function (field) {
      var raw = answers && answers[field.name] != null ? String(answers[field.name]) : "";
      var key = field.q + " — " + field.label;
      report[key] = displayAnswer(field, raw);
      var g = graded.fields[field.name];
      if (field.kind === "review") report[key + " — review"] = "For parent review";
      else report[key + " — auto-grade"] = g.label;
    });
    return { report: report, graded: graded };
  }

  return {
    FIELDS: FIELDS,
    SECTIONS: SECTIONS,
    ANSWER_HASH: ANSWER_HASH,
    sha256hex: sha256hex,
    normalizeAnswer: normalizeAnswer,
    isNotSure: isNotSure,
    gradeField: gradeField,
    gradeAll: gradeAll,
    buildReport: buildReport,
    formatActive: formatActive,
    statusLabel: statusLabel,
    displayAnswer: displayAnswer
  };
});
