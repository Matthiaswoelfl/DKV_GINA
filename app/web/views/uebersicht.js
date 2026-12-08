/* V1 Übersicht (für das Management: drei Kennzahlen, schlanke Liste, VoSi-Roadmap) und V2a Initiativenliste. Nur lesend.
   Alle Details (Ampeln, Fortschritt, Phase, Budget, Risiken, Berichte, Pflegehinweise) stehen auf der Seite der Initiative. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;

  var ORDER = { kritisch: 0, beobachten: 1, "im-plan": 2 };
  function verantwortlich(i) {
    return [h("span", i.projektmanager || "–"), i.spoke ? h("span.small.muted.block", "Spoke: " + i.spoke) : null];
  }

  var TREND = { besser: ["up", "↑ besser"], schlechter: ["down", "↓ schlechter"], gleich: ["eq", "→ unverändert"] };
  function trendChip(cfg, i) {
    var t = PMO.statusTrend(cfg, i);
    if (!t) return null;
    return [h("span.trend." + TREND[t.art][0], { title: "Vorher: " + t.vorher }, TREND[t.art][1]),
      t.seit ? h("span.small.muted", " seit " + PMO.formatTermin(t.seit).slice(0, 6)) : null];
  }

  PMO.viewUebersicht = function (root, ctx) {
    var db = ctx.db, cfg = db.stammwerte;
    var k = PMO.portfolioKennzahlen(db);
    var list = db.initiativen.filter(function (i) { return i.aktiv; }).sort(function (a, b) {
      return (ORDER[a.status] - ORDER[b.status]) || (a.titel < b.titel ? -1 : a.titel > b.titel ? 1 : 0);
    });
    function tile(label, n, cls, icon, href, aria) {
      return h("a.tile" + (cls ? "." + cls : ""), { href: href, "aria-label": aria }, h("span.tile-n", n), h("span.tile-l", icon ? [h("span", { "aria-hidden": "true" }, icon + " "), label] : label));
    }
    var tiles = h("div.tiles.tiles3",
      tile("Initiativen laufend", k.laufend, "", "", "#/initiativen", k.laufend + " Initiativen laufend, Liste öffnen"),
      tile("Im Plan", k.imPlan, "ok", "●", "#/initiativen?status=im-plan", k.imPlan + " Initiativen im Plan, Liste öffnen"),
      tile("Kritisch", k.kritisch, "err", "■", "#/initiativen?status=kritisch", k.kritisch + " Initiativen kritisch, Liste öffnen"));

    var table = list.length ? h("div.card.tablecard", h("table.tbl.ini-table",
      h("thead", h("tr", ["Bezeichnung", "Status", "Verantwortlichkeit"].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", list.map(function (i) {
        return h("tr.portfolio-row.clickrow", { onclick: function (ev) { if (ev.target.tagName !== "A") location.hash = "#/initiative/" + i.id; } },
          h("td", h("a.row-link", { href: "#/initiative/" + i.id }, h("strong", i.titel))),
          h("td", PMO.statusPill(cfg, i.status), trendChip(cfg, i), i.status !== "im-plan" && i.statusBegruendung ? h("span.status-why.small.muted.block", { title: i.statusBegruendung }, i.statusBegruendung) : null),
          h("td", verantwortlich(i)));
      })))) : PMO.empty("Keine laufenden Initiativen.", "Legen Sie unter „Initiativen“ eine an.", h("a.btn", { href: "#/initiative/neu" }, "Initiative anlegen"));

    function csv() {
      return [["Bezeichnung", "Status", "Verantwortlichkeit", "Spoke"], list.map(function (i) { return [i.titel, PMO.statusName(cfg, i.status), i.projektmanager || "", i.spoke || ""]; })];
    }
    var platzhalter = list.some(function (i) { return /^\[Dummy\]/.test(i.beschreibung || ""); });

    root.appendChild(h("section.uebersicht",
      h("div.page-head", h("h1", "Übersicht"),
        h("div.head-r", PMO.csvButton("Als CSV exportieren", "portfolio", csv), PMO.csvButton("Roadmap als CSV", "vosi-roadmap", function () { return PMO.vosiCsv(db); }), PMO.printButton())),
      tiles,
      h("h2.sec-h", "Initiativen"),
      table,
      PMO.vosiRoadmapView(db, ctx),
      platzhalter ? h("p.small.muted.hint-placeholder", "Inhalte der Initiativen sind Platzhalter.") : null));
  };

  /* ---------- V2a Initiativenliste ---------- */
  var q = "";
  PMO.viewInitiativen = function (root, ctx) {
    var db = ctx.db, cfg = db.stammwerte, query = (ctx.route && ctx.route.query) || {};
    var status = query.status !== undefined ? query.status : PMO.sicht.get("ini-status", "");
    if (!cfg.status.some(function (s) { return s.id === status; })) status = "";
    PMO.sicht.set("ini-status", status);
    var search = h("input", { type: "search", id: "ini-q", value: q, placeholder: "Titel oder Person", "aria-label": "Initiativen durchsuchen" });
    var tbody = h("tbody");
    function fill() {
      tbody.textContent = "";
      var term = q.trim().toLowerCase();
      var list = db.initiativen.filter(function (i) {
        return (!status || i.status === status) && (!term || [i.titel, i.spoke, i.projektmanager].join(" ").toLowerCase().indexOf(term) >= 0);
      });
      if (!list.length) { tbody.appendChild(h("tr", h("td", { colspan: 5 }, PMO.empty("Keine Initiative gefunden.")))); return; }
      list.forEach(function (i) {
        var n = PMO.milestonesOf(db, i.id).length;
        tbody.appendChild(h("tr" + (i.aktiv ? "" : ".inactive"),
          h("td", h("a", { href: "#/initiative/" + i.id }, i.titel), i.aktiv ? null : h("span.pill", "archiviert")),
          h("td", PMO.statusPill(cfg, i.status)),
          h("td", i.phase + "/" + cfg.phasen.length), h("td", n), h("td", (i.projektmanager || "–") + " / " + (i.spoke || "–"))));
      });
    }
    search.addEventListener("input", function () { q = search.value; fill(); });
    fill();
    function chip(label, val) {
      return h("button.chip", { type: "button", "aria-pressed": status === val ? "true" : "false", onclick: function () { PMO.sicht.set("ini-status", val); location.hash = "#/initiativen" + (val ? "?status=" + val : "?status="); } }, label);
    }
    root.appendChild(h("section", h("div.page-head", h("h1", "Initiativen"),
      h("a.btn", { href: "#/initiative/neu" }, "Initiative anlegen")),
      h("div.bar", h("label.sr-only", { for: "ini-q" }, "Suche"), search,
        h("div.chips", { role: "group", "aria-label": "Nach Status filtern" }, chip("Alle", ""), cfg.status.map(function (s) { return chip(s.name, s.id); }))),
      h("div.card.tablecard", h("table.tbl", h("thead", h("tr", ["Initiative", "Status", "Phase", "Meilensteine", "Projektmanager / Spoke"].map(function (t) { return h("th", { scope: "col" }, t); }))), tbody))));
  };
})();
