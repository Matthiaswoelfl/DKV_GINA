/* Modul A: Bewertung durch den Vorstand (Sitzung, Pitches, Rangfolge, Bewertungsbogen) – ein Fenster, Demo-Hilfe zum Simulieren der Stimmen */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, F = PMO.field, collect = PMO.collect, fail = PMO.fail;
  var sel = null, neu = false, moveFor = null;
  var KAT = { A: "Setzen", B: "Hoher Nutzen", C: "Mittlerer Nutzen", D: "Geringer Nutzen" };
  var PITCH = [["ausgangslage", "Ausgangslage"], ["outcome", "Outcome"], ["belege", "Belege"], ["abhaengigkeitenText", "Abhängigkeiten"], ["beitragTeams", "Beitrag der Teams"], ["fragenVorstand", "Fragen an den Vorstand"]];

  function sitzung(db) { var l = db.sitzungen || []; return (sel && l.filter(function (x) { return x.id === sel; })[0]) || l[l.length - 1] || null; }
  function aktive(s) { return s.teilnehmer.filter(function (t) { return !t.pause; }); }
  function vh(db, id) { return (db.initiativen || []).filter(function (i) { return i.id === id; })[0]; }
  function runKey(s) { return s.schritt === "score" ? "score-" + (s.runde || 1) : "kategorie"; }
  function stimmenZu(db, s, vid, run) { return (db.stimmen || []).filter(function (x) { return x.sitzungId === s.id && x.vorhabenId === vid && (!run || x.runde === run); }); }
  function mittel(w) { return w.length ? Math.round(w.reduce(function (a, b) { return a + b; }, 0) / w.length * 10) / 10 : null; }
  function spanne(w) { return w.length ? Math.max.apply(null, w) - Math.min.apply(null, w) : 0; }
  function zahl(x) { return x === null || x === undefined ? "–" : String(x).replace(".", ","); }
  function meinPlatz(db) { var m = /(\d)/.exec(PMO.ich(db).kennung || ""); return PMO.ich(db).rolle === "vorstand" && m ? +m[1] : null; }
  function bewertungenVon(db, s) { return (db.bewertungen || []).filter(function (b) { return b.sitzungId === s.id; }); }
  function reihe(db, s) { return bewertungenVon(db, s).sort(function (a, b) { return (a.rangFinal || 99) - (b.rangFinal || 99); }); }
  function katChip(k) { return h("span.tag", k ? k + " " + KAT[k] : "–"); }
  function seq(list, fn) { return list.reduce(function (p, x) { return p.then(function () { return fn(x); }); }, Promise.resolve()); }

  function ranking(db, s) {   // A oben (Reihenfolge der Bewertung), dann B, C, D nach Durchschnitt
    var l = bewertungenVon(db, s).filter(function (b) { return b.abgeschlossen; });
    return l.map(function (b, i) { return { b: b, i: i }; }).sort(function (x, y) {
      if (x.b.kategorie !== y.b.kategorie) return x.b.kategorie < y.b.kategorie ? -1 : 1;
      if (x.b.kategorie === "A") return x.i - y.i;
      return (y.b.durchschnitt || 0) - (x.b.durchschnitt || 0) || x.i - y.i;
    }).map(function (x) { return x.b; });
  }
  function gleichstand(l, b) { return b.kategorie !== "A" && l.some(function (o) { return o.id !== b.id && o.kategorie === b.kategorie && o.durchschnitt === b.durchschnitt; }); }

  /* ---------- Steuerung ---------- */
  function setS(ctx, s, patch, msg) {
    return ctx.store.upsert("sitzungen", Object.assign({}, s, patch), ctx.user()).then(function () { if (msg) PMO.toast(msg, "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
  }
  function stimmeAbgeben(ctx, s, vid, platz, run, wert) {
    var db = ctx.db, alt = stimmenZu(db, s, vid, run).filter(function (x) { return x.platz === platz; })[0];
    return ctx.store.upsert("stimmen", Object.assign({}, alt || {}, { sitzungId: s.id, vorhabenId: vid, platz: platz, runde: run, wert: wert }), ctx.user());
  }
  function simulieren(ctx, s, pool) {
    var db = ctx.db, vid = s.aktuellesVorhabenId, run = runKey(s), da = stimmenZu(db, s, vid, run).map(function (x) { return x.platz; });
    var offen = aktive(s).filter(function (t) { return da.indexOf(t.platz) < 0; });
    var basis = pool[Math.floor(Math.random() * pool.length)];
    seq(offen, function (t) {
      var w = s.schritt === "score" ? Math.max(1, Math.min(10, basis + Math.floor(Math.random() * 3) - 1)) : pool[Math.random() < .75 ? pool.indexOf(basis) : Math.floor(Math.random() * pool.length)];
      return stimmeAbgeben(ctx, s, vid, t.platz, run, w);
    }).then(function () { PMO.toast("Stimmen simuliert (nur Prototyp)", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
  }
  function demoTermin(db, s, wochen) {
    var t = db.termine.filter(function (x) { return x.id === s.terminId; })[0], ab = new Date(String(t.start).slice(0, 10)); ab.setDate(ab.getDate() + 7 * wochen);
    var k = PMO.dayKey(ab), z = PMO.termineSortiert(db, "BWR").filter(function (x) { return String(x.start).slice(0, 10) >= k; })[0];
    return z || null;
  }
  function abschliessen(ctx, s, v) {
    var db = ctx.db, vid = s.aktuellesVorhabenId, r, alt = bewertungenVon(db, s).filter(function (b) { return b.vorhabenId === vid; })[0], runden = alt ? (alt.runden || []).slice() : [];
    for (r = runden.length + 1; r <= (s.runde || 1); r++) { var w = stimmenZu(db, s, vid, "score-" + r).map(function (x) { return +x.wert; }); if (w.length) runden.push(w.sort(function (a, b) { return b - a; })); }
    var dt = v.demo ? demoTermin(db, s, +v.wochen || 6) : null;
    var rec = Object.assign({}, alt || {}, { vorhabenId: vid, sitzungId: s.id, kategorie: s.kat, kategorieEinstimmig: !!s.einstimmig, kategorieBegruendung: s.katBegruendung || "", runden: runden,
      durchschnitt: s.kat === "A" ? null : mittel(runden.length ? runden[runden.length - 1] : []), demoBedarf: !!v.demo, demoTerminId: dt ? dt.id : "", rangUrsprung: alt ? alt.rangUrsprung : "", rangFinal: alt ? alt.rangFinal : "", rangBegruendung: alt ? "Kategorienwechsel auf " + s.kat + ": " + s.katBegruendung : "", abgeschlossen: true });
    var alle = s.vorhabenIds || [];
    ctx.store.upsert("bewertungen", rec, ctx.user()).then(function () {
      return alt ? dlRang(ctx, vid, "Kategorienwechsel " + alt.kategorie + " → " + s.kat, s.katBegruendung) : null;
    }).then(function () {
      return seq(stimmenZu(db, s, vid), function (x) { return ctx.store.remove("stimmen", x.id, ctx.user()); });
    }).then(function () {
      var fertig = bewertungenVon(ctx.db, s).map(function (b) { return b.vorhabenId; }), rest = alle.filter(function (id) { return fertig.indexOf(id) < 0; });
      if (rest.length) return setS(ctx, ctx.db.sitzungen.filter(function (x) { return x.id === s.id; })[0], { aktuellesVorhabenId: "", schritt: "", runde: 1, aufgedeckt: false, kat: "", einstimmig: false, katBegruendung: "" }, "Vorhaben abgeschlossen");
      var cur = ctx.db.sitzungen.filter(function (x) { return x.id === s.id; })[0], rk = ranking(ctx.db, s);
      return seq(rk, function (b) { var n = rk.indexOf(b) + 1; return ctx.store.upsert("bewertungen", Object.assign({}, b, { rangUrsprung: b.rangUrsprung || n, rangFinal: n }), ctx.user()); }).then(function () { return setS(ctx, cur, { aktuellesVorhabenId: "", schritt: "", status: "sanity-check" }, "Alle Vorhaben bewertet. Rangfolge berechnet."); });
    }).catch(function (e) { fail(e, ctx); });
  }

  function steuerung(db, s, ctx) {
    var vid = s.aktuellesVorhabenId, fertig = bewertungenVon(db, s).map(function (b) { return b.vorhabenId; });
    var rest = (s.vorhabenIds || []).filter(function (id) { return fertig.indexOf(id) < 0; });
    var box = h("section.card", h("h3", "Steuerung"));
    if (s.status === "abgeschlossen" || s.status === "freigegeben") { box.appendChild(h("p.muted", "Die Sitzung ist abgeschlossen.")); return box; }
    if (s.status === "sanity-check") {
      box.appendChild(h("p", "Alle Vorhaben sind bewertet. Im Tab „Rangfolge“ kann die Rangfolge im Sanity-Check begründet verschoben werden."));
      box.appendChild(h("a.btn.ghost", { href: "#/a/rangfolge" }, "Zur Rangfolge"));
      return box;
    }
    if (!vid) {
      var o = PMO.select("vid", rest.map(function (id) { return { value: id, label: (vh(db, id) || {}).titel || id }; }), rest[0]);
      box.appendChild(h("p", rest.length + " Vorhaben offen."));
      box.appendChild(h("div.inline-form", h("label.small", "Nächstes Vorhaben ", o), h("button.btn", { type: "button", onclick: function () {
        setS(ctx, s, { aktuellesVorhabenId: o.value, schritt: "kategorie", runde: 1, aufgedeckt: false, kat: "", einstimmig: false, katBegruendung: "", status: "laufend" });
      } }, "Aufrufen")));
      return box;
    }
    var ini = vh(db, vid), run = runKey(s), st = stimmenZu(db, s, vid, run), akt = aktive(s), alle = akt.every(function (t) { return st.some(function (x) { return x.platz === t.platz; }); });
    box.appendChild(h("p", h("strong", ini ? ini.titel : vid), " · Schritt: ", s.schritt === "kategorie" ? "2 Kategorie" : s.schritt === "score" ? "4 Score, Runde " + (s.runde || 1) : "6 Demo"));
    if (s.schritt === "kategorie" || s.schritt === "score") {
      box.appendChild(h("p", st.length + " von " + akt.length + " abgestimmt" + (alle ? " – alle da." : ".")));
      if (!s.aufgedeckt) {
        box.appendChild(h("div.actions",
          h("button.btn", { type: "button", disabled: !alle, onclick: function () { setS(ctx, s, { aufgedeckt: true }); } }, "Aufdecken"),
          h("button.btn.ghost", { type: "button", onclick: function () { simulieren(ctx, s, s.schritt === "score" ? [4, 5, 6, 7, 8] : ["B", "C", "B", "D"]); } }, "Stimmen simulieren (Demo)")));
      } else if (s.schritt === "kategorie") {
        var w = st.map(function (x) { return x.wert; }), ein = w.every(function (x) { return x === w[0]; });
        box.appendChild(h("p", "Kategorien: ", w.slice().sort().map(function (x) { return katChip(x); })));
        var f = h("form.inline-form", { novalidate: true });
        var ks = PMO.select("kat", ["A", "B", "C", "D"].map(function (k) { return { value: k, label: k + " " + KAT[k] }; }), w[0]);
        var bg = PMO.input("begr", "", { placeholder: "Begründung (Pflicht ohne Einigung)", style: "min-width:20rem" });
        if (ein) f.appendChild(h("span", "Einstimmig: ", katChip(w[0])));
        else f.appendChild(h("span", h("span.tag.warn", "Keine Einigung"), " ", ks, " ", bg));
        f.appendChild(h("button.btn", { type: "submit" }, "Kategorie übernehmen"));
        f.addEventListener("submit", function (ev) {
          ev.preventDefault();
          if (!ein && !bg.value.trim()) { PMO.toast("Ohne Einigung ist eine Begründung Pflicht.", "err"); return; }
          var k = ein ? w[0] : ks.value;
          setS(ctx, s, { kat: k, einstimmig: ein, katBegruendung: ein ? "Einstimmig" : bg.value.trim(), schritt: k === "A" ? "demo" : "score", runde: 1, aufgedeckt: false });
        });
        box.appendChild(f);
      } else {
        var sw = st.map(function (x) { return +x.wert; }), sp = spanne(sw), stark = sp >= (s.schwelle || 4);
        box.appendChild(h("p", "Einzelwerte: ", sw.slice().sort(function (a, b) { return b - a; }).join(", "), " · Durchschnitt ", h("strong", zahl(mittel(sw))), " · Spanne ", sp, stark ? h("span.tag.warn", { style: "margin-left:.5rem" }, "Starke Abweichung") : null));
        box.appendChild(h("div.actions",
          stark ? h("button.btn.ghost", { type: "button", onclick: function () { setS(ctx, s, { runde: (s.runde || 1) + 1, aufgedeckt: false }); } }, "Neue Runde") : null,
          h("button.btn", { type: "button", onclick: function () { setS(ctx, s, { schritt: "demo", aufgedeckt: false }); } }, "Score übernehmen")));
      }
    } else {
      var d = h("input", { type: "checkbox", "data-key": "demo", id: "demo-cb" }), wo = PMO.input("wochen", "6", { type: "number", min: 1, max: 26 });
      var f2 = h("form.inline-form", { novalidate: true }, h("label.check", d, " Demo gewünscht"), h("label.small", "nach ", wo, " Wochen"), h("button.btn", { type: "submit" }, "Abschließen und weiter"));
      f2.addEventListener("submit", function (ev) { ev.preventDefault(); abschliessen(ctx, s, { demo: d.checked, wochen: wo.value }); });
      box.appendChild(f2);
      box.appendChild(h("p.small.muted", "Das Tool schlägt den ersten BWR-Termin ab QBR-Datum plus Wochen vor."));
    }
    return box;
  }

  /* ---------- Abstimmungskarte des Vorstands ---------- */
  function abstimmung(db, s, ctx, platzIn) {
    var platz = platzIn || meinPlatz(db), vid = s.aktuellesVorhabenId;
    if (!platz) return null;
    var box = h("section.card", h("h3", "Ihre Abstimmung (Vorstandsmitglied " + platz + ")"));
    if (s.status !== "laufend" || !vid || (s.schritt !== "kategorie" && s.schritt !== "score")) { box.appendChild(h("p.muted", "Gerade läuft keine Abstimmung.")); return box; }
    var ini = vh(db, vid), run = runKey(s), mein = stimmenZu(db, s, vid, run).filter(function (x) { return x.platz === platz; })[0];
    box.appendChild(h("p", h("strong", ini ? ini.titel : vid), s.schritt === "score" ? " · Score (1–10), Runde " + (s.runde || 1) : " · Kategorie"));
    var opts = s.schritt === "score" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : ["A", "B", "C", "D"];
    box.appendChild(h("div.actions", { role: "group", "aria-label": "Stimme" }, opts.map(function (o) {
      return h("button.btn" + (mein && String(mein.wert) === String(o) ? "" : ".ghost"), { type: "button", "aria-pressed": !!(mein && String(mein.wert) === String(o)), onclick: function () { stimmeAbgeben(ctx, s, vid, platz, run, o).then(function () { ctx.rerender(); }).catch(function (e) { fail(e, ctx); }); } }, String(o));
    })));
    box.appendChild(h("p.small.muted", mein ? "Ihre Stimme ist abgegeben und kann bis zum Aufdecken geändert werden." : "Noch keine Stimme abgegeben."));
    if (s.aufgedeckt) box.appendChild(h("p", "Aufgedeckt: ", stimmenZu(db, s, vid, run).map(function (x) { return String(x.wert); }).sort().join(", ")));
    return box;
  }

  function neueSitzung(db, ctx) {
    var frei = PMO.termineSortiert(db, "QBR-Bewertung").filter(function (t) { return !(db.sitzungen || []).some(function (s) { return s.terminId === t.id; }); });
    var f = h("form.card.form", { novalidate: true, "aria-label": "Sitzung anlegen" });
    if (!frei.length) { f.appendChild(h("p.muted", "Für alle QBR-Termine gibt es schon eine Sitzung.")); return f; }
    var kandidat = (db.initiativen || []).filter(function (i) { return i.aktiv !== false && !PMO.bewertungOf(db, i.id); });
    var boxen = (db.initiativen || []).filter(function (i) { return i.aktiv !== false; }).map(function (i) { return h("label.check", h("input", { type: "checkbox", value: i.id, checked: kandidat.indexOf(i) >= 0 }), " " + i.titel); });
    f.appendChild(h("div.grid", F("s-termin", "QBR-Termin", PMO.select("terminId", frei.map(function (t) { return { value: t.id, label: t.titel + " (" + PMO.formatTermin(String(t.start).slice(0, 10)) + ")" }; }), frei[0].id), { required: true }),
      F("s-schw", "Schwelle für starke Abweichung", PMO.input("schwelle", String((db.einstellungen || {}).schwelleAbweichung || 4), { type: "number", min: 1, max: 9 })),
      h("div.field.wide", h("strong", "Vorhaben der Sitzung"), h("div", boxen))));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Sitzung anlegen"), h("button.btn.ghost", { type: "button", onclick: function () { neu = false; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), ids = Array.prototype.filter.call(f.querySelectorAll("input[type=checkbox]"), function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (!ids.length) { PMO.toast("Bitte mindestens ein Vorhaben wählen.", "err"); return; }
      var tn = [1, 2, 3, 4, 5].map(function (n) { return { platz: n, anzeigename: "Vorstandsmitglied " + n, token: "tok-" + n, pause: false }; });
      ctx.store.upsert("sitzungen", { terminId: v.terminId, teilnehmer: tn, schwelle: +v.schwelle || 4, status: "vorbereitet", aktuellesVorhabenId: "", freigegebenAm: "", freigegebenVon: "", vorhabenIds: ids, schritt: "", runde: 1, aufgedeckt: false, kat: "", einstimmig: false, katBegruendung: "" }, ctx.user())
        .then(function (r) { sel = r.id; neu = false; PMO.toast("Sitzung angelegt", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  function tabSitzung(root, db, ctx) {
    var s = sitzung(db), steuern = PMO.darf(db, "a", "steuern");
    var alle = db.sitzungen || [];
    root.appendChild(h("div.page-head", h("h1", "A Bewertung: Sitzung"), h("div.head-r",
      alle.length > 1 ? PMO.select("sitz", alle.map(function (x) { var t = db.termine.filter(function (y) { return y.id === x.terminId; })[0]; return { value: x.id, label: x.id + " " + (t ? t.titel : "") }; }), s ? s.id : "") : null,
      steuern ? h("button.btn.ghost", { type: "button", onclick: function () { neu = true; ctx.rerender(); } }, "Neue Sitzung") : null)));
    var pick = root.querySelector("select"); if (pick) pick.addEventListener("change", function () { sel = pick.value; ctx.rerender(); });
    if (neu && steuern) { root.appendChild(neueSitzung(db, ctx)); return; }
    if (!s) { root.appendChild(h("div.card", PMO.empty("Noch keine Bewertungssitzung.", steuern ? "Legen Sie zum QBR-Termin eine Sitzung an." : "Die Portfoliomanagerin legt sie an."))); return; }
    var t = db.termine.filter(function (y) { return y.id === s.terminId; })[0], fertig = bewertungenVon(db, s).length, n = (s.vorhabenIds || []).length || fertig;
    var kopf = h("section.card", h("h3", t ? t.titel : s.terminId), h("p", "Status: ", h("strong", s.status), " · ", fertig, " von ", n, " Vorhaben bewertet · Schwelle ", s.schwelle),
      h("ul.ms-list", s.teilnehmer.map(function (p) {
        return h("li", p.anzeigename, p.pause ? h("span.tag.warn", { style: "margin-left:.4rem" }, "Pause") : null, " ",
          steuern && s.status !== "freigegeben" ? h("button.btn.sm.ghost", { type: "button", onclick: function () {
            setS(ctx, s, { teilnehmer: s.teilnehmer.map(function (q) { return q.platz === p.platz ? Object.assign({}, q, { pause: !q.pause }) : q; }) });
          } }, p.pause ? "Zurückholen" : "Pause") : null);
      })));
    kopf.appendChild(h("a.btn.sm.ghost", { href: "#/a/leinwand", target: "_blank", rel: "noopener" }, "Leinwand öffnen"));
    if (steuern && s.status !== "freigegeben") kopf.appendChild(h("button.btn.sm.ghost", { type: "button", onclick: function () {
      seq(s.teilnehmer, function (p) {
        return ctx.store.upsert("ausgang", { art: "Outlook-Mail", betreff: "Ihr Abstimmungslink: " + (t ? t.titel : "QBR-Bewertung"), empfaenger: p.anzeigename, inhalt: "Persönlicher Link (simuliert): #/a/stimme/" + p.token, bezug: s.terminId, erzeugtDurch: "Regel", status: "Entwurf", freigegebenAm: "", freigegebenVon: "" }, ctx.user());
      }).then(function () { PMO.toast("5 Links im Ausgang abgelegt (simuliert)", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    } }, "Links erzeugen"));
    root.appendChild(kopf);
    var ab = abstimmung(db, s, ctx); if (ab) root.appendChild(ab);
    if (steuern) root.appendChild(steuerung(db, s, ctx));
    else if (!ab) root.appendChild(h("p.muted", "Die Steuerung liegt bei der Portfoliomanagerin."));
  }

  /* ---------- Pitches ---------- */
  function tabPitches(root, db) {
    var s = sitzung(db), ids = s ? (s.vorhabenIds || []) : (db.initiativen || []).map(function (i) { return i.id; });
    root.appendChild(h("div.page-head", h("h1", "A Bewertung: Pitches"), PMO.printButton()));
    root.appendChild(h("div.cards", ids.map(vh.bind(null, db)).filter(Boolean).map(function (i) {
      var rh = PMO.rahmenOf(db, i.rahmenId);
      return h("section.card", h("h3", i.titel), h("p.small.muted", rh ? rh.titel : ""),
        PITCH.map(function (p) { return h("p", h("strong", p[1] + ": "), i[p[0]] || "–"); }), h("p.small.muted", "Plan-Aufwand: " + (i.planAufwandPT ? i.planAufwandPT + " PT" : "–")));
    })));
  }

  /* ---------- Rangfolge ---------- */
  function dlRang(ctx, vid, text, begr) {
    return ctx.store.upsert("decisionlog", { datum: PMO.heute(), quelle: "Rangänderung", terminId: "", vorhabenId: vid, themaId: "", art: "Entscheidung", entscheidung: text, begruendung: begr, umsetzendeEinheit: "", frist: "", watchlist: false, status: "offen", jiraRelevant: true }, ctx.user());
  }
  /* Kategorienwechsel: nach A entfällt der Score (bleibt gespeichert), sonst folgt eine neue Score-Runde */
  function kategorieAendern(ctx, s, l, b) {
    var f = h("form.inline-form", { novalidate: true }), ks = PMO.select("kat", ["A", "B", "C", "D"].filter(function (k) { return k !== b.kategorie; }).map(function (k) { return { value: k, label: k + " " + KAT[k] }; }), ""), bg = PMO.input("begr", "", { placeholder: "Begründung (Pflicht)", style: "min-width:22rem" });
    f.appendChild(ks); f.appendChild(bg); f.appendChild(h("button.btn.sm", { type: "submit" }, "Kategorie ändern")); f.appendChild(h("button.btn.sm.ghost", { type: "button", onclick: function () { moveFor = null; ctx.rerender(); } }, "Abbrechen"));
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!bg.value.trim()) { PMO.toast("Bitte eine Begründung angeben.", "err"); return; }
      var k = ks.value, begr = bg.value.trim();
      if (k === "A") {
        ctx.store.upsert("bewertungen", Object.assign({}, b, { kategorie: "A", kategorieEinstimmig: false, kategorieBegruendung: begr, durchschnitt: null, rangBegruendung: "Kategorienwechsel auf A: " + begr }), ctx.user())
          .then(function () { return dlRang(ctx, b.vorhabenId, "Kategorienwechsel " + b.kategorie + " → A", begr); })
          .then(function () { var rk = ranking(ctx.db, s); return seq(rk, function (x) { return ctx.store.upsert("bewertungen", Object.assign({}, x, { rangFinal: rk.indexOf(x) + 1 }), ctx.user()); }); })
          .then(function () { moveFor = null; PMO.toast("Kategorie geändert, Rangfolge neu berechnet", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      } else {
        setS(ctx, s, { status: "laufend", aktuellesVorhabenId: b.vorhabenId, schritt: "score", runde: (b.runden || []).length + 1, kat: k, einstimmig: false, katBegruendung: begr, aufgedeckt: false }, "Neue Score-Runde gestartet. Weiter in der Sitzung.");
        moveFor = null; location.hash = "#/a/sitzung";
      }
    });
    return f;
  }
  function verschieben(ctx, s, l, b, dir) {
    var i = l.indexOf(b), o = l[i + dir]; if (!o) return;
    var f = h("form.inline-form", { novalidate: true }), bg = PMO.input("begr", "", { placeholder: "Begründung (Pflicht)", style: "min-width:22rem" });
    f.appendChild(bg); f.appendChild(h("button.btn.sm", { type: "submit" }, "Verschieben")); f.appendChild(h("button.btn.sm.ghost", { type: "button", onclick: function () { moveFor = null; ctx.rerender(); } }, "Abbrechen"));
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!bg.value.trim()) { PMO.toast("Bitte eine Begründung angeben.", "err"); return; }
      var a = b.rangFinal, c = o.rangFinal;
      ctx.store.upsert("bewertungen", Object.assign({}, b, { rangFinal: c, rangBegruendung: bg.value.trim() }), ctx.user()).then(function () {
        var fresh = ctx.db.bewertungen.filter(function (x) { return x.id === o.id; })[0];
        return ctx.store.upsert("bewertungen", Object.assign({}, fresh, { rangFinal: a, rangBegruendung: "Tausch mit " + b.vorhabenId }), ctx.user());
      }).then(function () { return dlRang(ctx, b.vorhabenId, "Rang " + a + " → " + c, bg.value.trim()); }).then(function () { moveFor = null; PMO.toast("Rangfolge geändert, im Decision Log protokolliert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }
  function tabRangfolge(root, db, ctx) {
    var s = sitzung(db), steuern = PMO.darf(db, "a", "steuern");
    root.appendChild(h("div.page-head", h("h1", "A Bewertung: Rangfolge")));
    if (!s) { root.appendChild(h("div.card", PMO.empty("Noch keine Sitzung."))); return; }
    var frei = s.status === "freigegeben" || PMO.istPmo(db) || steuern;
    if (!frei) { root.appendChild(h("div.card", PMO.empty("Rangfolge wird nach dem EMT-Kreis freigegeben."))); return; }
    var l = reihe(db, s), edit = steuern && (s.status === "sanity-check" || s.status === "abgeschlossen");
    if (!l.length) { root.appendChild(h("div.card", PMO.empty("Noch keine abgeschlossene Bewertung."))); return; }
    var rows = l.map(function (b, i) {
      var ini = vh(db, b.vorhabenId);
      return [h("tr", h("td", String(b.rangFinal || i + 1)), h("td", ini ? ini.titel : b.vorhabenId), h("td", katChip(b.kategorie)), h("td", zahl(b.durchschnitt)),
        h("td", gleichstand(l, b) ? h("span.tag.warn", "Gleichstand") : "", b.rangFinal !== b.rangUrsprung ? h("span.small.muted", " vorher Rang " + b.rangUrsprung) : ""),
        h("td", edit ? [h("button.btn.sm.ghost", { type: "button", disabled: i === 0, "aria-label": "Nach oben", onclick: function () { moveFor = [b.id, -1]; ctx.rerender(); } }, "↑"), h("button.btn.sm.ghost", { type: "button", disabled: i === l.length - 1, "aria-label": "Nach unten", onclick: function () { moveFor = [b.id, 1]; ctx.rerender(); } }, "↓"), h("button.btn.sm.ghost", { type: "button", onclick: function () { moveFor = [b.id, "kat"]; ctx.rerender(); } }, "Kategorie ändern")] : null)),
        moveFor && moveFor[0] === b.id ? h("tr", h("td", { colSpan: 6 }, moveFor[1] === "kat" ? kategorieAendern(ctx, s, l, b) : verschieben(ctx, s, l, b, moveFor[1]))) : null];
    });
    root.appendChild(h("div.card.tablecard", h("table.tbl", h("thead", h("tr", ["Rang", "Vorhaben", "Kategorie", "Ø", "Hinweis", ""].map(function (x) { return h("th", { scope: "col" }, x); }))), h("tbody", rows))));
    if (steuern && s.status === "sanity-check") root.appendChild(h("button.btn", { type: "button", onclick: function () { setS(ctx, s, { status: "abgeschlossen" }, "Rangfolge ist final"); } }, "Rangfolge final"));
    if (steuern && s.status === "abgeschlossen") root.appendChild(h("button.btn", { type: "button", onclick: function () {
      if (!window.confirm("Rangfolge jetzt für alle freigeben? Es entstehen Entwürfe im Ausgang (Jira schreiben, Outlook-Mail).")) return;
      var mail = { art: "Outlook-Mail", betreff: "Ergebnis der QBR-Bewertung", empfaenger: "Alle Einheiten", inhalt: l.map(function (b) { return b.rangFinal + ". " + (vh(db, b.vorhabenId) || {}).titel + " (" + b.kategorie + (b.durchschnitt !== null ? ", Ø " + zahl(b.durchschnitt) : "") + ")"; }).join("\n"), bezug: s.terminId, erzeugtDurch: "Regel", status: "Entwurf", freigegebenAm: "", freigegebenVon: "" };
      seq(l, function (b) { return ctx.store.upsert("ausgang", { art: "Jira schreiben", betreff: "Kategorie und Score " + b.vorhabenId, empfaenger: "Jira (simuliert)", inhalt: "Kategorie " + b.kategorie + (b.durchschnitt !== null ? ", Score " + zahl(b.durchschnitt) : ""), bezug: b.vorhabenId, erzeugtDurch: "Regel", status: "Entwurf", freigegebenAm: "", freigegebenVon: "" }, ctx.user()); })
        .then(function () { return ctx.store.upsert("ausgang", mail, ctx.user()); })
        .then(function () { return setS(ctx, s, { status: "freigegeben", freigegebenAm: PMO.heute(), freigegebenVon: ctx.user() }, "Rangfolge freigegeben"); }).catch(function (e) { fail(e, ctx); });
    } }, "Rangfolge freigeben"));
    if (s.status === "freigegeben") root.appendChild(h("p.small.muted", "Freigegeben am " + PMO.formatTermin(s.freigegebenAm) + " von " + s.freigegebenVon + "."));
  }

  /* ---------- Bewertungsbogen ---------- */
  function tabBogen(root, db, ctx) {
    var s = sitzung(db);
    root.appendChild(h("div.page-head", h("h1", "A Bewertung: Bewertungsbogen"), PMO.printButton()));
    if (!s) { root.appendChild(h("div.card", PMO.empty("Noch keine Sitzung."))); return; }
    if (!(s.status === "freigegeben" || PMO.istPmo(db) || PMO.darf(db, "a", "steuern"))) { root.appendChild(h("div.card", PMO.empty("Der Bogen erscheint nach der Freigabe."))); return; }
    var l = reihe(db, s);
    root.appendChild(h("div.card.tablecard", h("table.tbl", h("thead", h("tr", ["Rang", "Vorhaben", "Kategorie", "Score", "Begründung", "Demo"].map(function (x) { return h("th", { scope: "col" }, x); }))),
      h("tbody", l.map(function (b) {
        var d = b.demoTerminId ? (db.termine || []).filter(function (t) { return t.id === b.demoTerminId; })[0] : null;
        return h("tr", h("td", String(b.rangFinal || "–")), h("td", (vh(db, b.vorhabenId) || {}).titel || b.vorhabenId), h("td", katChip(b.kategorie)), h("td", zahl(b.durchschnitt)),
          h("td", b.kategorieBegruendung || "–", b.rangFinal !== b.rangUrsprung && b.rangBegruendung ? h("div.small.muted", "Rangänderung: " + b.rangBegruendung) : null),
          h("td", b.demoBedarf ? (d ? "BWR " + PMO.formatTermin(String(d.start).slice(0, 10)) : "ja") : "–"));
      })))));
    root.appendChild(h("p.small.muted", "Einzelstimmen erscheinen hier nicht (Stimmgeheimnis)."));
  }

  /* ---------- Leinwand und persönliche Abstimmungsseite (eigene Tabs, Abgleich über localStorage-Ereignis) ---------- */
  function lesen(db, ini) {
    return h("div.praes-text", PITCH.slice(0, 2).map(function (p) { return h("p", h("strong", p[1] + ": "), ini[p[0]] || "–"); }));
  }
  function leinwand(root, db) {
    var s = sitzung(db), kopf = h("div.praes-kopf", h("span", "QBR-Bewertung · Leinwand"), h("a.btn.ghost", { href: "#/a/sitzung" }, "Zur Steuerung"));
    var box = h("div.leinwand", kopf); root.appendChild(box);
    if (!s || !s.aktuellesVorhabenId || s.status !== "laufend") {
      var fertig = s ? bewertungenVon(db, s).length : 0;
      box.appendChild(h("h2", s && s.status === "freigegeben" ? "Ergebnis ist freigegeben" : s && s.status === "sanity-check" ? "Alle Vorhaben bewertet. Sanity-Check läuft." : "Warten auf das nächste Vorhaben"));
      if (s) box.appendChild(h("p.praes-sub", fertig + " von " + ((s.vorhabenIds || []).length || fertig) + " Vorhaben bewertet"));
      return;
    }
    var vid = s.aktuellesVorhabenId, ini = vh(db, vid) || { titel: vid }, run = runKey(s), st = stimmenZu(db, s, vid, run), akt = aktive(s);
    box.appendChild(h("h2", ini.titel)); box.appendChild(lesen(db, ini));
    if (s.schritt === "kategorie") {
      box.appendChild(h("h3", "Kategorie"));
      if (!s.aufgedeckt) box.appendChild(h("p.praes-sub", st.length + " von " + akt.length + " abgestimmt"));
      else box.appendChild(h("div.praes-chips", st.map(function (x) { return h("span.praes-chip", String(x.wert)); }), h("p.praes-sub", st.every(function (x) { return x.wert === st[0].wert; }) ? "Einstimmig" : "Keine Einigung: Portfoliomanagerin entscheidet")));
    } else if (s.schritt === "score") {
      box.appendChild(h("h3", "Score, Runde " + (s.runde || 1) + " · Kategorie " + s.kat));
      if (!s.aufgedeckt) box.appendChild(h("p.praes-sub", st.length + " von " + akt.length + " abgestimmt"));
      else { var w = st.map(function (x) { return +x.wert; }), sp = spanne(w); box.appendChild(h("div.praes-chips", w.slice().sort(function (a, b) { return b - a; }).map(function (x) { return h("span.praes-chip", String(x)); }), h("p.praes-sub", "Durchschnitt " + zahl(mittel(w)) + " · Spanne " + sp + (sp >= (s.schwelle || 4) ? " · Starke Abweichung" : "")))); }
    } else box.appendChild(h("h3", "Demo und Abschluss"));
  }
  function stimmeSeite(root, db, ctx, token) {
    var s = sitzung(db), t = s && s.teilnehmer.filter(function (x) { return x.token === token; })[0];
    var box = h("div.leinwand", h("div.praes-kopf", h("span", "Abstimmung"))); root.appendChild(box);
    if (!s || !t) { box.appendChild(h("h2", "Dieser Link ist ungültig.")); return; }
    box.appendChild(h("p.praes-sub", t.anzeigename + (t.pause ? " (Pause)" : "")));
    var vid = s.aktuellesVorhabenId, ini = vid ? vh(db, vid) : null;
    if (!ini || s.status !== "laufend") { box.appendChild(h("h2", "Gerade läuft keine Abstimmung.")); return; }
    box.appendChild(h("h2", ini.titel)); box.appendChild(lesen(db, ini));
    if (t.pause) { box.appendChild(h("p", "Sie sind auf Pause und zählen für dieses Vorhaben nicht mit.")); return; }
    var k = abstimmung(db, s, ctx, t.platz); if (k) box.appendChild(k);
  }

  PMO.viewBewertung = function (root, ctx, tab, sub) {
    var db = ctx.db;
    if (tab === "leinwand") return leinwand(root, db);
    if (tab === "stimme") return stimmeSeite(root, db, ctx, sub);
    if (tab === "pitches") tabPitches(root, db);
    else if (tab === "rangfolge") tabRangfolge(root, db, ctx);
    else if (tab === "bogen") tabBogen(root, db, ctx);
    else tabSitzung(root, db, ctx);
  };
  PMO.resetBewertungView = function () { neu = false; moveFor = null; };
})();
