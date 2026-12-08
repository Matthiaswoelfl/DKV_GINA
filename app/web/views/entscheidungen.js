/* V4 Entscheidungen und Eskalationen über alle Initiativen: offene zuerst nach Fälligkeit. Gepflegt wird in der Initiative. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;
  var showDone = false;
  PMO.viewEntscheidungen = function (root, ctx) {
    var db = ctx.db, name = {}, aktiv = {};
    db.initiativen.forEach(function (i) { name[i.id] = i.titel; aktiv[i.id] = i.aktiv; });
    var all = PMO.entscheidungenOf(db).filter(function (e) { return aktiv[e.initiativeId]; });
    var open = all.filter(PMO.entscheidungOffen), done = all.filter(function (e) { return !PMO.entscheidungOffen(e); });
    var list = showDone ? open.concat(done) : open;
    var over = open.filter(PMO.entscheidungUeberfaellig).length;
    root.appendChild(h("div.page-head", h("h1", { tabindex: "-1" }, "Entscheidungen und Eskalationen"),
      h("div.head-r", PMO.csvButton("Als CSV exportieren", "entscheidungen", function () {
        return [["Entscheidung", "Initiative", "Benötigt von", "Bis", "Status", "Ergebnis"], list.map(function (e) { return [e.titel, name[e.initiativeId], e.benoetigtVon || "", e.bis || "", e.status === "offen" ? "offen" : "entschieden", e.ergebnis || ""]; })];
      }), h("label.check", h("input", { type: "checkbox", checked: showDone, onchange: function (e) { showDone = e.target.checked; ctx.rerender(); } }), " Entschiedene zeigen (" + done.length + ")"))));
    root.appendChild(h("p.muted.small", open.length + " offen" + (over ? ", davon " + over + " überfällig" : "") + ". Angelegt und geändert wird in der jeweiligen Initiative, Reiter „Verlauf“."));
    if (!list.length) { root.appendChild(PMO.empty("Keine offenen Entscheidungen.", "")); return; }
    root.appendChild(h("div.card.tablecard", h("table.tbl",
      h("thead", h("tr", ["Entscheidung", "Initiative", "Benötigt von", "Bis", "Status"].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", list.map(function (e) {
        return h("tr", h("td", h("a", { href: "#/initiative/" + e.initiativeId + "/verlauf?e=" + e.id }, h("strong", e.titel))),
          h("td", name[e.initiativeId]), h("td", e.benoetigtVon || "–"),
          h("td.nowrap", e.bis ? PMO.formatTermin(e.bis) : "–", PMO.entscheidungUeberfaellig(e) ? h("span.over-t", " überfällig") : null),
          h("td", PMO.entscheidungOffen(e) ? h("span.pill.warn", h("span", { "aria-hidden": "true" }, "▲"), "Offen") : h("span.pill.ok", h("span", { "aria-hidden": "true" }, "●"), "Entschieden")));
      })))));
  };
})();
