/* Student page for the English 9 + Biology I mid-year check-in.
   Saves answers, tracks active time, and sends one FormSubmit report.
   Scores stay in the report payload. They are not drawn on the page. */
(function () {
  "use strict";

  var G = window.ElaBioGrade;
  var PREVIEW = false;
  try { PREVIEW = new URLSearchParams(location.search).get("preview") === "1"; } catch (e) {}
  var KEY = PREVIEW ? "ela-bio-midyear-2026-12-14-preview" : "ela-bio-midyear-2026-12-14";

  var REPORT_SUBJECT = "Game Report: Christian – English 9 + Biology I Mid-Year Check-In";
  var REPORT_PLAYER = "Christian (age 14)";
  var REPORT_GAME = "English 9 + Biology I Mid-Year Check-In";
  var MOM_EMAIL = "8caedc1e9653325b52b367e2e172d2a3";
  var REPORT_URL = "https://formsubmit.co/ajax/" + MOM_EMAIL;

  var state = { v: 1, answers: {}, activeSec: 0, submittedAt: null, reportDate: null };
  var sending = false;
  var lastInteract = 0;
  var lastTick = (typeof performance !== "undefined" ? performance.now() : Date.now());
  var lastSavedWhole = 0;
  var lastPayload = null;

  function byId(id) { return document.getElementById(id); }

  function renderFields() {
    document.querySelectorAll(".problem").forEach(function (art) {
      var q = art.getAttribute("data-q");
      var host = art.querySelector(".fields");
      G.FIELDS.filter(function (f) { return f.q === q; }).forEach(function (f) {
        if (f.type === "radio") {
          var set = document.createElement("fieldset");
          set.id = f.name;
          set.className = "field";
          var legend = document.createElement("legend");
          legend.textContent = "Choose one.";
          set.appendChild(legend);
          f.options.forEach(function (opt, index) {
            var label = document.createElement("label");
            label.className = "choice";
            var input = document.createElement("input");
            input.type = "radio";
            input.name = f.name;
            input.id = f.name + "_" + opt.value;
            input.value = opt.value;
            if (f.required && index === 0) input.required = true;
            input.setAttribute("data-q", q);
            var span = document.createElement("span");
            span.textContent = opt.text;
            label.appendChild(input);
            label.appendChild(span);
            set.appendChild(label);
          });
          host.appendChild(set);
          return;
        }
        var wrap = document.createElement("div");
        wrap.className = "field";
        var label = document.createElement("label");
        label.htmlFor = f.name;
        label.textContent = f.kind === "review" ? f.label + ":" : f.label + ":";
        if (f.name === "a3_quote") label.textContent = "Quote one line or sentence from the passage that supports your choice:";
        if (f.name === "a7") label.textContent = "Your response:";
        if (f.name === "b3") label.textContent = "Two main products:";
        if (f.name === "b5_gas") label.textContent = "What does the yeast give off that makes the balloon inflate?";
        if (f.name === "b5_why") label.textContent = "Why does that make the balloon get bigger?";
        if (f.name === "b8") label.textContent = "Your explanation:";
        var input = document.createElement(f.type === "textarea" ? "textarea" : "input");
        if (input.tagName === "INPUT") input.type = "text";
        input.id = f.name;
        input.name = f.name;
        input.autocomplete = "off";
        input.spellcheck = f.kind === "review";
        if (f.rows) input.rows = f.rows;
        if (f.required) input.required = true;
        input.setAttribute("data-q", q);
        wrap.appendChild(label);
        wrap.appendChild(input);
        host.appendChild(wrap);
      });
    });
  }

  function fieldBox(f) {
    return byId(f.name);
  }

  function readControl(f) {
    if (f.type === "radio") {
      var checked = document.querySelector('input[name="' + f.name + '"]:checked');
      return checked ? checked.value : "";
    }
    var el = byId(f.name);
    return el ? el.value : "";
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || saved.v !== 1) return;
      state.answers = saved.answers && typeof saved.answers === "object" ? saved.answers : {};
      state.activeSec = Number(saved.activeSec) || 0;
      state.submittedAt = saved.submittedAt || null;
      state.reportDate = saved.reportDate || null;
    } catch (e) {}
    lastSavedWhole = Math.floor(state.activeSec);
  }

  function fill() {
    G.FIELDS.forEach(function (f) {
      var saved = state.answers && state.answers[f.name] != null ? String(state.answers[f.name]) : "";
      if (!saved) return;
      if (f.type === "radio") {
        var input = byId(f.name + "_" + saved);
        if (input) input.checked = true;
        return;
      }
      var el = byId(f.name);
      if (el) el.value = saved;
    });
    renderTime();
  }

  function readAnswers() {
    var answers = {};
    G.FIELDS.forEach(function (f) {
      if (f.type === "radio") {
        var set = byId(f.name);
        if (!set) {
          answers[f.name] = state.answers[f.name] || "";
          return;
        }
        var checked = set.querySelector("input:checked");
        answers[f.name] = checked ? checked.value : "";
        return;
      }
      var el = byId(f.name);
      answers[f.name] = el ? el.value : (state.answers[f.name] || "");
    });
    return answers;
  }

  function persist() {
    state.answers = readAnswers();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function renderTime() {
    var node = byId("activeTime");
    if (node) node.textContent = G.formatActive(state.activeSec);
  }

  function markInteract() { lastInteract = Date.now(); }

  function tick() {
    var now = typeof performance !== "undefined" ? performance.now() : Date.now();
    var dt = Math.min(2, (now - lastTick) / 1000);
    lastTick = now;
    if (state.submittedAt) return;
    var visible = document.visibilityState === "visible";
    var recent = lastInteract && (Date.now() - lastInteract) < 60000;
    if (visible && recent) {
      state.activeSec += dt;
      renderTime();
      if (Math.floor(state.activeSec) !== lastSavedWhole) {
        lastSavedWhole = Math.floor(state.activeSec);
        persist();
      }
    }
  }

  function clearMissing(el) {
    if (!el) return;
    var box = el.closest ? el.closest("fieldset") : null;
    if (box && box.classList.contains("field")) {
      if (box.querySelector("input:checked")) {
        box.classList.remove("missing");
        box.removeAttribute("aria-invalid");
      }
      return;
    }
    if (String(el.value || "").trim()) {
      el.classList.remove("missing");
      el.removeAttribute("aria-invalid");
    }
  }

  function validate() {
    var missing = [];
    G.FIELDS.forEach(function (f) {
      var box = fieldBox(f);
      if (!box) return;
      box.classList.remove("missing");
      box.removeAttribute("aria-invalid");
      if (!f.required) return;
      if (!String(readControl(f) || "").trim()) {
        box.classList.add("missing");
        box.setAttribute("aria-invalid", "true");
        missing.push(box);
      }
    });
    var alert = byId("formAlert");
    if (missing.length) {
      alert.hidden = false;
      alert.className = "alert";
      alert.textContent = "Some answers are still empty. Fill each highlighted box. If you are stuck, choose \"I'm not sure yet\" or write \"not sure yet.\"";
      var focusEl = missing[0].querySelector ? (missing[0].querySelector("input, textarea") || missing[0]) : missing[0];
      focusEl.focus();
      missing[0].scrollIntoView({ block: "center" });
    } else {
      alert.hidden = true;
      alert.textContent = "";
    }
    return missing;
  }

  function payload() {
    if (lastPayload) return lastPayload;
    var built = G.buildReport(readAnswers(), state.activeSec);
    return Object.assign({
      _subject: REPORT_SUBJECT,
      _template: "box",
      _captcha: "false",
      Date: state.reportDate || nowStr(),
      Player: REPORT_PLAYER,
      Game: REPORT_GAME
    }, built.report);
  }

  function lockForm() {
    document.querySelectorAll("#checkin input, #checkin textarea, #submitBtn").forEach(function (el) {
      el.disabled = true;
    });
    var bar = byId("submitBar");
    if (bar) bar.hidden = true;
  }

  function addBackupButtons(host, fields) {
    var box = document.createElement("div");
    box.className = "backup-actions";
    function btn(label, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "alt small";
      b.textContent = label;
      b.addEventListener("click", fn);
      box.appendChild(b);
      return b;
    }
    btn("Send a backup copy by email", function () { emailReport(fields); });
    var copyBtn = btn("Copy report", function () { copyReport(fields, copyBtn); });
    if (navigator.share) btn("Share report", function () { shareReport(fields); });
    host.appendChild(box);
  }

  function showConfirmation() {
    var box = byId("confirmation");
    box.hidden = false;
    box.replaceChildren();
    var h = document.createElement("h2");
    h.textContent = "Submitted";
    var when = document.createElement("p");
    when.textContent = state.reportDate
      ? "Sent " + state.reportDate + ". Your answers are locked."
      : "Your answers are locked.";
    var note = document.createElement("p");
    note.textContent = "This page does not show a score or an answer key. Your work goes to Mom. Use a backup below only if you want another copy sent.";
    box.appendChild(h);
    box.appendChild(when);
    box.appendChild(note);
    addBackupButtons(box, payload());
  }

  function onSubmit() {
    if (state.submittedAt || sending) return;
    markInteract();
    persist();
    if (validate().length) return;
    var fields = payload();
    if (PREVIEW) {
      var alert = byId("formAlert");
      alert.hidden = false;
      alert.className = "alert notice";
      alert.textContent = "Preview – reports off. Nothing was sent.";
      return;
    }
    var btn = byId("submitBtn");
    var host = byId("reportHost");
    var st = host.querySelector(".rstat");
    if (!st) {
      st = document.createElement("p");
      st.className = "rstat";
      st.setAttribute("role", "status");
      host.appendChild(st);
    }
    sending = true;
    btn.disabled = true;
    btn.textContent = "Sending…";
    st.className = "rstat";
    st.textContent = "";
    postReport(fields).then(function (j) {
      if (String(j.success) !== "true") throw new Error(j.message || "Send failed");
      finishSent(fields);
    }).catch(function (e) {
      if (navigator.onLine !== false && !/activat/i.test((e && e.message) || "") && !btn.dataset.retried) {
        btn.dataset.retried = "1";
        btn.textContent = "Trying another way…";
        return retryReport(fields).then(function () { finishSent(fields); }).catch(function (e2) {
          formPost(fields);
          bkFail(btn, st, fields, e2);
        });
      }
      bkFail(btn, st, fields, e);
    });
  }

  function finishSent(fields) {
    lastPayload = fields;
    state.submittedAt = new Date().toISOString();
    state.reportDate = fields.Date || nowStr();
    sending = false;
    persist();
    lockForm();
    showConfirmation();
    byId("confirmation").scrollIntoView({ block: "start" });
  }

  function nowStr() {
    try {
      return new Date().toLocaleString("en-US", { timeZone: "America/New_York", weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
    } catch (e) { return new Date().toString(); }
  }
  function postReport(fields) {
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : null;
    return fetch(REPORT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(fields),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { return { success: r.ok ? "true" : "false", message: "HTTP " + r.status }; }).then(function (j) {
        j._status = r.status;
        return j;
      });
    }).finally(function () { if (t) clearTimeout(t); });
  }

  /*BACKUP_SENDER_v1*/
  var MOM_MAILTO = "dawnclay2011@gmail.com";
  function reportText(f) {
    return Object.keys(f).filter(function (k) { return k.charAt(0) !== "_"; }).map(function (k) {
      return k + ": " + (typeof f[k] === "object" ? JSON.stringify(f[k]) : f[k]);
    }).join("\n");
  }
  function retryReport(fields) {
    var body = new URLSearchParams();
    Object.keys(fields).forEach(function (k) {
      body.append(k, typeof fields[k] === "object" ? JSON.stringify(fields[k]) : String(fields[k]));
    });
    return fetch(REPORT_URL, { method: "POST", headers: { "Accept": "application/json" }, body: body }).then(function (r) { return r.json(); }).then(function (j) {
      if (String(j.success) !== "true") throw new Error(j.message || "retry failed");
      return j;
    });
  }
  function formPost(fields) {
    try {
      var fr = byId("bkFrame");
      if (!fr) {
        fr = document.createElement("iframe");
        fr.name = fr.id = "bkFrame";
        fr.style.display = "none";
        document.body.appendChild(fr);
      }
      var fm = document.createElement("form");
      fm.method = "POST";
      fm.action = "https://formsubmit.co/" + MOM_EMAIL;
      fm.target = "bkFrame";
      fm.style.display = "none";
      Object.keys(fields).forEach(function (k) {
        var i = document.createElement("input");
        i.type = "hidden";
        i.name = k;
        i.value = typeof fields[k] === "object" ? JSON.stringify(fields[k]) : String(fields[k]);
        fm.appendChild(i);
      });
      document.body.appendChild(fm);
      fm.submit();
      setTimeout(function () { fm.remove(); }, 5000);
    } catch (e) {}
  }
  function emailReport(fields) {
    var txt = (fields._subject || "Game Report") + "\n\n" + reportText(fields);
    var sub = encodeURIComponent(fields._subject || "Game Report");
    var b = txt;
    if (b.length > 1800) b = b.slice(0, 1800) + "\n…(cut short — tap Copy report and paste the rest)";
    location.href = "mailto:" + MOM_MAILTO + "?subject=" + sub + "&body=" + encodeURIComponent(b);
  }
  function copyReport(fields, btn) {
    var txt = (fields._subject || "Game Report") + "\n\n" + reportText(fields);
    var ok = function () { if (btn) btn.textContent = "Copied"; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { fallbackCopy(txt, ok); });
    else fallbackCopy(txt, ok);
  }
  function shareReport(fields) {
    var txt = (fields._subject || "Game Report") + "\n\n" + reportText(fields);
    navigator.share({ title: fields._subject || "Game Report", text: txt }).catch(function () {});
  }
  function backupPanel(btn, fields) {
    var host = btn.parentNode;
    if (host.querySelector(".bkp")) return;
    var p = document.createElement("div");
    p.className = "bkp";
    function mk(label, fn) {
      var x = document.createElement("button");
      x.type = "button";
      x.className = "alt small";
      x.textContent = label;
      x.addEventListener("click", fn);
      p.appendChild(x);
      return x;
    }
    mk("Send to Mom by email", function () { emailReport(fields); });
    var cp = mk("Copy report", function () { copyReport(fields, cp); });
    if (navigator.share) mk("Share report", function () { shareReport(fields); });
    var n = document.createElement("div");
    n.style.cssText = "width:100%;font-size:.85em";
    n.textContent = "Backup: email or copy your report to Mom, or tap Try again.";
    p.appendChild(n);
    host.appendChild(p);
  }
  function fallbackCopy(t, ok) {
    try {
      var a = document.createElement("textarea");
      a.value = t;
      document.body.appendChild(a);
      a.select();
      document.execCommand("copy");
      a.remove();
      ok();
    } catch (e) { prompt("Copy this report:", t); }
  }
  function bkFail(btn, st, fields, e) {
    sending = false;
    backupPanel(btn, fields);
    btn.disabled = false;
    btn.textContent = "Try again";
    st.className = "rstat bad";
    st.textContent = navigator.onLine === false
      ? "No internet — try again later."
      : /activat/i.test((e && e.message) || "")
        ? "Reports aren't switched on yet. Try again later."
        : "That didn't send. Tap to try again.";
  }

  function wire() {
    document.addEventListener("pointerdown", markInteract, true);
    document.addEventListener("keydown", markInteract, true);
    document.addEventListener("touchstart", markInteract, true);
    document.addEventListener("input", function (ev) {
      markInteract();
      clearMissing(ev.target);
      persist();
    }, true);
    document.addEventListener("change", function (ev) {
      markInteract();
      clearMissing(ev.target);
      persist();
    }, true);
    document.addEventListener("visibilitychange", function () {
      lastTick = typeof performance !== "undefined" ? performance.now() : Date.now();
      persist();
    });
    window.addEventListener("pagehide", persist);
    byId("submitBtn").addEventListener("click", onSubmit);
    setInterval(tick, 250);
  }

  if (PREVIEW) {
    var badge = document.createElement("p");
    badge.id = "previewBadge";
    badge.className = "preview-badge";
    badge.textContent = "Preview – reports off";
    document.querySelector("header .sheet").appendChild(badge);
  }

  renderFields();
  loadState();
  fill();
  wire();
  if (state.submittedAt) {
    lockForm();
    showConfirmation();
  }
})();
