/* V2 Initiative: Kopf, Reiter (Überblick · Plan · Workstreams), Bearbeitung von Stammdaten und Meilensteinen */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, collect = PMO.collect, fail = PMO.fail, guard = PMO.guard;
  var editMs = null;      // Meilenstein-ID, "neu" oder null
  var editIni = false;    // Stammdaten im Bearbeitungsmodus
  var lastId = null;

  function card(title, body, cls) { return h("section.card" + (cls ? "." + cls : ""), h("h3", title), body); }
  function text(s) { return s && String(s).trim() ? h("p", s) : h("p.muted", "Nicht angegeben"); }

  function phaseBar(cfg, phase) {
    return h("ol.phasebar", { "aria-label": "Prozessphasen" }, cfg.phasen.map(function (p) {
      var st = p.nr < phase ? "done" : p.nr === phase ? "now" : "todo";
      return h("li.ph." + st, { "aria-current": st === "now" ? "step" : false },
        h("span.ph-n", p.nr), h("span.ph-t", p.name), h("span.sr-only", st === "done" ? " (abgeschlossen)" : st === "now" ? " (aktuell)" : " (offen)"));
    }));
  }

  /* ---------- Überblick ---------- */
  function wsSummary(db, ini, cfg) {
    var list = PMO.workstreamsOf(db, ini.id);
    if (!list.length) return PMO.empty("Noch keine Epics.", "Legen Sie im Reiter „Epics“ den ersten an.");
    return h("ul.ws-mini", list.map(function (w) {
      var p = PMO.wsProgress(db, w), c = PMO.taskCounts(db, w.id);
      return h("li", h("a.ws-mini-row", { href: "#/b/vorhaben/" + ini.id + "/workstreams/" + w.id },
        h("span.ws-mini-t", h("strong", w.titel), h("span.muted.small", (w.verantwortlich || "–") + " · " + c.offen + " offen" + (c.blockiert ? " · " + c.blockiert + " blockiert" : ""))),
        PMO.statusPill(cfg, w.status), PMO.progressBar(p.pct, "Fortschritt " + w.titel)));
    }));
  }

  function nextMilestones(db, ini) {
    var list = PMO.milestonesOf(db, ini.id).filter(function (m) { return m.status === "offen"; }).slice(0, 3);
    if (!list.length) return h("p.muted", "Keine offenen Meilensteine.");
    return h("ul.ms-list", list.map(function (m) {
      return h("li.ms-row", h("a.ms-link", { href: "#/b/vorhaben/" + ini.id + "/plan?ms=" + m.id },
        PMO.msMark(m), h("span.ms-date", PMO.formatTermin(m.termin)), h("span.ms-body", h("strong", m.titel)),
        h("span.ms-state." + (PMO.isOverdue(m) ? "over" : "open"), PMO.msStateText(m))));
    }));
  }

  function fortschrittBody(db, ini, cfg, pct) {
    var a = PMO.ampeln(db, ini, cfg);
    if (pct === null) return h("p.muted.small", "Noch nicht berechenbar: Es gibt keine Aufgaben und keine geschätzten Epics.");
    var dev = a.abweichung;
    var txt = "Ist " + a.ist + " %" + (a.soll !== null ? ", Soll " + a.soll + " % (verstrichene Zeit der Epics), Abweichung " + (dev > 0 ? "+" : "") + dev + " Prozentpunkte." : ".");
    var diff = a.vorschlag !== ini.status;
    return [PMO.progressBar(pct, "Gesamtfortschritt", a.soll), h("p.small.mt", txt),
      h("div.ampeln.mt", PMO.ampel(cfg, "Zeit", a.zeit), PMO.ampel(cfg, "Fortschritt", a.fortschritt), PMO.ampel(cfg, "Risiko", a.risiko), PMO.ampel(cfg, "Budget", a.budget, !PMO.budgetSicht(db))),
      h("p.small.muted.mt", a.ueberfaellig + " überfällige Meilensteine, größte Verschiebung " + a.verschiebung + " Tage. Vorschlag aus den Daten: " + PMO.statusName(cfg, a.vorschlag) + (diff ? " – der gepflegte Status lautet „" + PMO.statusName(cfg, ini.status) + "“, bitte prüfen." : " – entspricht dem gepflegten Status.") + " Der Status bleibt Ihre Entscheidung.")];
  }

  function riskCard(db, ini, cfg) {
    var top = PMO.riskRanked(db, ini.id).slice(0, 3), sm = PMO.riskSummary(db, ini.id, cfg);
    return [sm.aktiv ? h("p.small", sm.aktiv + " aktive Risiken, höchster Score " + sm.max + ", " + sm.hoch + " mit Stufe „Hoch“.") : h("p.muted", "Keine aktiven Risiken erfasst."),
      top.length ? h("ul.ms-list", top.map(function (r) {
        return h("li.ms-row", h("a.ms-link", { href: "#/b/vorhaben/" + ini.id + "/risiken?r=" + r.id }, PMO.riskPill(cfg, PMO.riskScore(r)), h("span.ms-body", h("strong", r.titel))));
      })) : null,
      h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/risiken" }, "Zur Risikomatrix"))];
  }

  function budgetCard(db, ini, cfg) {
    var c = PMO.budgetCalc(db, ini, cfg);
    if (!c) return [h("p.muted", "Noch kein Budget festgelegt."), h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/budget" }, "Budget festlegen"))];
    return [PMO.progressBar(Math.min(100, c.verbrauch), "Budget verbraucht"),
      h("p.small.mt", PMO.eur(c.istSum) + " von " + PMO.eur(c.frei) + " verbraucht (" + c.verbrauch + " %)."),
      h("p.small", c.prognose === null ? "Noch keine Prognose (kein Ist erfasst)." : "Prognose " + PMO.eur(c.prognose) + " (" + c.prognoseProzent + " %), Reichweite " + (c.reichweite === null ? "–" : c.reichweite.toFixed(1).replace(".", ",") + " Monate") + "."),
      h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/budget" }, "Zum Budget"))];
  }

  function kpiCard(db, ini) {
    var l = PMO.kpisOf(db, ini.id);
    if (!l.length) return [h("p.muted", "Noch keine KPIs zugeordnet."), h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/kpis" }, "KPI zuordnen"))];
    return [h("ul.kpi-mini", l.slice(0, 4).map(function (c) {
      return h("li", h("a.ws-mini-row", { href: "#/b/vorhaben/" + ini.id + "/kpis" },
        h("span.ws-mini-t", h("strong", c.kpi.titel), h("span.muted.small", c.ist === null ? "kein Messwert" : "Ist " + PMO.zahl(c.ist, c.kpi.einheit) + " · Ziel " + PMO.zahl(c.ziel, c.kpi.einheit))),
        PMO.progressBar(c.pct === null ? null : Math.max(0, Math.min(100, c.pct)), "Zielerreichung " + c.kpi.titel)));
    })), l.length > 4 ? h("p.small.muted", "und " + (l.length - 4) + " weitere") : null, h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/kpis" }, "Zu den KPIs"))];
  }

  function berichtCard(db, ini, cfg) {
    var b = PMO.statusberichteOf(db, ini.id)[0], link = h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/verlauf" }, "Zum Verlauf"));
    if (!b) return [h("p.muted", "Noch kein Statusbericht."), link];
    return [h("p.small", h("strong", PMO.formatTermin(b.datum)), " · " + (b.verfasser || "ohne Verfasser")),
      h("p.small", [["ampelZeit", "Zeit"], ["ampelBudget", "Budget"], ["ampelRisiko", "Risiko"], ["ampelUmfang", "Umfang"]].map(function (d) { return h("span.tl-a", h("span.muted", d[1] + " "), PMO.statusPill(cfg, b[d[0]])); })),
      h("p", b.zusammenfassung), link];
  }

  function entCard(db, ini) {
    var l = PMO.entscheidungenOf(db, ini.id).filter(PMO.entscheidungOffen);
    if (!l.length) return [h("p.muted", "Keine offenen Entscheidungen."), h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/verlauf" }, "Zum Verlauf"))];
    return [h("ul.ms-list", l.slice(0, 3).map(function (e) {
      return h("li.ms-row", h("a.ms-link", { href: "#/b/vorhaben/" + ini.id + "/verlauf?e=" + e.id }, h("span.ms-body", h("strong", e.titel), h("span.small.muted", (e.benoetigtVon || "–") + (e.bis ? " · bis " + PMO.formatTermin(e.bis) : ""))),
        PMO.entscheidungUeberfaellig(e) ? h("span.ms-state.over", "überfällig") : null));
    })), l.length > 3 ? h("p.small.muted", "und " + (l.length - 3) + " weitere") : null];
  }

  function pflegeCard(db, ini, cfg) {
    var l = PMO.pflege(db, ini, cfg);
    return l.length ? PMO.pflegeListe(l) : h("p.muted", "Nichts offen.");
  }

  function showView(db, ini, cfg, ctx) {
    var pct = PMO.iniProgress(db, ini.id), fp = PMO.vorhabenFortschritt(db, ini.id), bw = PMO.bewertungOf(db, ini.id), rh = PMO.rahmenOf(db, ini.rahmenId);
    return h("div.cards",
      card("Status", PMO.statusKarte(db, ini, ctx)),
      card("Rahmen-Initiative", h("p", rh ? rh.titel : "–")),
      card("Bewertung", bw && PMO.rangfolgeFrei(db) ? [h("p", "Kategorie ", h("strong", bw.kategorie), bw.durchschnitt != null && bw.kategorie !== "A" ? ", Durchschnitt " + String(bw.durchschnitt).replace(".", ",") : ""), h("p.small.muted", bw.demoBedarf ? "Demo vorgesehen" : "Keine Demo")] : h("p.muted", bw ? "Kategorie und Score nach Freigabe." : "Noch nicht bewertet.")),
      card("Beschreibung", text(ini.beschreibung)),
      card("Ziel", text(ini.ziel)),
      card("Verantwortung", h("dl.kv", h("dt", "Spoke"), h("dd", ini.spoke || "–"), h("dt", "Projektmanager"), h("dd", ini.projektmanager || "–"))),
      card("Fortschritt (zugesagte Epics)", [h("p.big", fp.pct == null ? "–" : fp.pct + " %"), h("p.small", fp.erledigt + " von " + fp.zugesagt + " zugesagten Epics erledigt" + (fp.neuerScope ? "; " + fp.neuerScope + " Epic(s) neuer Scope zählen getrennt" : "") + ".")]),
      card("Weitere Signale (Zeit, Risiko, Budget)", fortschrittBody(db, ini, cfg, pct), "wide"),
      card("Fertigstellung", h("p.big", ini.fertigstellung ? PMO.formatTermin(ini.fertigstellung) : "Termin offen")),
      card("Epics", [wsSummary(db, ini, cfg), h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/workstreams" }, "Alle Epics und Aufgaben"))], "span2"),
      card("Top-Risiken", riskCard(db, ini, cfg)),
      card("Letzter Statusbericht", berichtCard(db, ini, cfg)),
      card("Offene Entscheidungen", entCard(db, ini)),
      card("Pflegehinweise", pflegeCard(db, ini, cfg)),
      card("KPIs", kpiCard(db, ini)),
      PMO.budgetSicht(db) ? card("Budget", budgetCard(db, ini, cfg)) : null,
      card("Nächste Meilensteine", [nextMilestones(db, ini), h("p.mt", h("a", { href: "#/b/vorhaben/" + ini.id + "/plan" }, "Zum Plan"))]),
      card("Prozessphase und aktueller Stand", [phaseBar(cfg, +ini.phase), h("p.mt", ini.aktuellerStand || "Kein aktueller Stand erfasst.")], "wide"));
  }

  /* ---------- Stammdaten bearbeiten ---------- */
  function iniForm(ini, cfg, ctx, isNew) {
    var F = PMO.field, I = PMO.input;
    var form = h("form.card.form", { novalidate: true, "aria-label": isNew ? "Vorhaben anlegen" : "Stammdaten bearbeiten" });
    var aktiv = h("input", { type: "checkbox", "data-key": "aktiv", checked: ini.aktiv !== false });
    form.appendChild(h("div.grid",
      F("f-titel", "Titel " + PMO.JIRA, I("titel", ini.titel, { maxlength: 200 }), { required: true, wide: true }),
      F("f-fertig", "Fertigstellung", I("fertigstellung", ini.fertigstellung, { type: "month" }), { hint: "Monat; leer lassen, wenn offen." }),
      F("f-besch", "Beschreibung", PMO.textarea("beschreibung", ini.beschreibung, 3), { wide: true }),
      F("f-ziel", "Ziel", PMO.textarea("ziel", ini.ziel, 2), { wide: true }),
      F("f-rahmen", "Rahmen-Initiative", PMO.select("rahmenId", [{ value: "", label: "Bitte wählen" }].concat((ctx.db.rahmen || []).map(function (r) { return { value: r.id, label: r.titel }; })), ini.rahmenId || ""), { required: true }),
      F("f-phase", "Prozessphase", PMO.select("phase", cfg.phasen.map(function (p) { return { value: p.nr, label: p.nr + " – " + p.name }; }), ini.phase || 1), { required: true }),
      F("f-stand", "Aktueller Stand", I("aktuellerStand", ini.aktuellerStand)),
      F("f-spoke", "Spoke", I("spoke", ini.spoke)),
      F("f-pm", "Projektmanager", I("projektmanager", ini.projektmanager)),
      h("div.field.wide", h("label.check", aktiv, " Aktiv (nicht aktive Vorhaben erscheinen nicht in Übersicht und Projektplan)"))));
    form.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; editIni = false; if (isNew) location.hash = "#/b/vorhaben"; else ctx.rerender(); } }, "Abbrechen")));
    form.addEventListener("input", function () { ctx.dirty = true; });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(form);
      var rec = Object.assign({}, ini, v, { phase: +v.phase, aktiv: !!v.aktiv });
      var errs = PMO.validateInitiative(rec, cfg);
      PMO.showErrors(form, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("initiativen", rec, ctx.user()).then(function (saved) {
        return isNew ? saved : PMO.jiraSchreiben(ctx, ini.id, "Titel", ini.titel, rec.titel).then(function () { return saved; });
      }).then(function (saved) {
        ctx.dirty = false; editIni = false; PMO.toast("Gespeichert", "ok");
        if (isNew) location.hash = "#/b/vorhaben/" + saved.id; else ctx.rerender();
      }).catch(function (e) { fail(e, ctx); });
    });
    return form;
  }

  /* ---------- Plan: Meilensteine ---------- */
  function terminKind(t) { var p = PMO.parseTermin(t); return p ? p.kind : "monat"; }
  var KIND_TYPE = { monat: "month", kw: "week", tag: "date" };

  function msForm(db, ini, ms, cfg, ctx) {
    var F = PMO.field, isNew = !ms.id;
    var form = h("form.card.form.msform", { novalidate: true, "aria-label": isNew ? "Meilenstein anlegen" : "Meilenstein ändern" });
    var kind = terminKind(ms.termin);
    var terminIn = PMO.input("termin", ms.termin, { type: KIND_TYPE[kind] });
    var kindSel = PMO.select("_art", [{ value: "monat", label: "Monat" }, { value: "kw", label: "Kalenderwoche" }, { value: "tag", label: "Tag" }], kind);
    kindSel.addEventListener("change", function () { terminIn.type = KIND_TYPE[kindSel.value]; terminIn.value = ""; });
    var mg = h("input", { type: "checkbox", "data-key": "managementRelevant", checked: !!ms.managementRelevant });
    var vosiSel = PMO.terminSelect(db, ms.terminId || "", !PMO.istPmo(db));
    vosiSel.addEventListener("change", function () { if (vosiSel.value) mg.checked = true; });
    var wsOpts = [{ value: "", label: "Keinem Epic zugeordnet" }].concat(PMO.workstreamsOf(db, ini.id).map(function (w) { return { value: w.id, label: w.titel }; }));
    form.appendChild(h("div.grid",
      F("m-titel", "Titel", PMO.input("titel", ms.titel, { maxlength: 200 }), { required: true, wide: true }),
      F("m-besch", "Beschreibung", PMO.textarea("beschreibung", ms.beschreibung, 2), { wide: true }),
      F("m-art", "Terminart", kindSel),
      F("m-termin", "Termin", terminIn, { required: true }),
      F("m-phase", "Prozessphase", PMO.select("phase", [{ value: "", label: "Bitte wählen" }].concat(cfg.phasen.map(function (p) { return { value: p.nr, label: p.nr + " – " + p.name }; })), ms.phase || ""), { required: true }),
      F("m-ws", "Epic", PMO.select("workstreamId", wsOpts, ms.workstreamId || "")),
      F("m-status", "Status", PMO.select("status", cfg.meilensteinStatus.map(function (s) { return { value: s.id, label: s.name }; }), ms.status || "offen"), { required: true }),
      F("m-termin", "Zugeordneter Termin", vosiSel, { hint: PMO.istPmo(db) ? "Termin, an dem dieser Meilenstein besprochen wird. Setzt die Management-Markierung." : "Die Zuordnung setzt nur die Portfoliomanagerin." }),
      h("div.field.wide", h("label.check.mgmt-check", mg, h("span", " Für Managementübersicht markieren"), h("span.hint", " Der Meilenstein erscheint dann in der Übersicht und im Projektplan mit Filter „Nur Management“.")))));
    form.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; editMs = null; ctx.rerender(); } }, "Abbrechen")));
    form.addEventListener("input", function () { ctx.dirty = true; });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(form);
      var rec = Object.assign({}, ms, { initiativeId: ini.id, workstreamId: v.workstreamId || "", titel: v.titel, beschreibung: v.beschreibung, termin: v.termin, phase: v.phase ? +v.phase : 0, status: v.status, managementRelevant: !!v.managementRelevant || !!v.terminId, terminId: v.terminId || "" });
      var errs = PMO.validateMilestone(rec, cfg);
      PMO.showErrors(form, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("meilensteine", rec, ctx.user()).then(function () {
        ctx.dirty = false; editMs = null; PMO.toast("Gespeichert", "ok"); ctx.rerender();
      }).catch(function (e) { fail(e, ctx); });
    });
    return form;
  }

  function msList(db, ini, cfg, ctx, hi) {
    var list = PMO.milestonesOf(db, ini.id);
    if (!list.length) return PMO.empty("Noch keine Meilensteine.", "Legen Sie den ersten Meilenstein an.");
    var wsName = {}; PMO.workstreamsOf(db, ini.id).forEach(function (w) { wsName[w.id] = w.titel; });
    return h("ul.ms-list.ms-edit", list.map(function (m) {
      return h("li.ms-row" + (m.id === hi ? ".hi" : ""), { id: "ms-" + m.id },
        h("div.ms-link",
          PMO.msMark(m), h("span.ms-date", PMO.formatTermin(m.termin)),
          h("span.ms-body", h("strong", m.titel),
            h("span.muted.small", "Phase " + m.phase + ": " + PMO.phaseName(cfg, m.phase) + (wsName[m.workstreamId] ? " · " + wsName[m.workstreamId] : "") + (m.beschreibung ? " · " + m.beschreibung : ""))),
          m.managementRelevant ? h("span.pill.blue", "Management") : null,
          m.terminId && PMO.terminOf(db, m.terminId) ? h("span.pill.blue", { title: PMO.terminOf(db, m.terminId).titel }, PMO.terminOf(db, m.terminId).typ + " " + PMO.formatTermin(PMO.terminOf(db, m.terminId).start.slice(0, 10)).slice(0, 6)) : null,
          m.status === "offen" && PMO.msShift(m) !== 0 ? h("span.pill.shift" + (PMO.msShift(m) > 0 ? ".late" : ""), { title: "Basistermin " + PMO.formatTermin(m.terminBasis) }, (PMO.msShift(m) > 0 ? "+" : "") + PMO.msShift(m) + " Tage") : null,
          h("span.ms-state." + (m.status === "erreicht" ? "done" : PMO.isOverdue(m) ? "over" : "open"), PMO.msStateText(m))),
        h("div.ms-act",
          h("button.btn.sm.ghost", { type: "button", "aria-label": "Meilenstein " + m.titel + " bearbeiten", onclick: function () { guard(ctx, function () { editMs = m.id; ctx.rerender(); }); } }, "Bearbeiten"),
          h("button.btn.sm.danger", { type: "button", "aria-label": "Meilenstein " + m.titel + " löschen", onclick: function () {
            if (!window.confirm("Meilenstein „" + m.titel + "“ wirklich löschen?")) return;
            ctx.store.remove("meilensteine", m.id, ctx.user()).then(function () { PMO.toast("Meilenstein gelöscht", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
          } }, "Löschen")));
    }));
  }

  function planTab(content, db, ini, cfg, ctx, query) {
    var hi = query && query.ms;
    content.appendChild(h("section.card.gsec", { "aria-labelledby": "gp-h" }, h("h2#gp-h", "Zeitplan"),
      h("p.muted.small", "Epics als Balken, Meilensteine als Marken. Klick auf Balken oder Marke öffnet den Eintrag, der Pfeil klappt die Aufgaben auf."),
      PMO.ganttInitiative(db, ini, cfg)));
    var msSec = h("section.ms-section", { "aria-labelledby": "ms-h" },
      h("div.page-head", h("h2#ms-h", "Meilensteine"),
        h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { editMs = "neu"; ctx.rerender(); }); } }, "Meilenstein anlegen")));
    if (editMs === "neu") msSec.appendChild(msForm(db, ini, { phase: ini.phase, status: "offen", managementRelevant: false }, cfg, ctx));
    else if (editMs) {
      var cur = db.meilensteine.filter(function (m) { return m.id === editMs; })[0];
      if (cur) msSec.appendChild(msForm(db, ini, cur, cfg, ctx));
    }
    msSec.appendChild(h("div.card", msList(db, ini, cfg, ctx, hi)));
    content.appendChild(msSec);
    if (hi) setTimeout(function () { var el = document.getElementById("ms-" + hi); if (el) el.scrollIntoView({ block: "center" }); }, 30);
    if (editMs) setTimeout(function () { var f = content.querySelector(".msform input,.msform select"); if (f) f.focus(); }, 30);
  }

  /* ---------- Rahmen ---------- */
  var PITCH = [["ausgangslage", "Ausgangslage"], ["outcome", "Outcome"], ["belege", "Belege"], ["abhaengigkeitenText", "Abhängigkeiten"], ["beitragTeams", "Beitrag der Teams"], ["fragenVorstand", "Fragen an den Vorstand"]];
  function pitchForm(ini, ctx) {
    var F = PMO.field, kann = PMO.istPmo(ctx.db);
    var fehlt = PITCH.filter(function (x) { return !String(ini[x[0]] || "").trim(); }).map(function (x) { return x[1]; });
    var form = h("form.card.form", { novalidate: true, "aria-label": "Pitch" });
    var felder = PITCH.map(function (x) { return F("pi-" + x[0], x[1], PMO.textarea(x[0], ini[x[0]] || "", 3), { wide: true }); });
    felder.push(F("pi-pt", "Plan-Aufwand (PT)", PMO.input("planAufwandPT", ini.planAufwandPT === undefined ? "" : ini.planAufwandPT, { type: "number", min: 0 })));
    form.appendChild(h("div.grid", felder));
    if (kann) form.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern")));
    else Array.prototype.forEach.call(form.querySelectorAll("textarea,input"), function (e) { e.disabled = true; });
    form.addEventListener("input", function () { ctx.dirty = true; });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(form), rec = Object.assign({}, ini, v, { planAufwandPT: v.planAufwandPT === "" ? "" : +v.planAufwandPT });
      ctx.store.upsert("initiativen", rec, ctx.user()).then(function () { ctx.dirty = false; PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return h("div", fehlt.length ? h("p.notice.small", { role: "note" }, h("strong", "Hinweis: "), "Noch leer: " + fehlt.join(", ") + ".") : null, form);
  }

  var TABS = [["ueberblick", "Überblick", ""], ["pitch", "Pitch", "/pitch"], ["plan", "Plan", "/plan"], ["workstreams", "Epics", "/workstreams"], ["risiken", "Risiken", "/risiken"], ["kpis", "KPIs", "/kpis"], ["budget", "Budget", "/budget"], ["verlauf", "Verlauf", "/verlauf"]];

  PMO.viewInitiative = function (root, ctx, route) {
    var db = ctx.db, cfg = db.stammwerte, id = route.id, query = route.query;
    var tab = route.tab || "ueberblick";
    var isNew = id === "neu";
    if (lastId !== id) { editMs = null; editIni = isNew; lastId = id; if (PMO.resetWorkstreamView) PMO.resetWorkstreamView(); if (PMO.resetRisikoView) PMO.resetRisikoView(); if (PMO.resetBudgetView) PMO.resetBudgetView(); if (PMO.resetKpiView) PMO.resetKpiView(); if (PMO.resetVerlaufView) PMO.resetVerlaufView(); }
    var ini = isNew ? { titel: "", rahmenId: "", phase: 1, aktiv: true } : db.initiativen.filter(function (i) { return i.id === id; })[0];
    if (!ini) { root.appendChild(PMO.empty("Vorhaben nicht gefunden.", "", h("a.btn", { href: "#/b/vorhaben" }, "Zur Liste"))); return; }

    var crumbs = [["Übersicht", "#/b/uebersicht"], isNew ? ["Neues Vorhaben"] : [ini.titel, "#/b/vorhaben/" + ini.id]];
    if (!isNew && tab === "workstreams") {
      crumbs[1][1] = "#/b/vorhaben/" + ini.id;
      crumbs.push(route.sub ? ["Epics", "#/b/vorhaben/" + ini.id + "/workstreams"] : ["Epics"]);
      if (route.sub) { var w = (db.workstreams || []).filter(function (x) { return x.id === route.sub; })[0]; crumbs.push([w ? w.titel : "Epic"]); }
    } else if (!isNew && tab === "pitch") crumbs.push(["Pitch"]);
    else if (!isNew && tab === "plan") crumbs.push(["Plan"]);
    else if (!isNew && tab === "risiken") crumbs.push(["Risiken"]);
    else if (!isNew && tab === "budget") crumbs.push(["Budget"]);
    else if (!isNew && tab === "kpis") crumbs.push(["KPIs"]);
    else if (!isNew && tab === "verlauf") crumbs.push(["Verlauf"]);
    else if (!isNew) crumbs = [["Übersicht", "#/b/uebersicht"], [ini.titel]];
    root.appendChild(PMO.crumbs(crumbs));

    var head = h("div.page-head",
      h("div", h("h1", { tabindex: "-1" }, isNew ? "Neues Vorhaben" : ini.titel),
        isNew ? null : h("p.muted.small", (ini.aktiv ? "" : "archiviert · ") + "zuletzt geändert " + (ini.geaendertAm || "").slice(0, 10) + " von " + (ini.geaendertVon || "–"))),
      isNew ? null : h("div.head-r", PMO.statusPill(cfg, ini.status), PMO.ring(+ini.phase, cfg.phasen.length), PMO.printButton(),
        tab === "ueberblick" && !editIni ? h("button.btn.ghost", { type: "button", onclick: function () { guard(ctx, function () { editIni = true; ctx.rerender(); }); } }, "Stammdaten bearbeiten") : null));
    root.appendChild(head);

    if (isNew) { root.appendChild(iniForm(ini, cfg, ctx, true)); return; }

    root.appendChild(h("nav.subtabs", { "aria-label": "Bereiche des Vorhabens" }, TABS.filter(function (t) { return t[0] !== "budget" || PMO.budgetSicht(db); }).map(function (t) {
      return h("a.subtab", { href: "#/b/vorhaben/" + ini.id + t[2], "aria-current": t[0] === tab ? "page" : false }, t[1]);
    })));
    var content = h("div.tabpanel");
    root.appendChild(content);
    if (tab === "pitch") content.appendChild(pitchForm(ini, ctx));
    else if (tab === "plan") planTab(content, db, ini, cfg, ctx, query);
    else if (tab === "workstreams") PMO.viewWorkstreams(content, ctx, ini, route);
    else if (tab === "risiken") PMO.viewRisiken(content, ctx, ini, route);
    else if (tab === "kpis") PMO.viewKpis(content, ctx, ini);
    else if (tab === "verlauf") PMO.viewVerlauf(content, ctx, ini, route);
    else if (tab === "budget") { if (PMO.budgetSicht(db)) PMO.viewBudget(content, ctx, ini); else content.appendChild(PMO.empty("Das Budget ist für Sie nicht sichtbar.", "Die Budgetzahlen sind auf ausgewählte Personen beschränkt. Fragen Sie das PMO.")); }
    else content.appendChild(editIni ? iniForm(ini, cfg, ctx, false) : showView(db, ini, cfg, ctx));
  };
  PMO.resetInitiativeView = function () { editMs = null; editIni = false; lastId = null; if (PMO.resetWorkstreamView) PMO.resetWorkstreamView(); if (PMO.resetRisikoView) PMO.resetRisikoView(); if (PMO.resetBudgetView) PMO.resetBudgetView(); if (PMO.resetKpiView) PMO.resetKpiView(); if (PMO.resetVerlaufView) PMO.resetVerlaufView(); };
})();
