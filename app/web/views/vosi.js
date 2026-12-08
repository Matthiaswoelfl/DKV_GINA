/* VoSi (Vorstandssitzung): Roadmap für die Übersicht (nur lesend) und Pflegeseite V6 (nur PMO).
   Themen werden nicht hier zugeordnet, sondern in der Initiative über „Vorlage in VoSi“. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, svg = PMO.svg, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail, guard = PMO.guard;
  var edit = null;   // "neu" | VoSi-ID | null
  PMO.resetVosiView = function () { edit = null; };

  /* Auswahlfeld „Vorlage in VoSi“ (für Meilenstein und Entscheidung) */
  PMO.vosiSelect = function (db, value, disabled) {
    var list = (db.vositermine || []).slice().sort(function (a, b) { return a.datum < b.datum ? -1 : 1; });
    var s = PMO.select("vosiId", [{ value: "", label: "Keine" }].concat(list.map(function (v) { return { value: v.id, label: v.titel + " (" + PMO.formatTermin(v.datum) + ")" }; })), value || "");
    if (disabled) s.disabled = true;
    return s;
  };

  function wann(r) {
    if (r.vergangen) return "stattgefunden";
    return r.tage === 0 ? "heute" : r.tage === 1 ? "morgen" : "in " + r.tage + " Tagen";
  }

  /* Roadmap: Zeitachse mit Rauten, darunter je Termin eine Themenkarte */
  PMO.vosiRoadmapView = function (db, ctx) {
    var rm = PMO.vosiRoadmap(db), months = [], k = rm.start;
    while (k <= rm.ende) { months.push(k); k = PMO.addMonths(k, 1); }
    var W = 1200, H = 92, L = 10, R = 10, axisY = 52, mw = (W - L - R) / months.length;
    var first = PMO.parseTermin(rm.start).start, lastEnd = PMO.parseTermin(rm.ende).end, span = lastEnd - first;
    function x(dateStr) { return L + (PMO.parseTermin(dateStr).start - first) / span * (W - L - R); }
    var desc = rm.termine.length ? "VoSi-Roadmap: " + rm.termine.map(function (r) { return r.v.titel + " am " + PMO.formatTermin(r.v.datum) + ", " + r.themen.length + " Themen"; }).join("; ") + "." : "Keine VoSi-Termine im Zeitraum.";
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": desc, "class": "rm-svg", width: "100%" });
    months.forEach(function (m, i) {
      var mx = L + i * mw;
      el.appendChild(svg("line", { x1: mx, x2: mx, y1: axisY - 6, y2: axisY + 6, "class": "rm-tick" }));
      var t = svg("text", { x: mx + mw / 2, y: axisY + 26, "text-anchor": "middle", "class": "rm-m" }); t.textContent = PMO.monthLabel(m); el.appendChild(t);
    });
    el.appendChild(svg("line", { x1: L, x2: W - R, y1: axisY, y2: axisY, "class": "rm-axis" }));
    var hx = x(PMO.dayKey(PMO.today()));
    el.appendChild(svg("line", { x1: hx, x2: hx, y1: 12, y2: axisY + 8, "class": "rm-heute" }));
    var th = svg("text", { x: hx + 4, y: 14, "class": "rm-heute-t" }); th.textContent = "heute"; el.appendChild(th);
    rm.termine.forEach(function (r) {
      var px = x(r.v.datum), cls = "rm-raute" + (r.vergangen ? " past" : "") + (r.naechster ? " next" : "");
      el.appendChild(svg("path", { d: "M" + px + " " + (axisY - 10) + " l9 10 l-9 10 l-9 -10 z", "class": cls }));
      var t = svg("text", { x: px, y: axisY - 16, "text-anchor": "middle", "class": "rm-d" + (r.vergangen ? " past" : "") + (r.naechster ? " next" : "") });
      t.textContent = "VoSi " + PMO.formatTermin(r.v.datum).slice(0, 5) + "."; el.appendChild(t);
    });

    var cards = h("div.rm-cards", { role: "list" }, rm.termine.map(function (r) {
      return h("section.rm-card" + (r.vergangen ? ".past" : "") + (r.naechster ? ".next" : ""), { role: "listitem", "aria-label": r.v.titel + ", " + PMO.formatTermin(r.v.datum) },
        h("h3.rm-h", h("span.rm-mark", { "aria-hidden": "true" }, "◆"), " ", r.v.titel),
        h("p.small.muted", PMO.formatTermin(r.v.datum) + " · " + wann(r) + (r.naechster ? " (nächste VoSi)" : "")),
        r.themen.length ? h("ul.rm-themen", r.themen.map(function (t) {
          return h("li", h("a", { href: t.href }, h("span.rm-ini", t.ini.titel), " ", h("strong", t.titel)), " ", h("span.pill." + (t.art === "Entscheidung" ? "warn" : "blue"), t.art),
            t.nachVosi ? h("span.small.err-c", " Meilenstein nach VoSi-Termin") : null);
        })) : h("p.small.muted", "Noch keine Themen zugeordnet."));
    }));

    var ohne = PMO.mgmtOhneVosi(db).length;
    var head = h("div.page-head.rm-head", h("h2#rm-h", "VoSi-Roadmap"),
      h("div.head-r", PMO.istPmo(db) ? h("a.btn.sm.ghost", { href: "#/vosi" }, "VoSi-Termine pflegen") : null));
    return h("section.card.roadmap", { "aria-labelledby": "rm-h" }, head,
      rm.termine.length ? [h("div.rm-chart", el), cards] : PMO.empty("Keine VoSi-Termine im Zeitraum.", PMO.istPmo(db) ? "Legen Sie Termine unter „VoSi-Termine pflegen“ an." : "Das PMO pflegt die Termine."),
      ohne ? h("p.small.rm-ohne", h("a", { href: "#/projektplan?mgmt=1" }, ohne + " Management-Meilenstein" + (ohne === 1 ? "" : "e") + " ohne VoSi-Zuordnung")) : null);
  };

  /* ---------- V6 Pflegeseite ---------- */
  function form(v, ctx) {
    var isNew = !v.id, db = ctx.db;
    var f = h("form.card.form.vosiform", { novalidate: true, "aria-label": isNew ? "VoSi-Termin anlegen" : "VoSi-Termin ändern" });
    f.appendChild(h("div.grid",
      F("v-datum", "Datum", I("datum", v.datum || "", { type: "date" }), { required: true }),
      F("v-titel", "Titel", I("titel", v.titel || "", { maxlength: 100 }), { required: true, hint: "z. B. VoSi Februar 2027" }),
      F("v-gremium", "Gremium", I("gremium", v.gremium === undefined ? "Vorstandssitzung" : v.gremium, { maxlength: 100 })),
      F("v-notiz", "Notiz", I("notiz", v.notiz || "", { maxlength: 300 }))));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; edit = null; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var c = collect(f), rec = Object.assign({}, v, { datum: c.datum, titel: c.titel.trim(), gremium: c.gremium, notiz: c.notiz });
      var errs = PMO.validateVosi(rec, db);
      PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("vositermine", rec, ctx.user()).then(function () { ctx.dirty = false; edit = null; PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  PMO.viewVosi = function (root, ctx) {
    var db = ctx.db, list = (db.vositermine || []).slice().sort(function (a, b) { return a.datum < b.datum ? -1 : 1; });
    root.appendChild(PMO.crumbs([["Übersicht", "#/uebersicht"], ["VoSi-Termine"]]));
    root.appendChild(h("div.page-head", h("h1", { tabindex: "-1" }, "VoSi-Termine pflegen"),
      h("div.head-r", PMO.csvButton("Roadmap als CSV exportieren", "vosi-roadmap", function () { return PMO.vosiCsv(db); }),
        h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { edit = "neu"; ctx.rerender(); }); } }, "VoSi-Termin anlegen"))));
    root.appendChild(h("p.muted.small", "VoSi steht hier für Vorstandssitzung. Themen (Meilensteine und Entscheidungen) ordnen Sie in der Initiative über „Vorlage in VoSi“ zu. Gelöscht werden kann ein Termin nur ohne Zuordnungen."));
    if (edit === "neu") root.appendChild(form({}, ctx));
    else if (edit) { var cur = list.filter(function (x) { return x.id === edit; })[0]; if (cur) root.appendChild(form(cur, ctx)); }
    if (!list.length) { root.appendChild(PMO.empty("Noch keine VoSi-Termine.", "Legen Sie den ersten an.")); return; }
    root.appendChild(h("div.card.tablecard", h("table.tbl",
      h("thead", h("tr", ["Datum", "Titel", "Gremium", "Themen", ""].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", list.map(function (v) {
        var z = PMO.vosiZuordnungen(db, v.id), n = z.ms + z.ent;
        return h("tr", h("td.nowrap", PMO.formatTermin(v.datum)), h("td", h("strong", v.titel)), h("td", v.gremium || "–"),
          h("td", n ? n + " (" + z.ms + " Meilensteine, " + z.ent + " Entscheidungen)" : "keine"),
          h("td.nowrap",
            h("button.btn.sm.ghost", { type: "button", "aria-label": "VoSi-Termin " + v.titel + " bearbeiten", onclick: function () { guard(ctx, function () { edit = v.id; ctx.rerender(); }); } }, "Bearbeiten"), " ",
            h("button.btn.sm.danger", { type: "button", "aria-label": "VoSi-Termin " + v.titel + " löschen", onclick: function () {
              if (!window.confirm("VoSi-Termin „" + v.titel + "“ wirklich löschen?")) return;
              ctx.store.remove("vositermine", v.id, ctx.user()).then(function () { PMO.toast("VoSi-Termin gelöscht", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
            } }, "Löschen")));
      })))));
    if (edit) setTimeout(function () { var x = root.querySelector(".vosiform input"); if (x) x.focus(); }, 30);
  };

  /* Roadmap als Liste für den CSV-Export: Datum, Titel, Initiative, Thema, Art */
  PMO.vosiCsv = function (db) {
    var rows = [];
    PMO.vosiRoadmap(db).termine.forEach(function (r) {
      if (!r.themen.length) rows.push([PMO.formatTermin(r.v.datum), r.v.titel, "", "", ""]);
      r.themen.forEach(function (t) { rows.push([PMO.formatTermin(r.v.datum), r.v.titel, t.ini.titel, t.titel, t.art]); });
    });
    return [["Datum", "VoSi-Termin", "Initiative", "Thema", "Art"], rows];
  };
})();
