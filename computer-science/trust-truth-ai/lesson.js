"use strict";
var REPORT_SUBJECT = "Class work: Christian – Trust, Truth and AI";
var REPORT_PLAYER = "Christian (age 14)";
var REPORT_GAME = "Computer Science: Trust, Truth and AI";
var PREVIEW = false;
var MOM_EMAIL = "8caedc1e9653325b52b367e2e172d2a3";
var REPORT_URL = "https://formsubmit.co/ajax/" + MOM_EMAIL;
var MOM_MAILTO = "dawnclay2011@gmail.com";

function byId(id){ return document.getElementById(id); }
function words(s){
 return String(s || "").trim().split(/\s+/).filter(Boolean).length;
}
function whyReal(s){
 var t = String(s || "").trim();
 return words(t) >= 3 && t.replace(/\s/g, "").length >= 10;
}
function sentences(text){
 var shielded = String(text || "").replace(/(\d)\.(\d)/g, "$1#$2");
 return shielded.split(/[.!?]+/).map(function(s){ return s.trim(); }).filter(function(s){
  var found = s.match(/[A-Za-z]+(?:'[A-Za-z]+)*/g) || [];
  return found.length >= 2;
 }).length;
}
function linkOk(s){
 var t = String(s || "").trim();
 if (!/^https?:\/\//i.test(t)) return false;
 try {
  var u = new URL(t);
  return (u.protocol === "http:" || u.protocol === "https:") && u.hostname.indexOf(".") !== -1;
 } catch (e) { return false; }
}
function dateOk(s){
 var t = String(s || "").trim();
 return t.length >= 6 && t.length <= 40 && /\d/.test(t) && /[A-Za-z0-9]/.test(t);
}
function nameOk(s){
 var t = String(s || "").trim();
 if (t.length < 2 || t.length > 80) return false;
 if (/https?:|www\./i.test(t)) return false;
 if (!/[A-Za-z]{2,}/.test(t)) return false;
 return t.split(/\s+/).every(function(w){ return /[A-Za-z]/.test(w); });
}
function setHint(id, text, kind){
 var n = byId(id);
 if (!n) return;
 n.textContent = text || "";
 n.className = "hint" + (kind ? " " + kind : "");
}
function mark(node, mode){
 if (!node) return;
 node.classList.remove("ok", "bad");
 if (mode) node.classList.add(mode);
 if (mode === "bad") node.setAttribute("aria-invalid", "true");
 else if (mode === "ok") node.setAttribute("aria-invalid", "false");
 else node.removeAttribute("aria-invalid");
}
function paintText(id, hintId, ok, emptyHint, badHint){
 var node = byId(id);
 if (!node) return;
 var typed = String(node.value || "").trim();
 if (ok){ setHint(hintId, "In.", "good"); mark(node, "ok"); }
 else if (!typed){ setHint(hintId, emptyHint || "", ""); mark(node, ""); }
 else { setHint(hintId, badHint || "Add a little more, in your own words.", "bad"); mark(node, "bad"); }
}
function loadState(key){
 try {
  var data = JSON.parse(localStorage.getItem(key) || "null");
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return data;
 } catch (e) { return null; }
}
function saveState(key, state){
 try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {}
}
function mergeState(state, saved){
 if (!saved) return;
 Object.keys(state).forEach(function(k){
  if (k === "v" || k === "finishedAt") return;
  var cur = state[k];
  var incoming = saved[k];
  if (typeof cur === "string" && typeof incoming === "string") state[k] = incoming;
  else if (Array.isArray(cur) && Array.isArray(incoming)){
   cur.forEach(function(item, i){
    if (typeof item === "string" && typeof incoming[i] === "string") cur[i] = incoming[i];
    else if (item && typeof item === "object" && incoming[i] && typeof incoming[i] === "object"){
     Object.keys(item).forEach(function(ik){
      if (typeof item[ik] === "string" && typeof incoming[i][ik] === "string") item[ik] = incoming[i][ik];
     });
    }
   });
  }
 });
 if (typeof saved.finishedAt === "string") state.finishedAt = saved.finishedAt;
}
function fmtTime(iso){
 if (!iso) return "—";
 try {
  return new Date(iso).toLocaleString("en-US", {timeZone:"America/New_York", weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"}) + " ET";
 } catch (e) { return iso; }
}
function nowStr(){
 try {
  return new Date().toLocaleString("en-US", {timeZone:"America/New_York", weekday:"long", year:"numeric", month:"long", day:"numeric", hour:"numeric", minute:"2-digit"}) + " ET";
 } catch (e) { return new Date().toString(); }
}
function syncPrintCopies(){
 document.querySelectorAll("textarea, input[type=text]").forEach(function(el){
  var copy = el.nextElementSibling;
  if (!copy || !copy.classList.contains("print-copy")){
   copy = document.createElement("div");
   copy.className = "print-copy";
   copy.setAttribute("aria-hidden", "true");
   el.insertAdjacentElement("afterend", copy);
  }
  copy.textContent = String(el.value || "").trim() || "(blank)";
 });
}
function paintChecklist(items){
 items.forEach(function(item){
  var li = byId(item.id);
  if (!li) return;
  li.classList.toggle("pass", !!item.ok);
  var markEl = li.querySelector(".mark");
  var status = li.querySelector(".status");
  if (markEl) markEl.textContent = item.ok ? "✓" : "○";
  if (status) status.textContent = item.text;
 });
 var live = byId("checkLive");
 if (live) live.textContent = items.map(function(item){ return item.text; }).join(" ");
}
function paintBanner(complete, state){
 var banner = byId("doneBanner");
 if (!banner) return;
 if (complete){
  banner.hidden = false;
  var when = byId("doneWhen");
  if (when) when.textContent = " Finished " + fmtTime(state.finishedAt) + ". Your teacher reviews the work. This page does not award credit or a grade.";
 } else banner.hidden = true;
}
function paintPreview(fields){
 var root = byId("reportPreview");
 if (!root) return;
 root.replaceChildren();
 var lead = pageOpts && pageOpts.previewLead
  ? pageOpts.previewLead
  : "Mom's report includes what you wrote, word for word, plus the time you finished.";
 root.appendChild(el("p", "muted", lead));
 Object.keys(fields).forEach(function(key){
  if (key.charAt(0) === "_") return;
  var p = el("p");
  var b = el("b");
  b.textContent = key;
  p.appendChild(b);
  root.appendChild(p);
  root.appendChild(el("div", "verbatim", String(fields[key])));
 });
}
function el(tag, className, text){
 var n = document.createElement(tag);
 if (className) n.className = className;
 if (text != null) n.textContent = text;
 return n;
}
function slotStatus(items, okFn){
 var full = 0;
 var partialAt = -1;
 items.forEach(function(item, i){
  var res = okFn(item);
  if (res === "full") full += 1;
  else if (res === "partial" && partialAt < 0) partialAt = i;
 });
 return {full:full, partialAt:partialAt};
}
function textSlot(value){
 var t = String(value || "").trim();
 if (!t) return "empty";
 return whyReal(t) ? "full" : "partial";
}
function setRadio(name, value){
 document.querySelectorAll('input[name="' + name + '"]').forEach(function(n){
  n.checked = n.value === value;
 });
}
function getRadio(name){
 var n = document.querySelector('input[name="' + name + '"]:checked');
 return n ? n.value : "";
}
function evidenced(s){
 return whyReal(s) && words(s) >= 8;
}

var reportShown = false;
function paintReport(complete, fields){
 var panel = byId("donePanel");
 if (!panel) return;
 if (!complete){
  panel.hidden = true;
  var host = byId("reportHost");
  if (host) host.innerHTML = "";
  var preview = byId("reportPreview");
  if (preview) preview.replaceChildren();
  reportShown = false;
  return;
 }
 panel.hidden = false;
 paintPreview(fields);
 if (!reportShown){
  var box = byId("reportHost");
  if (box) box.innerHTML = reportBtn("ttaReport", (pageOpts && pageOpts.reportLabel) || "📨 Send report to Mom");
  reportShown = true;
 }
}

var pageOpts = null;
var pageState = null;
function ttaReport(){
 var assessed = pageOpts.assess(pageState);
 if (!assessed.complete) throw new Error("This page is not finished");
 if (!pageState.finishedAt) pageState.finishedAt = new Date().toISOString();
 var fields = pageOpts.report(pageState);
 fields["Finished at"] = fmtTime(pageState.finishedAt);
 fields["Teacher note"] = "Your teacher reviews the work. This page does not award credit or a grade. Being sure is not the same as being right.";
 return fields;
}

function startPage(opts){
 pageOpts = opts;
 REPORT_SUBJECT = opts.subject;
 REPORT_GAME = opts.game;
 pageState = opts.defaults();
 mergeState(pageState, loadState(opts.key));
 opts.write(pageState);
 document.querySelector("main").addEventListener("input", refreshPage);
 document.querySelector("main").addEventListener("change", refreshPage);
 byId("clearBtn").addEventListener("click", function(){
  if (!confirm(opts.clearConfirm)) return;
  try { localStorage.removeItem(opts.key); } catch (e) {}
  pageState = opts.defaults();
  reportShown = false;
  opts.write(pageState);
  refreshPage();
 });
 byId("printBtn").addEventListener("click", function(){
  syncPrintCopies();
  document.body.classList.add("print-ready");
  window.print();
 });
 window.addEventListener("beforeprint", function(){
  syncPrintCopies();
  document.body.classList.add("print-ready");
 });
 window.addEventListener("afterprint", function(){
  document.body.classList.remove("print-ready");
 });
 refreshPage();
}
function refreshPage(){
 pageOpts.read(pageState);
 var assessed = pageOpts.assess(pageState);
 if (assessed.complete){
  if (!pageState.finishedAt) pageState.finishedAt = new Date().toISOString();
 } else pageState.finishedAt = null;
 pageOpts.paint(pageState, assessed);
 paintChecklist(assessed.items);
 paintBanner(assessed.complete, pageState);
 var fields = null;
 if (assessed.complete){
  fields = pageOpts.report(pageState);
  fields["Finished at"] = fmtTime(pageState.finishedAt);
  fields["Teacher note"] = "Your teacher reviews the work. This page does not award credit or a grade. Being sure is not the same as being right.";
 }
 paintReport(assessed.complete, fields || {});
 syncPrintCopies();
 saveState(pageOpts.key, pageState);
}

window.TTA = {
 whyReal: whyReal,
 words: words,
 sentences: sentences,
 linkOk: linkOk,
 dateOk: dateOk,
 nameOk: nameOk,
 setHint: setHint,
 mark: mark,
 paintText: paintText,
 textSlot: textSlot,
 slotStatus: slotStatus,
 setRadio: setRadio,
 getRadio: getRadio,
 evidenced: evidenced,
 start: startPage
};
window.ttaReport = ttaReport;

function postReport(fields){
 var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
 var t = ctl ? setTimeout(function(){ ctl.abort(); }, 15000) : null;
 return fetch(REPORT_URL, {
  method:"POST",
  headers:{"Content-Type":"application/json", "Accept":"application/json"},
  body:JSON.stringify(fields),
  signal: ctl ? ctl.signal : undefined
 }).then(function(r){
  return r.json().catch(function(){ return {success:r.ok ? "true" : "false", message:"HTTP " + r.status}; }).then(function(j){
   j._status = r.status;
   return j;
  });
 }).finally(function(){ if (t) clearTimeout(t); });
}
function reportBtn(builder, label){
 if (PREVIEW) return '<div class="report"><button type="button" class="rep" disabled>📨 Reports off (preview)</button><span class="rstat">Preview – reports off</span></div>';
 return '<div class="report"><button type="button" class="rep" onclick="reportToMom(this,' + builder + ')">' + label + '</button><span class="rstat" role="status" aria-live="polite"></span></div>';
}
function reportText(f){
 return Object.keys(f).filter(function(k){ return k.charAt(0) !== "_"; }).map(function(k){
  return k + ": " + (typeof f[k] === "object" ? JSON.stringify(f[k]) : f[k]);
 }).join("\n");
}
function retryReport(fields){
 var body = new URLSearchParams();
 Object.keys(fields).forEach(function(k){
  body.append(k, typeof fields[k] === "object" ? JSON.stringify(fields[k]) : String(fields[k]));
 });
 return fetch(REPORT_URL, {method:"POST", headers:{"Accept":"application/json"}, body:body}).then(function(r){ return r.json(); }).then(function(j){
  if (String(j.success) !== "true") throw new Error(j.message || "retry failed");
  return j;
 });
}
function formPost(fields){
 try {
  var fr = byId("bkFrame");
  if (!fr){
   fr = document.createElement("iframe");
   fr.name = "bkFrame";
   fr.id = "bkFrame";
   fr.style.display = "none";
   document.body.appendChild(fr);
  }
  var fm = document.createElement("form");
  fm.method = "POST";
  fm.action = "https://formsubmit.co/" + MOM_EMAIL;
  fm.target = "bkFrame";
  fm.style.display = "none";
  Object.keys(fields).forEach(function(k){
   var i = document.createElement("input");
   i.type = "hidden";
   i.name = k;
   i.value = typeof fields[k] === "object" ? JSON.stringify(fields[k]) : String(fields[k]);
   fm.appendChild(i);
  });
  document.body.appendChild(fm);
  fm.submit();
  setTimeout(function(){ fm.remove(); }, 5000);
 } catch (e) {}
}
function backupPanel(btn, fields){
 var host = btn.parentNode;
 if (host.querySelector(".bkp")) return;
 var txt = (fields._subject || "Class work") + "\n\n" + reportText(fields);
 var p = document.createElement("div");
 p.className = "bkp";
 p.style.cssText = "margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center";
 var sub = encodeURIComponent(fields._subject || "Class work");
 var b = txt;
 if (b.length > 1800) b = b.slice(0, 1800) + "\n…(cut short — tap Copy report and paste the rest)";
 function mk(label, fn){
  var x = document.createElement("button");
  x.type = "button";
  x.className = "alt small";
  x.textContent = label;
  x.onclick = fn;
  p.appendChild(x);
  return x;
 }
 var sayMom = !(pageOpts && pageOpts.plainReport);
 mk(sayMom ? "✉️ Send to Mom by email" : "✉️ Send by email", function(){
  location.href = "mailto:" + MOM_MAILTO + "?subject=" + sub + "&body=" + encodeURIComponent(b);
 });
 var cp = mk("📋 Copy report", function(){
  var ok = function(){ cp.textContent = "Copied! ✅"; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function(){ fallbackCopy(txt, ok); });
  else fallbackCopy(txt, ok);
 });
 if (navigator.share) mk("📤 Share report", function(){
  navigator.share({title:fields._subject || "Class work", text:txt}).catch(function(){});
 });
 var n = document.createElement("div");
 n.style.cssText = "width:100%;font-size:.85em";
 n.textContent = !(pageOpts && pageOpts.plainReport)
  ? "Backup: email or copy your report to Mom, or tap Try again."
  : "Backup: email or copy the report, or tap Try again.";
 p.appendChild(n);
 host.appendChild(p);
}
function fallbackCopy(t, ok){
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
function reportToMom(btn, build){
 var st = btn.nextElementSibling;
 if (PREVIEW){ btn.disabled = true; st.textContent = "Preview – reports off"; return; }
 if (btn.dataset.sent || btn.disabled) return;
 if (navigator.onLine === false){
  st.className = "rstat bad";
  st.textContent = "No internet — try again later.";
  btn.textContent = "🔁 Try again";
  return;
 }
 var fields;
 try {
  fields = Object.assign({
   _subject: REPORT_SUBJECT,
   _template: "box",
   _captcha: "false",
   Date: nowStr(),
   Player: REPORT_PLAYER,
   Game: REPORT_GAME
  }, build());
 } catch (e) {
  st.className = "rstat bad";
  st.textContent = "Oops — couldn't build the report.";
  return;
 }
 btn.disabled = true;
 btn.textContent = "Sending… 📤";
 st.className = "rstat";
 st.textContent = "";
 postReport(fields).then(function(j){
  if (String(j.success) !== "true") throw new Error(j.message || "Send failed");
  btn.dataset.sent = "1";
  btn.textContent = "Sent! ✅";
  btn.classList.add("sent");
  st.className = "rstat good";
  st.textContent = !(pageOpts && pageOpts.plainReport) ? "Report sent to Mom." : "Report sent.";
 }).catch(function(e){
  if (navigator.onLine !== false && !/activat/i.test(e && e.message || "") && !btn.dataset.retried){
   btn.dataset.retried = "1";
   btn.textContent = "Trying another way… 📤";
   return retryReport(fields).then(function(){
    btn.dataset.sent = "1";
    btn.disabled = true;
    btn.textContent = "Sent! ✅";
    btn.classList.add("sent");
    st.className = "rstat good";
    st.textContent = !(pageOpts && pageOpts.plainReport) ? "Mom got your report!" : "The report went through.";
   }).catch(function(e2){
    formPost(fields);
    bkFail(btn, st, fields, e2);
   });
  }
  bkFail(btn, st, fields, e);
 });
}
function bkFail(btn, st, fields, e){
 backupPanel(btn, fields);
 btn.disabled = false;
 btn.textContent = "🔁 Try again";
 st.className = "rstat bad";
 st.textContent = navigator.onLine === false
  ? "No internet — try again later."
  : /activat/i.test(e && e.message || "")
   ? "Reports aren't switched on yet. Try again later."
   : "That didn't send. Tap to try again.";
}
window.reportToMom = reportToMom;
