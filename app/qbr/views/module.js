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
  PMO.viewAusgang = function (root, ctx) {
    var db = ctx.db, kann = PMO.darf(db, "ausgang", "steuern"), liste = db.ausgang || [];
    root.appendChild(h("div.page-head", h("h1", "Freigabe-Ausgang"),
      kann && liste.some(function (x) { return x.status === "Entwurf"; }) ? h("button.btn", { type: "button", onclick: function () { alle("freigegeben"); } }, "Alle Entwürfe freigeben") : null));
    root.appendChild(h("p.muted.small", "Nichts verlässt diese Datei. Mails, Termine und Jira-Änderungen liegen hier als Entwurf; die Freigabe ist simuliert und wird protokolliert."));
    function setze(x, status) {
      return ctx.store.upsert("ausgang", Object.assign({}, x, { status: status, freigegebenAm: status === "freigegeben" ? PMO.heute() : "", freigegebenVon: status === "freigegeben" ? ctx.user() : "" }), ctx.user());
    }
    function alle(status) {
      liste.filter(function (x) { return x.status === "Entwurf"; }).reduce(function (p, x) { return p.then(function () { return setze(x, status); }); }, Promise.resolve())
        .then(function () { PMO.toast("Freigegeben (simuliert, nicht versendet)", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    }
    if (!liste.length) { root.appendChild(h("div.card", PMO.empty("Der Ausgang ist leer."))); return; }
    root.appendChild(h("div.cards", liste.map(function (x) {
      return h("section.card", { id: x.id }, h("h3", x.betreff), h("p.small.muted", x.art + " an " + x.empfaenger + " · " + x.erzeugtDurch + " · Bezug " + x.bezug),
        h("pre.vorschau", x.inhalt), h("p.small", h("strong", x.status === "freigegeben" ? "freigegeben (simuliert, nicht versendet)" : x.status), x.freigegebenVon ? " von " + x.freigegebenVon + " am " + PMO.formatTermin(x.freigegebenAm) : ""),
        kann && x.status === "Entwurf" ? h("div.actions", h("button.btn.sm", { type: "button", onclick: function () { setze(x, "freigegeben").then(function () { PMO.toast("Freigegeben (simuliert)", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); }); } }, "Freigeben"),
          h("button.btn.sm.ghost", { type: "button", onclick: function () { setze(x, "verworfen").then(function () { ctx.rerender(); }).catch(function (e) { fail(e, ctx); }); } }, "Verwerfen")) : null);
    })));
  };
})();
