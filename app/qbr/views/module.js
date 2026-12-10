/* Seiten der Module A und C (noch nicht gebaut: Hinweis), Portfolio-KPIs (Lesesicht) und Freigabe-Ausgang (Grundfunktion). */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, fail = PMO.fail;

  var TABS = {
    a: { name: "A Bewertung", step: "B5", tabs: { sitzung: "Sitzung", pitches: "Pitches", rangfolge: "Rangfolge", bogen: "Bewertungsbogen" } },
    c: { name: "C BWR", step: "B6", tabs: { uebersicht: "Übersicht", einreichen: "Thema einreichen", decisionlog: "Decision Log", doku: "Dokumentation" } }
  };
  PMO.MODUL_TABS = TABS;

  PMO.viewPlatzhalter = function (root, ctx, modul, tab) {
    var m = TABS[modul], t = m.tabs[tab] || m.tabs[Object.keys(m.tabs)[0]];
    root.appendChild(h("div.page-head", h("h1", m.name + ": " + t)));
    root.appendChild(h("div.card", PMO.empty("Dieser Bereich folgt im nächsten Bauschritt (" + m.step + ").", "Der Prototyp wird Schritt für Schritt geliefert. Zuerst stehen Gerüst, Rechte und das Tracking (Modul B).")));
  };

  PMO.viewKeinZugriff = function (root, ctx) {
    var mods = PMO.module(ctx.db), start = mods.length ? "#/" + mods[0] + "/" + (mods[0] === "b" ? "uebersicht" : "") : "#/termine";
    root.appendChild(h("div.card", PMO.empty("Kein Zugriff", "Für diese Seite fehlt Ihnen in der gewählten Ansicht das Recht.", h("a.btn", { href: start }, "Zur Startseite"))));
  };

  /* ---------- Portfolio-KPIs und Budget APKV (Lesesicht, B4 folgt mit Pflege) ---------- */
  PMO.viewPortfolioKpis = function (root, ctx) {
    var db = ctx.db, ba = PMO.budgetApkv(db);
    root.appendChild(h("div.page-head", h("h1", "Portfolio-KPIs")));
    if (ba) root.appendChild(h("section.card", h("h2.sec-h", "Budget APKV " + ba.rec.jahr),
      h("p", "Freigegeben " + PMO.eur(ba.freigegeben) + ", Ist " + PMO.eur(ba.ist) + (ba.lastIst ? " (bis " + PMO.monthLabel(ba.lastIst) + ")" : "") + ", Verbrauch ", h("strong", ba.verbrauch + " %"), "."),
      PMO.progressBar(Math.min(100, ba.verbrauch || 0), "Verbrauch", null)));
    var kp = (db.kpis || []).filter(function (k) { return k.ebene === "Portfolio"; });
    root.appendChild(h("div.cards", kp.map(function (k) {
      var w = (db.kpiwerte || []).filter(function (x) { return x.kpiId === k.id && !x.initiativeId; }).sort(function (a, b) { return a.monat < b.monat ? -1 : 1; });
      var ist = w.length ? +w[w.length - 1].wert : null;
      return h("section.card", { id: k.id }, h("h3", k.titel), h("p.big", ist === null ? "–" : PMO.zahl(ist, k.einheit)), h("p.small.muted", k.art + " · Ziel " + (k.zielwert !== "" ? PMO.zahl(+k.zielwert, k.einheit) : "–") + " bis " + (k.zieltermin ? PMO.monthLabel(k.zieltermin) : "–")));
    })));
    root.appendChild(h("p.small.muted", "Pflege, Messwerte und CSV-Import folgen in Bauschritt B4."));
  };

  /* ---------- Freigabe-Ausgang (E-6) ---------- */
  /* Jira-Anbindung (simuliert): Änderung an einem (J)-Feld erzeugt einen Ausgangseintrag „Jira schreiben“ */
  PMO.JIRA = "ⓙ";
  PMO.jiraSchreiben = function (ctx, bezug, feld, alt, neu) {
    if (String(alt) === String(neu)) return Promise.resolve(null);
    return ctx.store.upsert("ausgang", { art: "Jira schreiben", betreff: "Jira: " + feld + " von " + bezug, empfaenger: "Jira (simuliert)", inhalt: feld + ": " + alt + " → " + neu, bezug: bezug, erzeugtDurch: "Regel", status: "Entwurf", freigegebenAm: "", freigegebenVon: "" }, ctx.user());
  };

  var filter = "Entwurf", artFilter = "";
  PMO.resetAusgangView = function () { filter = "Entwurf"; artFilter = ""; };
  function vorschau(x) {
    var m = /^(.+?): (.*) → (.*)$/.exec(x.inhalt || "");
    if (x.art === "Jira schreiben" && m) return h("table.tbl", h("thead", h("tr", ["Feld", "alt", "neu"].map(function (t) { return h("th", { scope: "col" }, t); }))), h("tbody", h("tr", h("td", m[1]), h("td", m[2]), h("td", h("strong", m[3])))));
    if (x.art === "Jira schreiben") return h("table.tbl", h("thead", h("tr", h("th", { scope: "col" }, "Änderung in Jira"))), h("tbody", h("tr", h("td", x.inhalt))));
    if (x.art === "Outlook-Termin") return h("div.vorschau", h("p.small", h("strong", "Einladung: "), x.betreff), h("p.small", "Teilnehmer: " + x.empfaenger), h("p", x.inhalt));
    if (x.art === "Confluence-Seite") return h("div.vorschau", h("h4", x.betreff), h("pre", x.inhalt));
    var lk = /#\/a\/stimme\/[\w-]+/.exec(x.inhalt || "");
    return h("div.vorschau", h("p.small", h("strong", "An: "), x.empfaenger), h("p.small", h("strong", "Betreff: "), x.betreff), h("pre", x.inhalt), lk ? h("p.small", h("a", { href: lk[0], target: "_blank", rel: "noopener" }, "Link öffnen (neuer Tab)")) : null);
  }
  PMO.viewAusgang = function (root, ctx) {
    var db = ctx.db, kann = PMO.darf(db, "ausgang", "steuern"), alle = db.ausgang || [];
    var liste = alle.filter(function (x) { return (!filter || x.status === filter) && (!artFilter || x.art === artFilter); });
    var offen = alle.filter(function (x) { return x.status === "Entwurf"; });
    function setze(x, status) {
      return ctx.store.upsert("ausgang", Object.assign({}, x, { status: status, freigegebenAm: status === "freigegeben" ? PMO.heute() : "", freigegebenVon: status === "freigegeben" ? ctx.user() : "" }), ctx.user());
    }
    function sammel(l, status) {
      l.reduce(function (p, x) { return p.then(function () { return setze(x, status); }); }, Promise.resolve())
        .then(function () { PMO.toast(status === "freigegeben" ? "Freigegeben (simuliert, nicht versendet)" : "Verworfen", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    }
    root.appendChild(h("div.page-head", h("h1", "Freigabe-Ausgang"), h("div.head-r",
      h("button.btn.ghost", { type: "button", onclick: function () { PMO.toast("Anbindung folgt: Aus Jira aktualisieren ist im Prototyp nicht verbunden.", "ok"); } }, "Aus Jira aktualisieren"),
      kann && liste.some(function (x) { return x.status === "Entwurf"; }) ? h("button.btn", { type: "button", onclick: function () { sammel(liste.filter(function (x) { return x.status === "Entwurf"; }), "freigegeben"); } }, "Angezeigte Entwürfe freigeben") : null)));
    root.appendChild(h("p.muted.small", "Nichts verlässt diese Datei. Mails, Termine, Jira-Änderungen und Confluence-Seiten liegen hier als Entwurf; die Freigabe ist simuliert und wird protokolliert."));
    var st = PMO.select("st", [{ value: "Entwurf", label: "Entwürfe (" + offen.length + ")" }, { value: "freigegeben", label: "Freigegeben" }, { value: "verworfen", label: "Verworfen" }, { value: "", label: "Alle" }], filter);
    var ar = PMO.select("ar", [{ value: "", label: "Alle Arten" }].concat(["Outlook-Mail", "Outlook-Termin", "Jira schreiben", "Confluence-Seite"].map(function (a) { return { value: a, label: a }; })), artFilter);
    st.addEventListener("change", function () { filter = st.value; ctx.rerender(); });
    ar.addEventListener("change", function () { artFilter = ar.value; ctx.rerender(); });
    root.appendChild(h("p", h("label.small", "Status ", st), " ", h("label.small", "Art ", ar)));
    if (!liste.length) { root.appendChild(h("div.card", PMO.empty("Nichts in dieser Auswahl."))); return; }
    root.appendChild(h("div.cards", liste.map(function (x) {
      var ki = /KI/.test(x.erzeugtDurch || "");
      return h("section.card", { id: x.id }, h("h3", x.betreff), h("p.small.muted", x.art + " · Bezug " + x.bezug + " · ", ki ? h("span.tag", "KI-Entwurf (simuliert)") : x.erzeugtDurch),
        vorschau(x), h("p.small", h("strong", x.status === "freigegeben" ? "freigegeben (simuliert, nicht versendet)" : x.status), x.freigegebenVon ? " von " + x.freigegebenVon + " am " + PMO.formatTermin(x.freigegebenAm) : ""),
        kann && x.status === "Entwurf" ? h("div.actions", h("button.btn.sm", { type: "button", onclick: function () { sammel([x], "freigegeben"); } }, "Freigeben"),
          h("button.btn.sm.ghost", { type: "button", onclick: function () { sammel([x], "verworfen"); } }, "Verwerfen")) : null);
    })));
  };
})();
