/* Algebra I mid-year check-in grader.
   Accepted answers are stored only as SHA-256 hashes of normalized strings.
   This file never includes the parent answer key. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AlgebraGrade = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var FIELDS = [
    { name: "q1_answer", q: 1, label: "x =", type: "text", required: true, kind: "auto" },
    { name: "q1_work", q: 1, label: "Show your main steps:", type: "textarea", required: true, kind: "review" },
    { name: "q2_slope", q: 2, label: "Slope (m) =", type: "text", required: true, kind: "auto" },
    { name: "q2_equation", q: 2, label: "Equation (y = mx + b):", type: "text", required: true, kind: "auto" },
    { name: "q3_step", q: 3, label: "Step with the mistake (1, 2, or 3):", type: "text", required: true, kind: "auto" },
    { name: "q3_why", q: 3, label: "Why is it wrong?", type: "textarea", required: true, kind: "review" },
    { name: "q3_correct_x", q: 3, label: "Correct value of x =", type: "text", required: true, kind: "auto" },
    { name: "q4_answer", q: 4, label: "Solution (use <=, >=, <, or >):", type: "text", required: true, kind: "auto" },
    { name: "q4_work", q: 4, label: "Briefly explain what happens to the inequality sign in your final step and why:", type: "textarea", required: true, kind: "review" },
    { name: "q5_x", q: 5, label: "x =", type: "text", required: true, kind: "auto" },
    { name: "q5_y", q: 5, label: "y =", type: "text", required: true, kind: "auto" },
    { name: "q5_work", q: 5, label: "Show your setup/steps:", type: "textarea", required: true, kind: "review" },
    { name: "q6_hotdogs", q: 6, label: "Hot dogs sold:", type: "text", required: true, kind: "auto" },
    { name: "q6_pretzels", q: 6, label: "Pretzels sold:", type: "text", required: true, kind: "auto" },
    { name: "q6_work", q: 6, label: "Show the two equations you used (or how you solved it):", type: "textarea", required: true, kind: "review" },
    { name: "q7a", q: 7, label: "f(-3) =", type: "text", required: true, kind: "auto" },
    { name: "q7b", q: 7, label: "x when f(x) = -9:", type: "text", required: true, kind: "auto" },
    { name: "q8_range", q: 8, label: "Range of g(x):", type: "text", required: true, kind: "auto" },
    { name: "q8_why", q: 8, label: "Why is h not linear?", type: "textarea", required: true, kind: "review" },
    { name: "q9_answer", q: 9, label: "Simplified expression:", type: "text", required: true, kind: "auto" },
    { name: "q9_work", q: 9, label: "Show your steps:", type: "textarea", required: true, kind: "review" },
    { name: "q10_answer", q: 10, label: "Simplified polynomial:", type: "text", required: true, kind: "auto" },
    { name: "q10_work", q: 10, label: "Show your steps:", type: "textarea", required: true, kind: "review" },
    { name: "q11a", q: 11, label: "Cells after 4 hours:", type: "text", required: true, kind: "auto" },
    { name: "q11b", q: 11, label: "What 500 and 2 mean:", type: "textarea", required: true, kind: "review" },
    { name: "q12_value", q: 12, label: "Value after 5 years ($):", type: "text", required: true, kind: "auto" },
    { name: "q12_work", q: 12, label: "Show your calculation (including the unrounded value before rounding):", type: "textarea", required: true, kind: "review" },
    { name: "q13_factored", q: 13, label: "Factored form:", type: "text", required: false, kind: "auto" },
    { name: "q13_solutions", q: 13, label: "Solutions (x = ...):", type: "text", required: false, kind: "auto" },
    { name: "q14_factored", q: 14, label: "Factored form:", type: "text", required: false, kind: "auto" },
    { name: "q14_solutions", q: 14, label: "Solutions (x = ...):", type: "text", required: false, kind: "auto" },
    { name: "q14_why", q: 14, label: "Why can it have two different solutions?", type: "textarea", required: false, kind: "review" }
  ];

  var SECTIONS = [
    { id: "linear", title: "Linear Equations, Slope & Rate of Change", standard: "AI.L.1, AI.L.2, AI.L.3", items: [1, 2, 3], stretch: false },
    { id: "systems", title: "Systems of Equations & Linear Inequalities", standard: "AI.SEI.1, AI.SEI.2, AI.SEI.3", items: [4, 5, 6], stretch: false },
    { id: "functions", title: "Functions — Notation, Evaluating, Domain & Range", standard: "AI.NF.3, AI.NF.4", items: [7, 8], stretch: false },
    { id: "exponents", title: "Exponents & Polynomials", standard: "AI.NF.2, AI.QE.1", items: [9, 10], stretch: false },
    { id: "exponential", title: "Exponential Growth & Decay", standard: "AI.QE.2", items: [11, 12], stretch: false },
    { id: "stretch", title: "Stretch: Factoring & Quadratics", standard: "AI.QE.2", items: [13, 14], stretch: true }
  ];

  var ANSWER_HASH = {
    q1_answer: "ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d",
    q2_slope: "cf3bae39dd692048a8bf961182e6a34dfd323eeb0748e162eaf055107f1cb873",
    q2_equation: "65a43c4157d3f3b4c86f37e14226064aca9ec4221c5ab6b349d03a6f82b9a0fd",
    q3_step: "6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b",
    q3_correct_x: "615bdd17c2556f82f384392ea8557f8cc88b03501c759e23093ab0b2a9b5cd48",
    q4_answer: "9bc4394f5789a1870617635387c7a53b01e98ab4dcd53b8905d3313885353962",
    q5_x: "ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d",
    q5_y: "4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce",
    q6_hotdogs: "535fa30d7e25dd8a49f1536779734ec8286108d115da5045d77f3b4185d8f790",
    q6_pretzels: "785f3ec7eb32f30b90cd0fcf3657d388b5ff4297f2f9716ff66e9b69c05ddd09",
    q7a: "535fa30d7e25dd8a49f1536779734ec8286108d115da5045d77f3b4185d8f790",
    q7b: "ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d",
    q8_range: "f4ef84d62aafddca6651b3ee6c6897e7d51bf87c027aded831a7098a54d064fa",
    q9_answer: "dc61e544c538f881620c3386fdaae1d590ab2e704c8d8474cd5acf4085371ef2",
    q10_answer: "3f8ac2d0702eb8efe60b4c62c2a57098727035ac92d4ebea6cec827b38769bff",
    q11a: "ad5f9478d603fe97eae2bbff07f76fe7f18610343b5f3bc8e00945ee51b30d2c",
    q12_value: "b39bbdc3818b4c0b668e6d950c3223426168b08e897b4524a6a12db98d24dd0b",
    q13_factored: "4d935f2f4e046aadc81598b0d3fe63fc37496676d9ad8b5a994d1806fc760256",
    q13_solutions: "5cc3ec012284b76c9ebb137c692826dcba12e4cc6792de419b51667b02df4b58",
    q14_factored: "caf739a51db514e249fa5170b829eba266bc3e4644f14c5bdb7babe772cc87ff",
    q14_solutions: "f83a7653f0be70cbef89023c6ac0fe6546ce213b4527e8bdaab6d628bbb79957"
  };
  var EARLY_ROUND_HASH = "bd3a797ba948938978965781bd341bc0fc7711ed00e513b9c63a61cf3d916562";

  var FIELD_BY = {};
  FIELDS.forEach(function (f) { FIELD_BY[f.name] = f; });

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
    t = t.replace(/\u2264/g, "<=").replace(/\u2265/g, ">=");
    t = t.replace(/\u00a0/g, " ");
    t = t.trim().toLowerCase();
    t = t.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
    t = t.replace(/\s+/g, " ");
    return t;
  }

  var SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
  function applySuperscripts(t) {
    return t.replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (m) {
      var neg = m.charAt(0) === "⁻";
      var digits = "";
      for (var i = 0; i < m.length; i++) if (SUP[m.charAt(i)]) digits += SUP[m.charAt(i)];
      return "^" + (neg ? "-" : "") + digits;
    });
  }

  function canonicalNumberString(t) {
    if (!/^-?\d+(\.\d+)?$/.test(t)) return t;
    var neg = t.charAt(0) === "-";
    var u = neg ? t.slice(1) : t;
    var parts = u.split(".");
    var a = parts[0].replace(/^0+(?=\d)/, "");
    if (!a) a = "0";
    var b = parts.length > 1 ? parts[1].replace(/0+$/, "") : "";
    var out = b ? a + "." + b : a;
    if (neg && out !== "0") out = "-" + out;
    return out;
  }

  function normNumber(raw, prefixes, suffixes) {
    var t = baseNorm(raw).replace(/\$/g, "").replace(/\s+/g, "");
    t = t.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
    var prefs = prefixes.slice().sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < prefs.length; i++) {
      if (t.indexOf(prefs[i]) === 0) { t = t.slice(prefs[i].length); break; }
    }
    var sufs = suffixes.slice().sort(function (a, b) { return b.length - a.length; });
    for (i = 0; i < sufs.length; i++) {
      if (t.endsWith(sufs[i])) { t = t.slice(0, -sufs[i].length); break; }
    }
    t = t.replace(/^\+/, "");
    return canonicalNumberString(t);
  }

  function formatCoefX(m) {
    if (m === 0) return "";
    if (m === 1) return "x";
    if (m === -1) return "-x";
    return canonicalNumberString(String(m)) + "x";
  }

  function formatBinomial(m, b) {
    var xpart = formatCoefX(m);
    if (!xpart) return canonicalNumberString(String(b));
    if (b === 0) return xpart;
    if (b > 0) return xpart + "+" + canonicalNumberString(String(b));
    return xpart + canonicalNumberString(String(b));
  }

  function formatLine(m, b) {
    return "y=" + formatBinomial(m, b);
  }

  function parseLinear(expr) {
    if (!expr) return null;
    var e = expr.replace(/-/g, "+-");
    if (e.charAt(0) === "+") e = e.slice(1);
    var terms = e.split("+").filter(Boolean);
    var m = 0, b = 0, saw = false;
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      if (term.indexOf("x") !== -1) {
        var match = term.match(/^(-?\d*\.?\d*)x(?:\^(-?\d+))?$/);
        if (!match) return null;
        if (match[2] != null && Number(match[2]) !== 1) return null;
        var coef = match[1];
        if (coef === "" || coef === "+") coef = "1";
        else if (coef === "-") coef = "-1";
        var n = Number(coef);
        if (!isFinite(n)) return null;
        m += n;
        saw = true;
      } else if (/^-?\d+(\.\d+)?$/.test(term)) {
        b += Number(term);
        saw = true;
      } else return null;
    }
    if (!saw) return null;
    return { m: m, b: b };
  }

  function normEquation(raw) {
    var t = applySuperscripts(baseNorm(raw)).replace(/\s+/g, "").replace(/\*/g, "");
    t = t.replace(/^f\(x\)=/, "y=");
    if (t.indexOf("y=") !== 0) {
      if (t.indexOf("x") === -1) return t;
      t = "y=" + t;
    }
    var parsed = parseLinear(t.slice(2));
    if (!parsed) return t;
    return formatLine(parsed.m, parsed.b);
  }

  function normIneq(raw) {
    var t = baseNorm(raw).replace(/\s+/g, "");
    var m = t.match(/^x(<=|>=|<|>)([+-]?\d+(?:\.\d+)?)$/);
    if (m) return "x" + m[1] + canonicalNumberString(m[2]);
    m = t.match(/^([+-]?\d+(?:\.\d+)?)(<=|>=|<|>)x$/);
    if (m) {
      var flip = { "<=": ">=", ">=": "<=", "<": ">", ">": "<" };
      return "x" + flip[m[2]] + canonicalNumberString(m[1]);
    }
    return t;
  }

  function normStep(raw) {
    return baseNorm(raw).replace(/\s+/g, "").replace(/^step/, "").replace(/[.:)]+$/g, "");
  }

  function normRange(raw) {
    var t = baseNorm(raw).replace(/^range(ofg\(x\))?:/, "");
    t = t.replace(/[{}\[\]]/g, "").replace(/\band\b/g, ",").replace(/\s+/g, "");
    var parts = t.split(",").filter(Boolean);
    var nums = [];
    for (var i = 0; i < parts.length; i++) {
      if (!/^-?\d+(\.\d+)?$/.test(parts[i])) return t;
      nums.push(canonicalNumberString(parts[i]));
    }
    nums.sort(function (a, b) { return Number(a) - Number(b); });
    return nums.join(",");
  }

  function normExponent(raw) {
    var t = applySuperscripts(baseNorm(raw));
    t = t.replace(/\s+/g, "").replace(/\*/g, "").replace(/÷/g, "/");
    t = t.replace(/\^\((-?\d+)\)/g, "^$1").replace(/\^\{(-?\d+)\}/g, "^$1");
    t = t.replace(/[()]/g, "");
    return t;
  }

  function parsePoly(expr) {
    if (!expr) return null;
    var e = expr.replace(/-/g, "+-");
    if (e.charAt(0) === "+") e = e.slice(1);
    var terms = e.split("+").filter(Boolean);
    var coeffs = {};
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      var power = 0;
      var coef = term;
      if (term.indexOf("x") !== -1) {
        var m = term.match(/^(-?\d*\.?\d*)x(?:\^(-?\d+))?$/);
        if (!m) return null;
        coef = m[1];
        if (coef === "" || coef === "+") coef = "1";
        else if (coef === "-") coef = "-1";
        power = m[2] == null || m[2] === "" ? 1 : Number(m[2]);
      } else if (!/^-?\d+(\.\d+)?$/.test(term)) return null;
      var n = Number(coef);
      if (!isFinite(n)) return null;
      coeffs[power] = (coeffs[power] || 0) + n;
    }
    return coeffs;
  }

  function formatPoly(coeffs) {
    var powers = Object.keys(coeffs).map(Number).sort(function (a, b) { return b - a; });
    var out = "";
    for (var i = 0; i < powers.length; i++) {
      var p = powers[i];
      var c = coeffs[p];
      if (!c) continue;
      var neg = c < 0;
      var abs = Math.abs(c);
      var sign = neg ? "-" : out ? "+" : "";
      var body;
      if (p === 0) body = String(abs);
      else body = (abs === 1 ? "" : String(abs)) + (p === 1 ? "x" : "x^" + p);
      out += sign + body;
    }
    return out || "0";
  }

  function normPoly(raw) {
    var t = applySuperscripts(baseNorm(raw)).replace(/\s+/g, "").replace(/\*/g, "");
    t = t.replace(/\^\{(-?\d+)\}/g, "^$1").replace(/[()]/g, "");
    var parsed = parsePoly(t);
    if (!parsed) return t;
    return formatPoly(parsed);
  }

  function normFactored(raw) {
    var t = applySuperscripts(baseNorm(raw)).replace(/\s+/g, "").replace(/\*/g, "");
    t = t.replace(/=0$/, "");
    var factors = t.match(/\([^()]+\)/g);
    if (!factors || factors.length !== 2) return t.replace(/[()]/g, "");
    var normed = factors.map(function (f) {
      var parsed = parseLinear(f.slice(1, -1));
      if (!parsed) return f;
      return "(" + formatBinomial(parsed.m, parsed.b) + ")";
    });
    normed.sort();
    return normed.join("");
  }

  function normSolutions(raw) {
    var t = baseNorm(raw);
    t = t.replace(/\band\b/g, ",").replace(/\bor\b/g, ",");
    t = t.replace(/\s+/g, "").replace(/x=/g, "").replace(/[{}\[\]]/g, "");
    var parts = t.split(",").filter(Boolean);
    var nums = [];
    for (var i = 0; i < parts.length; i++) {
      var token = parts[i];
      if (/^-?\d+\/-?\d+$/.test(token)) {
        var bits = token.split("/");
        var den = Number(bits[1]);
        if (!den) return t;
        var val = Math.round((Number(bits[0]) / den) * 1e6) / 1e6;
        token = canonicalNumberString(String(val));
      } else if (/^-?\d+(\.\d+)?$/.test(token)) {
        token = canonicalNumberString(token);
      } else return t;
      nums.push(token);
    }
    nums.sort(function (a, b) { return Number(a) - Number(b); });
    return nums.join(",");
  }

  var NUM = {
    q1_answer: [["x="], []],
    q2_slope: [["m=", "slope="], []],
    q3_correct_x: [["x="], []],
    q5_x: [["x="], []],
    q5_y: [["y="], []],
    q6_hotdogs: [[], ["hotdogs", "hotdog"]],
    q6_pretzels: [[], ["pretzels", "pretzel"]],
    q7a: [["f(-3)="], []],
    q7b: [["x="], []],
    q11a: [[], ["cells", "cell"]],
    q12_value: [[], ["dollars", "dollar"]]
  };

  function normalizeAnswer(name, raw) {
    var field = FIELD_BY[name];
    if (!field) return baseNorm(raw);
    if (field.kind === "review") return String(raw == null ? "" : raw).trim();
    if (NUM[name]) return normNumber(raw, NUM[name][0], NUM[name][1]);
    if (name === "q2_equation") return normEquation(raw);
    if (name === "q3_step") return normStep(raw);
    if (name === "q4_answer") return normIneq(raw);
    if (name === "q8_range") return normRange(raw);
    if (name === "q9_answer") return normExponent(raw);
    if (name === "q10_answer") return normPoly(raw);
    if (name === "q13_factored" || name === "q14_factored") return normFactored(raw);
    if (name === "q13_solutions" || name === "q14_solutions") return normSolutions(raw);
    return baseNorm(raw).replace(/\s+/g, "");
  }

  function statusLabel(status) {
    if (status === "correct") return "correct";
    if (status === "incorrect") return "incorrect";
    if (status === "blank") return "blank";
    if (status === "not-attempted") return "not attempted";
    if (status === "early-rounding") return "early-rounding error";
    if (status === "review") return "For STEM Lab review";
    return status;
  }

  function gradeField(name, raw) {
    var field = FIELD_BY[name];
    var student = raw == null ? "" : String(raw);
    if (!field) return { status: "incorrect", label: "incorrect" };
    if (field.kind === "review") return { status: "review", label: "For STEM Lab review" };
    if (!student.trim()) {
      var empty = field.required ? "blank" : "not-attempted";
      return { status: empty, label: statusLabel(empty) };
    }
    var norm = normalizeAnswer(name, student);
    var hash = sha256hex(norm);
    if (hash === ANSWER_HASH[name]) return { status: "correct", label: "correct" };
    if (name === "q12_value" && hash === EARLY_ROUND_HASH) return { status: "early-rounding", label: "early-rounding error" };
    return { status: "incorrect", label: "incorrect" };
  }

  function gradeAll(answers) {
    var fields = {};
    FIELDS.forEach(function (f) {
      fields[f.name] = gradeField(f.name, answers ? answers[f.name] : "");
    });
    var sections = SECTIONS.map(function (section) {
      var correct = 0, incorrect = 0, blank = 0, notAttempted = 0, early = 0, review = 0;
      var earlyQs = [];
      section.items.forEach(function (q) {
        FIELDS.filter(function (f) { return f.q === q; }).forEach(function (f) {
          var st = fields[f.name].status;
          if (st === "correct") correct++;
          else if (st === "incorrect") incorrect++;
          else if (st === "blank") blank++;
          else if (st === "not-attempted") notAttempted++;
          else if (st === "early-rounding") { early++; if (earlyQs.indexOf(q) === -1) earlyQs.push(q); }
          else if (st === "review") review++;
        });
      });
      var autoTotal = correct + incorrect + blank + notAttempted + early;
      var span = section.items[0] === section.items[section.items.length - 1]
        ? "Q" + section.items[0]
        : "Q" + section.items[0] + "–Q" + section.items[section.items.length - 1];
      var line = section.title + " (" + span + ", " + section.standard + "): " + correct + "/" + autoTotal + " auto-graded correct";
      var notes = [];
      if (incorrect) notes.push(incorrect + " incorrect");
      if (blank) notes.push(blank + " blank");
      if (notAttempted) notes.push(notAttempted + " not attempted");
      if (early) notes.push(earlyQs.map(function (q) { return "Q" + q; }).join(", ") + " early-rounding error");
      if (notes.length) line += " (" + notes.join("; ") + ")";
      if (review) line += ". Open-ended: For STEM Lab review";
      return {
        id: section.id,
        title: section.title,
        standard: section.standard,
        items: section.items.slice(),
        stretch: section.stretch,
        correct: correct,
        incorrect: incorrect,
        blank: blank,
        notAttempted: notAttempted,
        early: early,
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
      "Course": "Algebra I (IDOE 2520)",
      "Active Time Spent": formatActive(activeSec),
      "Per-domain summary": graded.summary
    };
    FIELDS.forEach(function (field) {
      var raw = answers && answers[field.name] != null ? String(answers[field.name]) : "";
      var key = "Q" + field.q + " — " + field.label;
      report[key] = raw.trim() ? raw : "(blank)";
      var g = graded.fields[field.name];
      if (field.kind === "review") report[key + " — review"] = "For STEM Lab review";
      else report[key + " — auto-grade"] = g.label;
    });
    return { report: report, graded: graded };
  }

  return {
    FIELDS: FIELDS,
    SECTIONS: SECTIONS,
    ANSWER_HASH: ANSWER_HASH,
    EARLY_ROUND_HASH: EARLY_ROUND_HASH,
    sha256hex: sha256hex,
    normalizeAnswer: normalizeAnswer,
    gradeField: gradeField,
    gradeAll: gradeAll,
    buildReport: buildReport,
    formatActive: formatActive,
    statusLabel: statusLabel
  };
});
