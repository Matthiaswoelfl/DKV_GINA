/* V2c Risiken einer Initiative: 5x5-Matrix und Register. Eine Matrix je Initiative, keine übergreifende. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail, guard = PMO.guard;
  var editRisk = null;   // Risiko-ID, "neu" oder null
  var showClosed = false;
  var LV = { niedrig: { cls: "ok", icon: "●", name: "Niedrig" }, mittel: { cls: "warn", icon: "▲", name: "Mittel" }, hoch: { cls: "err", icon: "■", name: "Hoch" } };
  var W = ["", "sehr selten", "selten", "möglich", "wahrscheinlich", "sehr wahrscheinlich"];
  var A = ["", "gering", "spürbar", "erheblich", "schwer", "existenzbedrohend"];

  PMO.riskPill = function (cfg, score) {
    var l = LV[PMO.riskLevel(score, cfg)];
    return h("span.pill." + l.cls, h("span", { "aria-hidden": "true" }, l.icon), l.name + " (" + score + ")");
  };
  PMO.resetRisikoView = function () { editRisk = null; showClosed = false; };

  function opts(labels, withEmpty) {
    var o = withEmpty ? [{ value: "", label: "Bitte wählen" }] : [];
    for (var i = 1; i <= 5; i++) o.push({ value: i, label: i + " – " + labels[i] });
    return o;
  }

  function form(ini, r, cfg, ctx) {
    var isNew = !r.id;
    var f = h("form.card.form.riskform", { novalidate: true, "aria-label": isNew ? "Risiko anlegen" : "Risiko ändern" });
    f.appendChild(h("div.grid",
      F("r-titel", "Risiko", I("titel", r.titel, { maxlength: 200 }), { required: true, wide: true }),
      F("r-besch", "Beschreibung", PMO.textarea("beschreibung", r.beschreibung, 2), { wide: true }),
      F("r-kat", "Kategorie", PMO.select("kategorie", [{ value: "", label: "Bitte wählen" }].concat(cfg.risikoKategorien.map(function (k) { return { value: k, label: k }; })), r.kategorie || ""), { required: true }),
      F("r-status", "Status", PMO.select("status", cfg.risikoStatus.map(function (s) { return { value: s.id, label: s.name }; }), r.status || "offen"), { required: true }),
      F("r-w", "Wahrscheinlichkeit", PMO.select("wahrscheinlichkeit", opts(W, true), r.wahrscheinlichkeit || ""), { required: true }),
      F("r-a", "Auswirkung", PMO.select("auswirkung", opts(A, true), r.auswirkung || ""), { required: true, hint: "Der Score ergibt sich aus Wahrscheinlichkeit × Auswirkung." }),
      F("r-mass", "Maßnahme", PMO.textarea("massnahme", r.massnahme, 2), { wide: true }),
      F("r-wer", "Verantwortlich", I("verantwortlich", r.verantwortlich)),
      F("r-frist", "Frist", I("frist", r.frist, { type: "date" }))));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; editRisk = null; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f);
      var rec = Object.assign({}, r, { initiativeId: ini.id, titel: v.titel, beschreibung: v.beschreibung, kategorie: v.kategorie,
        wahrscheinlichkeit: v.wahrscheinlichkeit ? +v.wahrscheinlichkeit : "", auswirkung: v.auswirkung ? +v.auswirkung : "",
        massnahme: v.massnahme, verantwortlich: v.verantwortlich, frist: v.frist, status: v.status });
      var errs = PMO.validateRisiko(rec, cfg);
      PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("risiken", rec, ctx.user()).then(function () {
        ctx.dirty = false; editRisk = null; PMO.toast("Gespeichert", "ok"); ctx.rerender();
      }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  /* Matrix: Spalten = Wahrscheinlichkeit 1..5, Zeilen = Auswirkung 5..1; Punkte = nummerierte aktive Risiken */
  function matrix(ini, ranked, num, cfg) {
    var rows = [];
    for (var a = 5; a >= 1; a--) {
      var cells = [h("th", { scope: "row" }, h("span.small", a + " " + A[a]))];
      for (var w = 1; w <= 5; w++) {
        var here = ranked.filter(function (r) { return +r.wahrscheinlichkeit === this.w && +r.auswirkung === this.a; }, { w: w, a: a });
        var lvl = PMO.riskLevel(w * a, cfg);
        var txt = "Wahrscheinlichkeit " + w + ", Auswirkung " + a + ", Score " + w * a + ", Stufe " + LV[lvl].name + (here.length ? ": Risiko " + here.map(function (r) { return num[r.id]; }).join(", ") : ": kein Risiko");
        cells.push(h("td.rm-" + lvl, { "aria-label": txt },
          h("span.rm-s", w * a),
          here.map(function (r) { return h("a.rm-dot", { href: "#/initiative/" + ini.id + "/risiken?r=" + r.id, title: num[r.id] + ". " + r.titel + " (Score " + PMO.riskScore(r) + ")", "aria-label": "Risiko " + num[r.id] + ": " + r.titel }, num[r.id]); })));
      }
      rows.push(h("tr", cells));
    }
    var head = h("tr", h("td.rm-corner"), [1, 2, 3, 4, 5].map(function (w) { return h("th", { scope: "col" }, h("span.small", w + " " + W[w])); }));
    return h("div.rm-wrap", h("table.rm", h("caption", "Risikomatrix: Auswirkung (Zeilen) gegen Wahrscheinlichkeit (Spalten)"), h("thead", head), h("tbody", rows)),
      h("p.legend.small.muted", h("span.rm-key.rm-niedrig"), " Niedrig 1–" + (cfg.schwellen.risikoMittelAb - 1) + " ", h("span.rm-key.rm-mittel"), " Mittel " + cfg.schwellen.risikoMittelAb + "–" + (cfg.schwellen.risikoHochAb - 1) + " ", h("span.rm-key.rm-hoch"), " Hoch ab " + cfg.schwellen.risikoHochAb + ". Nur aktive Risiken, Zahlen siehe Register."));
  }

  function register(db, ini, ranked, num, cfg, ctx, hi) {
    var closed = PMO.risikenOf(db, ini.id).filter(function (r) { return !PMO.riskAktiv(r); });
    var list = ranked.concat(showClosed ? closed : []);
    if (!list.length) return PMO.empty("Noch keine Risiken.", "Legen Sie das erste Risiko an.");
    var stName = {}; cfg.risikoStatus.forEach(function (s) { stName[s.id] = s.name; });
    return h("div.tablecard", h("table.tbl",
      h("thead", h("tr", ["Nr.", "Risiko", "Score", "Kategorie", "Status", "Maßnahme", "Verantwortlich", "Frist", ""].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", list.map(function (r) {
        var over = r.frist && PMO.riskAktiv(r) && r.frist < PMO.dayKey(PMO.today());
        return h("tr" + (r.id === hi ? ".hi" : "") + (PMO.riskAktiv(r) ? "" : ".inactive"), { id: "r-" + r.id },
          h("td", num[r.id] || "–"),
          h("td", h("strong", r.titel), r.beschreibung ? h("br") : null, r.beschreibung ? h("span.small.muted", r.beschreibung) : null),
          h("td", PMO.riskPill(cfg, PMO.riskScore(r)), h("br"), h("span.small.muted", "W " + r.wahrscheinlichkeit + " × A " + r.auswirkung)),
          h("td", r.kategorie), h("td", stName[r.status] || r.status),
          h("td", r.massnahme && r.massnahme.trim() ? r.massnahme : (PMO.riskAktiv(r) ? h("span.over-t", "Keine Maßnahme") : "–")),
          h("td", r.verantwortlich || "–"),
          h("td.nowrap", r.frist ? PMO.formatTermin(r.frist) : "–", over ? h("span.over-t", " überfällig") : null),
          h("td.nowrap",
            h("button.btn.sm.ghost", { type: "button", "aria-label": "Risiko " + r.titel + " bearbeiten", onclick: function () { guard(ctx, function () { editRisk = r.id; ctx.rerender(); }); } }, "Bearbeiten"), " ",
            h("button.btn.sm.danger", { type: "button", "aria-label": "Risiko " + r.titel + " löschen", onclick: function () {
              if (!window.confirm("Risiko „" + r.titel + "“ wirklich löschen?")) return;
              ctx.store.remove("risiken", r.id, ctx.user()).then(function () { PMO.toast("Risiko gelöscht", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
            } }, "Löschen")));
      }))));
  }

  PMO.viewRisiken = function (content, ctx, ini, route) {
    var db = ctx.db, cfg = db.stammwerte, hi = route.query && route.query.r;
    var ranked = PMO.riskRanked(db, ini.id), num = {};
    ranked.forEach(function (r, i) { num[r.id] = i + 1; });
    var s = PMO.riskSummary(db, ini.id, cfg);
    var closedN = PMO.risikenOf(db, ini.id).length - ranked.length;
    content.appendChild(h("div.page-head", h("h2", "Risiken"),
      h("div.head-r", PMO.csvButton("Als CSV exportieren", "risiken", function () {
        return [["Nr.", "Risiko", "Kategorie", "Wahrscheinlichkeit", "Auswirkung", "Score", "Status", "Maßnahme", "Verantwortlich", "Frist"],
          PMO.risikenOf(db, ini.id).map(function (r) { return [num[r.id] || "", r.titel, r.kategorie, r.wahrscheinlichkeit, r.auswirkung, PMO.riskScore(r), r.status, r.massnahme || "", r.verantwortlich || "", r.frist || ""]; })];
      }), h("label.check", h("input", { type: "checkbox", checked: showClosed, onchange: function (e) { showClosed = e.target.checked; ctx.rerender(); } }), " Geschlossene zeigen (" + closedN + ")"),
        h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { editRisk = "neu"; ctx.rerender(); }); } }, "Risiko anlegen"))));
    content.appendChild(h("p.muted.small", s.aktiv ? s.aktiv + " aktive Risiken, höchster Score " + s.max + ", " + s.hoch + " mit Stufe „Hoch“, " + s.ohneMassnahme + " ohne Maßnahme." : "Keine aktiven Risiken."));
    if (editRisk === "neu") content.appendChild(form(ini, { status: "offen" }, cfg, ctx));
    else if (editRisk) { var cur = (db.risiken || []).filter(function (r) { return r.id === editRisk; })[0]; if (cur) content.appendChild(form(ini, cur, cfg, ctx)); }
    content.appendChild(h("section.card", { "aria-label": "Risikomatrix" }, matrix(ini, ranked, num, cfg)));
    content.appendChild(h("section.mt", { "aria-labelledby": "rr-h" }, h("h3#rr-h", "Risikoregister"), register(db, ini, ranked, num, cfg, ctx, hi)));
    if (hi) setTimeout(function () { var el = document.getElementById("r-" + hi); if (el) el.scrollIntoView({ block: "center" }); }, 30);
    if (editRisk) setTimeout(function () { var x = content.querySelector(".riskform input"); if (x) x.focus(); }, 30);
  };
})();
