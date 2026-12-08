/* V1 Übersicht (Management) und V2a Initiativenliste – lesende Sichten */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;
  var filterHF = (window.PMO.sicht && window.PMO.sicht.get("hf", "")) || "";

  function msRow(db, m, cfg) {
    var ini = db.initiativen.filter(function (i) { return i.id === m.initiativeId; })[0];
    return h("li.ms-row",
      h("a.ms-link", { href: "#/initiative/" + m.initiativeId + "/plan?ms=" + m.id },
        PMO.msMark(m),
        h("span.ms-date", PMO.formatTermin(m.termin)),
        h("span.ms-body", h("strong", m.titel), h("span.muted.small", ini ? ini.titel : "")),
        h("span.ms-state." + (m.status === "erreicht" ? "done" : PMO.isOverdue(m) ? "over" : "open"), PMO.msStateText(m))));
  }

  function ampeln(db, i, cfg) {
    var a = PMO.ampeln(db, i, cfg);
    var rs = PMO.riskSummary(db, i.id, cfg), bc = PMO.budgetCalc(db, i, cfg);
    return h("span.ampeln", PMO.ampel(cfg, "Zeit", a.zeit), PMO.ampel(cfg, "Fortschritt", a.fortschritt), PMO.ampel(cfg, "Risiko", a.risiko), PMO.ampel(cfg, "Budget", a.budget, !PMO.budgetSicht(db)),
      h("span.small.muted", (rs.aktiv ? "Höchster Score " + rs.max + ", " + rs.hoch + " hoch" : "Keine Risiken erfasst") + (!PMO.budgetSicht(db) ? "" : bc ? " · Budget " + bc.verbrauch + " % verbraucht" : " · kein Budget")));
  }

  function steuerung(db, i, cfg) {
    var b = PMO.statusberichteOf(db, i.id)[0], pf = PMO.pflege(db, i, cfg), oe = PMO.entscheidungenOf(db, i.id).filter(PMO.entscheidungOffen).length;
    return h("span.small.muted.steuer", (b ? "Statusbericht: " + PMO.formatTermin(b.datum) : "Statusbericht: keiner") +
      (oe ? " · " + oe + " offene Entscheidung" + (oe === 1 ? "" : "en") : "") + (pf.length ? " · " + pf.length + " Pflegehinweis" + (pf.length === 1 ? "" : "e") : ""));
  }

  PMO.viewUebersicht = function (root, ctx) {
    var db = ctx.db, cfg = db.stammwerte;
    var aktiv = db.initiativen.filter(function (i) { return i.aktiv; });
    var count = function (s) { return aktiv.filter(function (i) { return i.status === s; }).length; };
    var up = PMO.upcomingManagement(db, 3);
    var overdue = up.filter(PMO.isOverdue).length;

    var aktivIds = {}; aktiv.forEach(function (i) { aktivIds[i.id] = true; });
    var decs = PMO.entscheidungenOf(db).filter(function (e) { return aktivIds[e.initiativeId] && PMO.entscheidungOffen(e); });
    var openDec = decs.length, decOver = decs.filter(PMO.entscheidungUeberfaellig).length;
    var pflegeN = aktiv.reduce(function (n, i) { return n + PMO.pflege(db, i, cfg).length; }, 0);
    if (cfg.handlungsfelder.indexOf(filterHF) < 0) filterHF = "";
    PMO.sicht.set("hf", filterHF);
    var list = aktiv.filter(function (i) { return !filterHF || i.handlungsfeld === filterHF; });
    var chips = h("div.chips", { role: "group", "aria-label": "Nach Handlungsfeld filtern" },
      [""].concat(cfg.handlungsfelder).map(function (hf) {
        return h("button.chip", { type: "button", "aria-pressed": String(filterHF === hf), onclick: function () { filterHF = hf; ctx.rerender(); } }, hf || "Alle");
      }));

    var rows = list.length ? list.map(function (i) {
      var next = PMO.nextMilestone(db, i.id);
      return h("li.portfolio-row",
        h("a.row-link", { href: "#/initiative/" + i.id, "aria-label": i.titel + ", Status " + PMO.statusName(cfg, i.status) + ", Phase " + i.phase + " von " + cfg.phasen.length },
          h("span.row-hf", i.handlungsfeld),
          h("span.row-main", h("strong.row-t", i.titel),
            h("span.muted.small", "Phase " + i.phase + ": " + PMO.phaseName(cfg, i.phase) + (i.fertigstellung ? " · Fertigstellung " + PMO.formatTermin(i.fertigstellung) : "")),
            PMO.progressBar(PMO.iniProgress(db, i.id), "Fortschritt " + i.titel, PMO.iniSoll(db, i.id)),
            ampeln(db, i, cfg), steuerung(db, i, cfg)),
          h("span.row-status", PMO.statusPill(cfg, i.status)),
          PMO.ring(+i.phase, cfg.phasen.length),
          h("span.row-next.small", next ? [h("span.muted", "Nächster Meilenstein"), h("br"), PMO.formatTermin(next.termin) + " · " + next.titel] : h("span.muted", "Kein offener Meilenstein")),
          h("span.row-who.small", h("span.muted", "Spoke / PM"), h("br"), (i.spoke || "–") + " / " + (i.projektmanager || "–"))));
    }) : [h("li", PMO.empty("Keine Initiativen in diesem Handlungsfeld.", "Wählen Sie „Alle“ oder legen Sie eine Initiative an."))];

    var tiles = h("div.tiles",
      tile("Initiativen", aktiv.length, ""),
      tile("Im Plan", count("im-plan"), "ok"), tile("Beobachten", count("beobachten"), "warn"), tile("Kritisch", count("kritisch"), "err"),
      tile("Management-Meilensteine überfällig", overdue, overdue ? "err" : ""),
      PMO.budgetSicht(db) ? tile("Budget verbraucht", budgetTotal() === null ? "–" : budgetTotal() + " %", "") : null,
      tile("Offene Entscheidungen", openDec, decOver ? "warn" : ""),
      tile("Pflegehinweise", pflegeN, pflegeN ? "warn" : ""));
    function budgetTotal() {
      var f = 0, ist = 0;
      aktiv.forEach(function (i) { var c = PMO.budgetCalc(db, i, cfg); if (c) { f += c.frei; ist += c.istSum; } });
      return f ? Math.round(100 * ist / f) : null;
    }
    function tile(label, n, cls) { return h("div.tile" + (cls ? "." + cls : ""), h("span.tile-n", n), h("span.tile-l", label)); }

    var aside = h("aside.card.aside", { "aria-labelledby": "nm-h" },
      h("h2#nm-h", "Nächste Management-Meilensteine"),
      h("p.muted.small", "Für die Managementübersicht markiert, offen, in den nächsten 3 Monaten oder überfällig."),
      up.length ? h("ul.ms-list", up.map(function (m) { return msRow(db, m, cfg); })) : PMO.empty("Keine Management-Meilensteine in den nächsten 3 Monaten."));

    function csv() {
      var bud = PMO.budgetSicht(db);
      var head = ["Initiative", "Handlungsfeld", "Status", "Phase", "Fortschritt %", "Soll %", "Ampel Zeit", "Ampel Fortschritt", "Ampel Risiko"].concat(bud ? ["Ampel Budget"] : [], ["Höchster Risikoscore"], bud ? ["Budget verbraucht %"] : [],
        ["Nächster Meilenstein", "Termin", "Letzter Statusbericht", "Offene Entscheidungen", "Pflegehinweise", "Spoke", "Projektmanager"]);
      return [head,
        list.map(function (i) {
          var a = PMO.ampeln(db, i, cfg), rs = PMO.riskSummary(db, i.id, cfg), bc = PMO.budgetCalc(db, i, cfg), nx = PMO.nextMilestone(db, i.id), sb = PMO.statusberichteOf(db, i.id)[0];
          return [i.titel, i.handlungsfeld, PMO.statusName(cfg, i.status), i.phase, PMO.iniProgress(db, i.id), PMO.iniSoll(db, i.id), PMO.statusName(cfg, a.zeit), PMO.statusName(cfg, a.fortschritt),
            PMO.statusName(cfg, a.risiko)].concat(bud ? [a.budget ? PMO.statusName(cfg, a.budget) : ""] : [], [rs.aktiv ? rs.max : ""], bud ? [bc ? bc.verbrauch : ""] : [],
            [nx ? nx.titel : "", nx ? PMO.formatTermin(nx.termin) : "", sb ? sb.datum : "", PMO.entscheidungenOf(db, i.id).filter(PMO.entscheidungOffen).length, PMO.pflege(db, i, cfg).length, i.spoke || "", i.projektmanager || ""]);
        })];
    }
    root.appendChild(h("section", h("div.page-head", h("h1", "Übersicht"), h("div.head-r", PMO.csvButton("Als CSV exportieren", "portfolio", csv), PMO.printButton())), tiles,
      h("div.two-col",
        h("div", h("div.bar", h("h2.sr-only", "Portfolio"), chips), h("ul.portfolio", rows)),
        aside)));
  };

  var q = "";
  PMO.viewInitiativen = function (root, ctx) {
    var db = ctx.db, cfg = db.stammwerte;
    var search = h("input", { type: "search", id: "ini-q", value: q, placeholder: "Titel, Handlungsfeld oder Person", "aria-label": "Initiativen durchsuchen" });
    var tbody = h("tbody");
    function fill() {
      tbody.textContent = "";
      var term = q.trim().toLowerCase();
      var list = db.initiativen.filter(function (i) {
        return !term || [i.titel, i.handlungsfeld, i.spoke, i.projektmanager].join(" ").toLowerCase().indexOf(term) >= 0;
      });
      if (!list.length) { tbody.appendChild(h("tr", h("td", { colspan: 6 }, PMO.empty("Keine Initiative gefunden.")))); return; }
      list.forEach(function (i) {
        var n = PMO.milestonesOf(db, i.id).length;
        tbody.appendChild(h("tr" + (i.aktiv ? "" : ".inactive"),
          h("td", h("a", { href: "#/initiative/" + i.id }, i.titel), i.aktiv ? null : h("span.pill", "archiviert")),
          h("td", i.handlungsfeld), h("td", PMO.statusPill(cfg, i.status)),
          h("td", i.phase + "/" + cfg.phasen.length), h("td", n), h("td", (i.spoke || "–") + " / " + (i.projektmanager || "–"))));
      });
    }
    search.addEventListener("input", function () { q = search.value; fill(); });
    fill();
    root.appendChild(h("section", h("div.page-head", h("h1", "Initiativen"),
      h("a.btn", { href: "#/initiative/neu" }, "Initiative anlegen")),
      h("div.bar", h("label.sr-only", { for: "ini-q" }, "Suche"), search),
      h("div.card.tablecard", h("table.tbl", h("thead", h("tr", ["Initiative", "Handlungsfeld", "Status", "Phase", "Meilensteine", "Spoke / Projektmanager"].map(function (t) { return h("th", { scope: "col" }, t); }))), tbody))));
  };
})();
