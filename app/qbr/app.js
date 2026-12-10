/* Rahmen des Klick-Prototyps: Router mit Modulebene, Kopfzeile mit Modul-Umschalter, Prozessleiste, Modul-Tabs, Fußzeile. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;
  var ctx = { store: null, db: null, route: null, userInput: null };
  var lastHash = "";
  var MODUL_NAME = { a: "A Bewertung", b: "B Tracking", c: "C BWR" };
  var B_TABS = [["uebersicht", "Übersicht"], ["vorhaben", "Vorhaben"], ["projektplan", "Projektplan"], ["kpis", "Portfolio-KPIs"]];

  var dirty = false;
  Object.defineProperty(ctx, "dirty", { get: function () { return dirty; }, set: function (v) { dirty = !!v; var e = document.getElementById("save-state"); if (e) { e.textContent = dirty ? "Ungespeicherte Änderungen" : "Im Browser gespeichert"; e.classList.toggle("warn", dirty); } } });

  ctx.user = function () {
    var ich = ctx.db && ctx.db.ich;
    var v = ctx.userInput ? ctx.userInput.value.trim() : "";
    return v || (ich && ich.name) || "Demo-Nutzer";
  };

  /* Adresse → Route. Erste Ebene ist das Modul: #/a/…, #/b/…, #/c/…, dazu #/termine, #/ausgang, #/admin */
  function parseHash() {
    var raw = (location.hash || "#/").slice(2), qi = raw.indexOf("?"), path = qi < 0 ? raw : raw.slice(0, qi), q = {};
    if (qi >= 0) raw.slice(qi + 1).split("&").forEach(function (p) { var kv = p.split("="); q[kv[0]] = decodeURIComponent(kv[1] || ""); });
    var seg = path.split("/").filter(function (x, i) { return x !== "" || i > 0; });
    var first = seg[0] || "";
    if (first === "a" || first === "b" || first === "c") {
      var r = { modul: first, query: q };
      if (first === "b") {
        var t = seg[1] || "uebersicht";
        if (t === "vorhaben" && seg[2]) return Object.assign(r, { name: "initiative", id: seg[2], tab: seg[3] || "", sub: seg[4] || "" });
        return Object.assign(r, { name: t === "vorhaben" ? "initiativen" : t, id: null, tab: "", sub: "" });
      }
      return Object.assign(r, { name: first, id: null, tab: seg[1] || "", sub: seg[2] || "" });
    }
    if (first === "termine" || first === "ausgang" || first === "admin") return { modul: "", name: first, id: seg[1] || null, tab: "", sub: "", query: q };
    return { modul: "", name: "start", id: null, tab: "", sub: "", query: q };
  }
  function startHash(db) {
    var m = PMO.module(db);
    if (!m.length) return PMO.darf(db, "termine", "lesen") ? "#/termine" : "#/";
    var f = m.indexOf("b") >= 0 ? "b" : m[0];   // Start bevorzugt im Tracking
    return "#/" + f + (f === "a" ? "/sitzung" : "/uebersicht");
  }
  function erlaubt(r, db) {
    if (r.modul) return PMO.darf(db, r.modul, "lesen");
    if (r.name === "termine") return PMO.darf(db, "termine", "lesen");
    if (r.name === "ausgang") return PMO.darf(db, "ausgang", "lesen");
    if (r.name === "admin") return PMO.istAdmin(db);
    return true;
  }

  /* ---------- Kopfzeile ---------- */
  function renderHeader(r) {
    var db = ctx.db, mods = PMO.module(db);
    var sw = document.getElementById("modswitch");
    sw.textContent = "";
    if (mods.length > 1) {
      var grp = h("div.seg", { role: "group", "aria-label": "Modul wechseln" });
      mods.forEach(function (m, i) {
        grp.appendChild(h("a.seg-b", { href: "#/" + m + (m === "b" ? "/uebersicht" : m === "a" ? "/sitzung" : "/uebersicht"), "aria-current": r.modul === m ? "page" : false, title: "Alt+" + (["a", "b", "c"].indexOf(m) + 1) }, MODUL_NAME[m]));
      });
      sw.appendChild(grp);
    } else if (mods.length === 1) sw.appendChild(h("span.seg-one", MODUL_NAME[mods[0]]));
    var nav = document.getElementById("hdr-links");
    nav.textContent = "";
    if (PMO.darf(db, "termine", "lesen")) nav.appendChild(h("a.hl", { href: "#/termine", "aria-current": r.name === "termine" ? "page" : false }, "Termine"));
    if (PMO.darf(db, "ausgang", "lesen")) {
      var offen = (db.ausgang || []).filter(function (x) { return x.status === "Entwurf"; }).length;
      nav.appendChild(h("a.hl", { href: "#/ausgang", "aria-current": r.name === "ausgang" ? "page" : false }, "Ausgang (" + offen + ")"));
    }
    if (PMO.istAdmin(db)) nav.appendChild(h("a.hl", { href: "#/admin", "aria-current": r.name === "admin" ? "page" : false }, "Admin"));
  }

  function renderProzess() {
    var box = document.getElementById("prozess"), db = ctx.db;
    box.textContent = "";
    if (PMO.sicht.get("prozess-zu", "") === "1") {
      box.appendChild(h("button.btn.sm.ghost.pz-open", { type: "button", "aria-expanded": "false", onclick: function () { PMO.sicht.set("prozess-zu", ""); renderProzess(); } }, "Prozessleiste einblenden"));
      return;
    }
    var p = PMO.prozess(db), ol = h("ol.pz-list", { "aria-label": "QBR-Zyklus" });
    p.steps.forEach(function (s, i) {
      var cls = s.fertig ? "done" : i === p.aktuell ? "now" : "todo";
      var label = [s.fertig ? h("span", { "aria-hidden": "true" }, "✓ ") : i === p.aktuell ? h("span", { "aria-hidden": "true" }, "● ") : null, s.label, s.datum && !s.fertig ? " " + PMO.formatTermin(s.datum).slice(0, 6) : "", h("span.sr-only", cls === "done" ? " (erledigt)" : cls === "now" ? " (aktuell)" : " (offen)")];
      ol.appendChild(h("li.pz." + cls, { "aria-current": cls === "now" ? "step" : false }, s.termin && PMO.darf(db, "termine", "lesen") ? h("a", { href: "#/termine/" + s.termin.id }, label) : h("span", label)));
    });
    var bw = p.aktuell >= p.steps.length;
    ol.appendChild(h("li.pz.bwr." + (bw ? "now" : "todo"), { "aria-current": bw ? "step" : false }, h("span", "Quartal: BWR " + p.bwrAktuell + "/" + p.bwrZahl)));
    box.appendChild(h("div.pz-in", ol, h("button.btn.sm.ghost.pz-x", { type: "button", "aria-label": "Prozessleiste einklappen", onclick: function () { PMO.sicht.set("prozess-zu", "1"); renderProzess(); } }, "Einklappen")));
  }

  function renderTabs(r) {
    var nav = document.getElementById("tabs");
    nav.textContent = "";
    var tabs = [], base = "";
    if (r.modul === "b") { tabs = B_TABS; base = "#/b/"; }
    else if (r.modul === "a" || r.modul === "c") { var t = PMO.MODUL_TABS[r.modul].tabs; tabs = Object.keys(t).map(function (k) { return [k, t[k]]; }); base = "#/" + r.modul + "/"; }
    document.getElementById("tabs-nav").hidden = !tabs.length;
    var act = r.modul === "b" ? (r.name === "initiative" ? "vorhaben" : r.name === "initiativen" ? "vorhaben" : r.name === "entscheidungen" ? "" : r.name) : (r.tab === "bwr" ? "uebersicht" : r.tab || tabs[0] && tabs[0][0]);
    tabs.forEach(function (t) { nav.appendChild(h("a.tab", { href: base + t[0], "aria-current": t[0] === act ? "page" : false }, t[1])); });
  }

  /* Ohne Recht zum Ändern: Formulare und Änderungsknöpfe ausblenden. Geschützt wird später im Server, das hier ist Komfort. */
  var WRITE = /anlegen|importieren|bearbeiten|löschen|speichern|zuordnen|schreiben|ändern|entfernen|Stammdaten|weitere Monate/i;
  function leseModus(main, r) {
    var db = ctx.db, ro = false, why = "";
    if (r.name === "initiative" && r.id) { ro = r.id === "neu" ? !PMO.istPmo(db) : !PMO.darfPflegen(db, r.id); why = r.id === "neu" ? "Neue Vorhaben legt nur das Portfoliomanagement an." : PMO.eigeneEinheit(db) ? "Sie dürfen nur Epics Ihrer Einheit ändern." : "Sie haben für dieses Modul nur Leserechte."; }
    else if (r.name === "initiativen" || r.name === "uebersicht") return;
    else if (r.name === "projektplan" || r.name === "kpis") return;
    else if (r.name === "termine" && !PMO.darf(db, "termine", "aendern")) { ro = true; why = "Termine dürfen Sie nur lesen."; }
    if (!ro) return;
    Array.prototype.forEach.call(main.querySelectorAll("form"), function (f) { f.remove(); });
    Array.prototype.forEach.call(main.querySelectorAll("button,a.btn"), function (b) {
      if (b.hasAttribute("data-export")) return;
      if (WRITE.test(b.textContent + " " + (b.getAttribute("aria-label") || ""))) b.remove();
    });
    main.insertBefore(h("p.notice.small", { role: "note" }, h("strong", "Nur lesen: "), why + " Ihre Rolle: " + PMO.rolleName(PMO.ich(db).rolle) + "."), main.children[1] || null);
  }

  function render(focus) {
    ctx.db = ctx.store.db || ctx.db;
    var r = ctx.route = parseHash(), db = ctx.db;
    var main = document.getElementById("main");
    main.textContent = "";
    if (r.name === "start" || (!erlaubt(r, db) && PMO.module(db).length && !r.modul)) { var sh = startHash(db); if (location.hash !== sh) { history.replaceState(null, "", sh); r = ctx.route = parseHash(); } }
    renderHeader(r); renderProzess(); renderTabs(r);
    var titel = (db.einstellungen && db.einstellungen.titel) || "Portfolio-Dashboard | APKV | QBR Q1 2027";
    document.title = titel;
    var bt = document.getElementById("brand-t"); if (bt) bt.textContent = titel;
    main.appendChild(h("p.print-only.small", titel + ", Ausdruck vom " + PMO.formatTermin(PMO.heute())));
    document.body.classList.toggle("pur", r.modul === "a" && (r.tab === "leinwand" || r.tab === "stimme"));
    try {
      if (!erlaubt(r, db)) PMO.viewKeinZugriff(main, ctx);
      else if (r.name === "uebersicht") PMO.viewUebersicht(main, ctx);
      else if (r.name === "initiativen") PMO.viewVorhabenListe(main, ctx);
      else if (r.name === "initiative") PMO.viewInitiative(main, ctx, r);
      else if (r.name === "projektplan") PMO.viewProjektplan(main, ctx);
      else if (r.name === "kpis") PMO.viewPortfolioKpis(main, ctx);
      else if (r.name === "entscheidungen") PMO.viewEntscheidungen(main, ctx);
      else if (r.name === "a") PMO.viewBewertung(main, ctx, r.tab, r.sub);
      else if (r.name === "c") PMO.viewBwr(main, ctx, r);
      else if (r.name === "termine") PMO.viewTermine(main, ctx, r);
      else if (r.name === "ausgang") PMO.viewAusgang(main, ctx);
      else if (r.name === "admin") PMO.viewAdmin(main, ctx, r);
      else main.appendChild(PMO.empty("Seite nicht gefunden.", "", h("a.btn", { href: startHash(db) }, "Zur Startseite")));
    } catch (e) {
      main.appendChild(PMO.empty("Die Ansicht konnte nicht aufgebaut werden.", String(e && e.message || e)));
      if (window.console) console.error(e);
    }
    leseModus(main, r);
    var ich = PMO.ich(db), stand = document.getElementById("stand");
    stand.textContent = (ich.demo ? "Demo: alle Rechte" : ich.name + " (" + PMO.rolleName(ich.rolle) + ")") + " · " + (db.einstellungen && db.einstellungen.demoDatum ? "Demo-Datum " + PMO.formatTermin(db.einstellungen.demoDatum) : "Heute " + PMO.formatTermin(PMO.heute()));
    if (focus) { var hd = main.querySelector("h1"); if (hd) { hd.setAttribute("tabindex", "-1"); hd.focus(); } }
  }

  ctx.rerender = function () { render(false); };
  ctx.reload = function () { return ctx.store.load().then(function (d) { ctx.db = d; ctx.dirty = false; ctx.rerender(); }); };

  window.addEventListener("hashchange", function () {
    if (ctx.dirty) {
      if (!window.confirm("Es gibt ungespeicherte Änderungen. Seite trotzdem verlassen?")) { location.hash = lastHash; return; }
      ctx.dirty = false;
    }
    lastHash = location.hash;
    PMO.resetInitiativeView && ctx.route && ctx.route.name === "initiative" && parseHash().name !== "initiative" && PMO.resetInitiativeView();
    PMO.resetTermineView && PMO.resetTermineView();
    PMO.resetAdminView && PMO.resetAdminView();
    PMO.resetBewertungView && PMO.resetBewertungView();
    PMO.resetBwrView && PMO.resetBwrView();
    PMO.resetKpiView && PMO.resetKpiView();
    PMO.resetAusgangView && PMO.resetAusgangView();
    render(true);
  });
  window.addEventListener("beforeunload", function (e) { if (ctx.dirty) { e.preventDefault(); e.returnValue = ""; } });
  /* Alt+1/2/3 wechselt das Modul */
  window.addEventListener("keydown", function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || ["1", "2", "3"].indexOf(e.key) < 0) return;
    var m = ["a", "b", "c"][+e.key - 1];
    if (ctx.db && PMO.darf(ctx.db, m, "lesen")) { e.preventDefault(); location.hash = "#/" + m + (m === "a" ? "/sitzung" : "/" + (m === "b" ? "uebersicht" : "uebersicht")); }
  });

  function download(name, text) {
    var url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    var a = h("a", { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function buildFooter() {
    var f = document.getElementById("footer");
    f.textContent = "";
    var fileIn = h("input", { type: "file", accept: "application/json,.json", hidden: true, id: "import-file", "aria-label": "JSON-Datei zum Importieren wählen", onchange: function () {
      var file = fileIn.files[0]; if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        if (!window.confirm("Alle aktuellen Daten durch den Inhalt der Datei „" + file.name + "“ ersetzen? Das lässt sich nicht rückgängig machen.")) return;
        ctx.store.importJson(String(rd.result)).then(function (d) { ctx.db = d; ctx.dirty = false; location.hash = "#/"; PMO.toast("Daten importiert", "ok"); ctx.rerender(); renderUserBox(); }).catch(function (e) { PMO.toast(e.message, "err"); });
      };
      rd.readAsText(file); fileIn.value = "";
    } });
    f.appendChild(h("div.foot-in",
      h("span.small", "Klick-Prototyp mit Beispieldaten. Keine echten Daten eingeben."),
      h("span.foot-act",
        h("label", { for: "user-name", class: "small" }, "Bearbeiter:in"), ctx.userInput,
        h("button.btn.sm.ghost", { type: "button", onclick: function () { download("qbr-daten-" + PMO.heute() + ".json", ctx.store.exportJson()); } }, "Exportieren"),
        h("button.btn.sm.ghost", { type: "button", onclick: function () { document.getElementById("import-file").click(); } }, "Importieren"),
        h("button.btn.sm.ghost", { type: "button", onclick: function () { if (window.confirm("Alle lokalen Änderungen verwerfen und Beispieldaten laden?")) ctx.store.reset().then(function (d) { ctx.db = d; ctx.dirty = false; location.hash = "#/"; renderUserBox(); ctx.rerender(); PMO.toast("Beispieldaten geladen", "ok"); }); } }, "Zurücksetzen"),
        fileIn)));
  }

  /* „Ansicht als“: die Oberfläche verhält sich wie für die gewählte Person (nur Vorschau, kein Schutz) */
  function renderUserBox() {
    var box = document.getElementById("user-box");
    box.textContent = "";
    var sel = h("select", { id: "ansicht-als", onchange: function () {
      var old = ctx.store.ansicht;
      if (ctx.dirty && !window.confirm("Es gibt ungespeicherte Änderungen. Verwerfen?")) { sel.value = old; return; }
      ctx.dirty = false;
      ctx.db = ctx.store.setAnsicht(sel.value);
      PMO.toast(sel.value ? "Ansicht als " + sel.options[sel.selectedIndex].text : "Demo: alle Rechte", "ok");
      var r = parseHash();
      if (!erlaubt(r, ctx.db) || r.name === "start") { var sh = startHash(ctx.db); if (location.hash !== sh) { history.replaceState(null, "", sh); } }
      ctx.rerender();
    } }, h("option", { value: "" }, "Demo: alle Rechte"));
    ((ctx.store.full && ctx.store.full.personen) || []).forEach(function (p) {
      sel.appendChild(h("option", { value: p.kennung, selected: p.kennung === ctx.store.ansicht }, p.titel + " (" + PMO.rolleName(p.rolle) + ")"));
    });
    sel.value = ctx.store.ansicht;
    box.appendChild(h("label", { for: "ansicht-als", class: "small" }, "Ansicht als"));
    box.appendChild(sel);
  }
  ctx.renderUserBox = renderUserBox;

  function boot() {
    ctx.store = new PMO.BrowserStore(window.PMO_EMBED);
    var saved = ""; try { saved = localStorage.getItem("qbr-user") || ""; } catch (e) { /* ignorieren */ }
    ctx.userInput = h("input", { id: "user-name", type: "text", value: saved, placeholder: "Name", maxlength: 60, onchange: function (ev) { try { localStorage.setItem("qbr-user", ev.target.value.trim()); } catch (e) { /* ignorieren */ } } });
    ctx.store.load().then(function (d) {
      ctx.db = d;
      buildFooter(); renderUserBox();
      lastHash = location.hash;
      render(false);
    }).catch(function (e) {
      document.getElementById("main").appendChild(PMO.empty("Die Daten konnten nicht geladen werden.", String(e.message || e), h("button.btn", { type: "button", onclick: function () { location.reload(); } }, "Neu laden")));
    });
    /* Anderer Tab hat gespeichert: lesen und anzeigen, ungespeicherte Eingaben hier nicht überschreiben */
    window.addEventListener("storage", function (e) {
      if (!ctx.store || e.key !== ctx.store.key) return;
      if (ctx.dirty) { PMO.toast("In einem anderen Tab wurde gespeichert. Bitte diesen Eintrag verwerfen und neu laden, sonst gibt es einen Versionskonflikt.", "err"); return; }
      var d = ctx.store.refresh();
      if (d) { ctx.db = d; renderUserBox(); ctx.rerender(); if (!document.body.classList.contains("pur")) PMO.toast("In einem anderen Tab geändert, Daten neu geladen.", "ok"); }
    });
  }
  PMO.ctx = ctx;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
