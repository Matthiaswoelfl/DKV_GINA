/* V2b Workstreams einer Initiative und Workstream-Detail mit Aufgaben (Jira-Tickets oder manuell) */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail, guard = PMO.guard;
  var editWs = null;     // Workstream-ID oder "neu"
  var editTask = null;   // Aufgaben-ID oder "neu"
  var lastKey = null;

  function pctText(p) { return p.pct === null ? "keine Aufgaben" : p.pct + " %" + (p.geschaetzt ? " (geschätzt)" : ""); }

  /* ---------- Workstream-Formular ---------- */
  function wsForm(db, ini, ws, cfg, ctx) {
    var isNew = !ws.id;
    var form = h("form.card.form", { novalidate: true, "aria-label": isNew ? "Epic anlegen" : "Epic ändern" });
    form.appendChild(h("div.grid",
      F("w-titel", "Titel " + PMO.JIRA, I("titel", ws.titel, { maxlength: 200 }), { required: true, wide: true }),
      F("w-wer", "Verantwortlich", I("verantwortlich", ws.verantwortlich)),
      F("w-einheit", "Einheit", I("einheit", ws.einheit, { maxlength: 80 }), { required: true, hint: "z. B. Tribe 1, Betrieb, Fachbereich." }),
      F("w-status", "Arbeitsstand " + PMO.JIRA, PMO.select("status", PMO.EPIC_STATUS.map(function (s) { return { value: s[0], label: s[1] }; }), ws.status || "offen"), { required: true }),
      F("w-zus", "Zugesagt", h("label.check", h("input", { type: "checkbox", "data-key": "zugesagt", checked: ws.zugesagt !== false }), " Teil der Zusage (sonst neuer Scope)")),
      F("w-start", "Start", I("start", ws.start, { type: "date" }), { required: true }),
      F("w-ende", "Ende", I("ende", ws.ende, { type: "date" }), { required: true }),
      F("w-modus", "Fortschritt", PMO.select("fortschrittsmodus", cfg.fortschrittsmodi.map(function (m) { return { value: m.id, label: m.name }; }), ws.fortschrittsmodus || "aufgaben"), { required: true, hint: "„Aus Aufgaben“ zählt erledigte Aufgaben. „Manuell“ ist für Epics ohne Aufgaben." }),
      F("w-man", "Geschätzter Fortschritt in %", I("fortschrittManuell", ws.fortschrittManuell === null || ws.fortschrittManuell === undefined ? "" : ws.fortschrittManuell, { type: "number", min: 0, max: 100, step: 1 }), { hint: "Nur bei „Manuell“." })));
    form.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; editWs = null; ctx.rerender(); } }, "Abbrechen")));
    form.addEventListener("input", function () { ctx.dirty = true; });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(form);
      var man = v.fortschrittManuell === "" ? null : Number(v.fortschrittManuell);
      var rec = Object.assign({}, ws, { initiativeId: ini.id, titel: v.titel, verantwortlich: v.verantwortlich, einheit: v.einheit, zugesagt: !!v.zugesagt, start: v.start, ende: v.ende, status: v.status,
        fortschrittsmodus: v.fortschrittsmodus, fortschrittManuell: v.fortschrittsmodus === "manuell" ? man : null });
      var errs = PMO.validateWorkstream(rec, cfg);
      PMO.showErrors(form, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("workstreams", rec, ctx.user()).then(function (saved) {
        if (ws.id) return PMO.jiraSchreiben(ctx, ws.id, "Titel", ws.titel, rec.titel).then(function () { return PMO.jiraSchreiben(ctx, ws.id, "Status", ws.status, rec.status); }).then(function () { return saved; });
        return saved;
      }).then(function (saved) {
        ctx.dirty = false; editWs = null; PMO.toast("Gespeichert", "ok");
        if (isNew) location.hash = "#/b/vorhaben/" + ini.id + "/workstreams/" + saved.id; else ctx.rerender();
      }).catch(function (e) { fail(e, ctx); });
    });
    return form;
  }

  function deleteWs(ws, ini, ctx, n) {
    if (!window.confirm("Epic „" + ws.titel + "“ wirklich löschen?" + (n ? " Seine " + n + " Aufgaben werden mitgelöscht." : ""))) return;
    ctx.store.remove("workstreams", ws.id, ctx.user()).then(function () {
      PMO.toast("Epic gelöscht", "ok"); ctx.dirty = false; location.hash = "#/b/vorhaben/" + ini.id + "/workstreams"; ctx.rerender();
    }).catch(function (e) { fail(e, ctx); });
  }

  /* ---------- Liste ---------- */
  function list(content, db, ini, cfg, ctx) {
    var wss = PMO.workstreamsOf(db, ini.id);
    var sec = h("section", { "aria-labelledby": "ws-h" },
      h("div.page-head", h("h2#ws-h", "Epics"), h("div.head-r", PMO.csvButton("Aufgaben als CSV exportieren", "aufgaben", function () {
        var rows = [];
        PMO.workstreamsOf(db, ini.id).forEach(function (w) {
          PMO.aufgabenOf(db, w.id).forEach(function (a) { rows.push([w.titel, a.jiraKey || "", a.titel, (cfg.aufgabenStatus.filter(function (x) { return x.id === a.status; })[0] || { name: a.status }).name, a.verantwortlich || "", a.faellig || ""]); });
        });
        return [["Epic", "Jira-Key", "Aufgabe", "Status", "Verantwortlich", "Fällig"], rows];
      }), h("button.btn.ghost", { type: "button", onclick: function () { guard(ctx, function () { PMO.jiraImportStart(); ctx.rerender(); }); } }, "Jira-CSV importieren"),
        h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { editWs = "neu"; ctx.rerender(); }); } }, "Epic anlegen"))));
    if (PMO.jiraImportOpen()) sec.appendChild(PMO.jiraImportPanel(db, ini, cfg, ctx));
    if (editWs === "neu") sec.appendChild(wsForm(db, ini, { fortschrittsmodus: "aufgaben", status: "offen", einheit: PMO.eigeneEinheit(db) ? PMO.ich(db).einheit || "" : "", zugesagt: true }, cfg, ctx));
    if (!wss.length) sec.appendChild(h("div.card", PMO.empty("Noch keine Epics.", "Ein Epic ist der Beitrag eines Teams, bündelt Aufgaben und hat einen Zeitraum. Legen Sie den ersten an.")));
    else sec.appendChild(h("div.card.tablecard", h("table.tbl",
      h("thead", h("tr", ["Epic", "Einheit", "Zeitraum", "Confidence", "Status", "Fortschritt", "Aufgaben", ""].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", wss.map(function (w) {
        var p = PMO.wsProgress(db, w), c = PMO.taskCounts(db, w.id);
        return h("tr",
          h("td", h("a", { href: "#/b/vorhaben/" + ini.id + "/workstreams/" + w.id }, w.titel)),
          h("td", w.einheit || "–", w.zugesagt === false ? h("span.small.muted", " · neuer Scope") : null),
          h("td.nowrap", PMO.formatTermin(w.start) + " – " + PMO.formatTermin(w.ende)),
          h("td", confCell(db, w)),
          h("td", PMO.statusPill(cfg, PMO.epicStatus(db, w))),
          h("td", PMO.progressBar(p.pct, "Fortschritt " + w.titel, p.pct === null ? null : PMO.wsSoll(w)), p.geschaetzt ? h("span.muted.small", "geschätzt") : null),
          h("td", h("a", { href: "#/b/vorhaben/" + ini.id + "/workstreams/" + w.id }, c.total + " gesamt"),
            c.offen ? h("span.small.muted", " · " + c.offen + " offen") : null,
            c.blockiert ? h("span.small.err-c", " · " + c.blockiert + " blockiert") : null,
            c.ueberfaellig ? h("span.small.err-c", " · " + c.ueberfaellig + " überfällig") : null),
          h("td.nowrap", h("a.btn.sm.ghost", { href: "#/b/vorhaben/" + ini.id + "/workstreams/" + w.id, "aria-label": "Epic " + w.titel + " öffnen" }, "Öffnen")));
      })))));
    content.appendChild(sec);
  }

  /* ---------- Confidence ---------- */
  function confCell(db, w) {
    var c = PMO.epicConfidence(db, w);
    if (c.aktuell === null) return h("span.muted.small", "kein Wert");
    return h("span.conf", h("strong", c.aktuell + " %"), " ", PMO.sparkline(c.werte.map(function (x) { return +x.wert; }), "Confidence " + w.titel), c.aktualisiert ? null : h("span.small.muted", " veraltet"));
  }
  function confCard(db, ws, ctx) {
    var c = PMO.epicConfidence(db, ws), out = [confCell(db, ws)];
    if (PMO.darf(db, "b", "aendern") && (!PMO.eigeneEinheit(db) || ws.einheit === PMO.ich(db).einheit)) {
      var datum = h("input", { type: "date", value: PMO.heute(), "aria-label": "Stichtag" });
      var wert = PMO.select("wert", PMO.CONFIDENCE.map(function (x) { return { value: x, label: x + " %" }; }), c.aktuell === null ? 100 : c.aktuell);
      var f = h("form.inline-form", { novalidate: true }, h("label.small", "Stichtag ", datum), h("label.small", "Wert ", wert), h("button.btn.sm", { type: "submit" }, "Confidence setzen"));
      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var vorhanden = (db.confidence || []).filter(function (x) { return x.epicId === ws.id && x.stichtag === datum.value; })[0];
        var rec = Object.assign({}, vorhanden || {}, { epicId: ws.id, stichtag: datum.value, wert: +wert.value });
        var errs = PMO.validateConfidence(rec);
        if (errs.wert || errs.stichtag) { PMO.toast(errs.wert || errs.stichtag, "err"); return; }
        ctx.store.upsert("confidence", rec, ctx.user()).then(function () { return PMO.jiraSchreiben(ctx, ws.id, "Confidence", c.aktuell === null ? "–" : c.aktuell + " %", rec.wert + " %"); }).then(function () { PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      });
      out.push(f);
    }
    return out;
  }

  /* ---------- Aufgabe ---------- */
  function taskForm(db, ws, t, cfg, ctx) {
    var isNew = !t.id;
    var form = h("form.card.form.taskform", { novalidate: true, "aria-label": isNew ? "Aufgabe anlegen" : "Aufgabe ändern" });
    form.appendChild(h("div.grid",
      F("t-titel", "Titel", I("titel", t.titel, { maxlength: 200 }), { required: true, wide: true }),
      F("t-key", "Jira-Schlüssel", I("jiraKey", t.jiraKey, { maxlength: 30 }), { hint: "z. B. ABC-123, nur als Verweis. Aufgaben aus Jira kommen per Import." }),
      F("t-url", "Jira-Adresse", I("jiraUrl", t.jiraUrl, { maxlength: 300 }), { hint: "Beginnt mit https://" }),
      F("t-status", "Status", PMO.select("status", cfg.aufgabenStatus.map(function (s) { return { value: s.id, label: s.name }; }), t.status || "offen"), { required: true }),
      F("t-wer", "Verantwortlich", I("verantwortlich", t.verantwortlich)),
      F("t-faellig", "Fällig am", I("faellig", t.faellig, { type: "date" }))));
    form.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; editTask = null; ctx.rerender(); } }, "Abbrechen")));
    form.addEventListener("input", function () { ctx.dirty = true; });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(form);
      var rec = Object.assign({ quelle: "manuell" }, t, { workstreamId: ws.id, titel: v.titel, jiraKey: v.jiraKey.trim().toUpperCase(), jiraUrl: v.jiraUrl.trim(), status: v.status, verantwortlich: v.verantwortlich, faellig: v.faellig });
      var errs = PMO.validateAufgabe(rec, cfg);
      PMO.showErrors(form, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("aufgaben", rec, ctx.user()).then(function () {
        ctx.dirty = false; editTask = null; PMO.toast("Gespeichert", "ok"); ctx.rerender();
      }).catch(function (e) { fail(e, ctx); });
    });
    return form;
  }

  function taskTable(db, ws, cfg, ctx) {
    var tasks = PMO.aufgabenOf(db, ws.id).sort(function (a, b) { return (a.faellig || "9999") < (b.faellig || "9999") ? -1 : 1; });
    if (!tasks.length) return PMO.empty("Noch keine Aufgaben.", "Legen Sie Aufgaben an oder erfassen Sie den Fortschritt manuell.");
    return h("div.tablecard", h("table.tbl",
      h("thead", h("tr", ["Aufgabe", "Jira", "Status", "Verantwortlich", "Fällig", ""].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", tasks.map(function (t) {
        var over = PMO.taskOverdue(t), fix = t.quelle === "jira";
        var sel = PMO.select("status", cfg.aufgabenStatus.map(function (s) { return { value: s.id, label: s.name }; }), t.status);
        sel.className = "sel-inline"; sel.setAttribute("aria-label", "Status von " + t.titel);
        if (fix) sel.disabled = true;
        sel.addEventListener("change", function () {
          ctx.store.upsert("aufgaben", Object.assign({}, t, { status: sel.value }), ctx.user())
            .then(function () { PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
        });
        return h("tr",
          h("td", h("strong", t.titel)),
          h("td", PMO.jiraLink(t)),
          h("td", PMO.taskPill(cfg, t.status), fix ? null : [h("br"), sel]),
          h("td", t.verantwortlich || "–"),
          h("td.nowrap", t.faellig ? PMO.formatTermin(t.faellig) : "–", over ? h("span.over-t", " überfällig") : null),
          h("td.nowrap",
            fix ? h("span.small.muted", { title: "Aus Jira importiert, Jira ist führend" }, "Schreibgeschützt (Jira) ") : h("button.btn.sm.ghost", { type: "button", "aria-label": "Aufgabe " + t.titel + " bearbeiten", onclick: function () { guard(ctx, function () { editTask = t.id; ctx.rerender(); }); } }, "Bearbeiten"), " ",
            h("button.btn.sm.danger", { type: "button", "aria-label": "Aufgabe " + t.titel + " löschen", onclick: function () {
              if (!window.confirm("Aufgabe „" + t.titel + "“ wirklich löschen?")) return;
              ctx.store.remove("aufgaben", t.id, ctx.user()).then(function () { PMO.toast("Aufgabe gelöscht", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
            } }, "Löschen")));
      }))));
  }

  /* ---------- Detail ---------- */
  function detail(content, db, ini, ws, cfg, ctx) {
    var p = PMO.wsProgress(db, ws), c = PMO.taskCounts(db, ws.id);
    var ms = PMO.milestonesOf(db, ini.id).filter(function (m) { return m.workstreamId === ws.id; });
    var editing = editWs === ws.id;
    content.appendChild(h("div.page-head", h("h2", ws.titel),
      h("div.head-r", PMO.statusPill(cfg, PMO.epicStatus(db, ws)),
        editing ? null : h("button.btn.ghost", { type: "button", onclick: function () { guard(ctx, function () { editWs = ws.id; ctx.rerender(); }); } }, "Epic bearbeiten"),
        h("button.btn.sm.danger", { type: "button", onclick: function () { deleteWs(ws, ini, ctx, c.total); } }, "Löschen"))));
    if (editing) content.appendChild(wsForm(db, ini, ws, cfg, ctx));
    else content.appendChild(h("div.cards.cards-s",
      card("Einheit", [h("p.big", ws.einheit || "–"), ws.zugesagt === false ? h("p.small.muted", "Neuer Scope (nach der Zusage)") : null]),
      card("Confidence " + PMO.JIRA, confCard(db, ws, ctx), "wide"),
      card("Zeitraum", h("p", PMO.formatTermin(ws.start) + " bis " + PMO.formatTermin(ws.ende))),
      card("Fortschritt", [PMO.progressBar(p.pct, "Fortschritt", p.pct === null ? null : PMO.wsSoll(ws)), h("p.small.muted.mt", p.total ? p.done + " von " + p.total + " Aufgaben erledigt" + (p.geschaetzt ? " · Wert manuell geschätzt" : "") : (p.geschaetzt ? "Manuell geschätzt" : "Noch keine Aufgaben"))]),
      card("Aufgaben", h("p", c.offen + " offen" + (c.blockiert ? ", " + c.blockiert + " blockiert" : "") + (c.ueberfaellig ? ", " + c.ueberfaellig + " überfällig" : "")))));

    if (ms.length) content.appendChild(h("section.card.mt-b", h("h3", "Meilensteine dieses Epics"), h("ul.ms-list", ms.map(function (m) {
      return h("li.ms-row", h("a.ms-link", { href: "#/b/vorhaben/" + ini.id + "/plan?ms=" + m.id }, PMO.msMark(m), h("span.ms-date", PMO.formatTermin(m.termin)), h("span.ms-body", h("strong", m.titel)),
        h("span.ms-state." + (m.status === "erreicht" ? "done" : PMO.isOverdue(m) ? "over" : "open"), PMO.msStateText(m))));
    }))));

    var sec = h("section.ms-section", { "aria-labelledby": "t-h" },
      h("div.page-head", h("h2#t-h", "Aufgaben"), h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { editTask = "neu"; ctx.rerender(); }); } }, "Aufgabe anlegen")));
    if (editTask === "neu") sec.appendChild(taskForm(db, ws, { status: "offen" }, cfg, ctx));
    else if (editTask) { var cur = (db.aufgaben || []).filter(function (t) { return t.id === editTask; })[0]; if (cur) sec.appendChild(taskForm(db, ws, cur, cfg, ctx)); }
    sec.appendChild(h("div.card.tablecard", taskTable(db, ws, cfg, ctx)));
    content.appendChild(sec);
    if (editTask) setTimeout(function () { var f = content.querySelector(".taskform input"); if (f) f.focus(); }, 30);
  }
  function card(title, body, cls) { return h("section.card" + (cls ? "." + cls : ""), h("h3", title), body); }

  PMO.viewWorkstreams = function (content, ctx, ini, route) {
    var db = ctx.db, cfg = db.stammwerte, key = ini.id + "/" + (route.sub || "");
    if (lastKey !== key) { editWs = null; editTask = null; lastKey = key; PMO.resetJiraImport(); }
    if (!route.sub) { list(content, db, ini, cfg, ctx); return; }
    var ws = (db.workstreams || []).filter(function (w) { return w.id === route.sub && w.initiativeId === ini.id; })[0];
    if (!ws) { content.appendChild(PMO.empty("Epic nicht gefunden.", "", h("a.btn", { href: "#/b/vorhaben/" + ini.id + "/workstreams" }, "Zur Liste"))); return; }
    detail(content, db, ini, ws, cfg, ctx);
  };
  PMO.resetWorkstreamView = function () { editWs = null; editTask = null; lastKey = null; PMO.resetJiraImport && PMO.resetJiraImport(); };
})();
