/* Rahmen: Start, Router, Kopfzeile, Fußzeile mit Datenfunktionen */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;
  var ctx = { store: null, db: null, route: null, userInput: null };
  var TABS = [["uebersicht", "Übersicht"], ["initiativen", "Initiativen"], ["projektplan", "Projektplan"], ["entscheidungen", "Entscheidungen"]];
  var lastHash = "";

  /* Speicherstatus in der Kopfzeile: ungespeicherte Eingaben sichtbar machen */
  var dirty = false;
  Object.defineProperty(ctx, "dirty", { get: function () { return dirty; }, set: function (v) { dirty = !!v; var e = document.getElementById("save-state"); if (e) { e.textContent = dirty ? "Ungespeicherte Änderungen" : (ctx.store && ctx.store.mode === "demo" ? "Im Browser gespeichert" : "Zentral gespeichert"); e.className = "small save-state" + (dirty ? " unsaved" : ""); } } });

  ctx.user = function () {
    if (ctx.db && ctx.db.benutzer) return ctx.db.benutzer;
    var v = ctx.userInput ? ctx.userInput.value.trim() : "";
    return v || (ctx.store && ctx.store.mode === "demo" ? "unbekannt" : "Demo-Nutzer");
  };

  function parseHash() {
    var raw = (location.hash || "#/uebersicht").slice(2), qi = raw.indexOf("?"), path = qi < 0 ? raw : raw.slice(0, qi), q = {};
    if (qi >= 0) raw.slice(qi + 1).split("&").forEach(function (p) { var kv = p.split("="); q[kv[0]] = decodeURIComponent(kv[1] || ""); });
    var seg = path.split("/");
    return { name: seg[0] || "uebersicht", id: seg[1] || null, tab: seg[2] || "", sub: seg[3] || "", query: q };
  }

  function renderTabs(active) {
    var nav = document.getElementById("tabs");
    nav.textContent = "";
    var tabs = TABS.concat(ctx.db && PMO.istPmo(ctx.db) ? [["berechtigungen", "Berechtigungen"]] : []);
    tabs.forEach(function (t) {
      var on = t[0] === active || (active === "initiative" && t[0] === "initiativen");
      var a = h("a.tab", { href: "#/" + t[0], "aria-current": on ? "page" : false }, t[1]);
      nav.appendChild(a);
    });
  }

  /* Ohne Recht zum Ändern: Formulare und Änderungsknöpfe ausblenden. Geschützt ist es im Server, das hier ist nur Komfort. */
  var WRITE = /anlegen|importieren|bearbeiten|löschen|speichern|zuordnen|schreiben|ändern|entfernen|Stammdaten|weitere Monate/i;
  function leseModus(main, r) {
    var db = ctx.db, ro = false, why = "";
    if (r.name === "initiative" && r.id) { ro = r.id === "neu" ? !PMO.istPmo(db) : !PMO.darfPflegen(db, r.id); why = r.id === "neu" ? "Neue Initiativen legt nur das PMO an." : "Sie dürfen diese Initiative nur lesen."; }
    else if (r.name === "initiativen" && !PMO.istPmo(db)) { Array.prototype.forEach.call(main.querySelectorAll("a.btn"), function (b) { if (WRITE.test(b.textContent)) b.remove(); }); return; }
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
    var r = ctx.route = parseHash();
    var main = document.getElementById("main");
    main.textContent = "";
    renderTabs(r.name);
    main.appendChild(h("p.print-only.small", (((ctx.db.stammwerte && ctx.db.stammwerte.titel) || "APKV | QPR 2027") + ", Ausdruck vom ") + PMO.formatTermin(PMO.dayKey(PMO.today())) + (ctx.db && ctx.db.initiativen ? "" : "")));
    try {
      if (r.name === "uebersicht") PMO.viewUebersicht(main, ctx);
      else if (r.name === "initiativen") PMO.viewInitiativen(main, ctx);
      else if (r.name === "initiative") PMO.viewInitiative(main, ctx, r);
      else if (r.name === "projektplan") PMO.viewProjektplan(main, ctx);
      else if (r.name === "entscheidungen") PMO.viewEntscheidungen(main, ctx);
      else if (r.name === "berechtigungen" && PMO.istPmo(ctx.db)) PMO.viewBerechtigungen(main, ctx);
      else if (r.name === "vosi" && PMO.istPmo(ctx.db)) PMO.viewVosi(main, ctx);
      else main.appendChild(PMO.empty("Seite nicht gefunden.", "", h("a.btn", { href: "#/uebersicht" }, "Zur Übersicht")));
    } catch (e) {
      main.appendChild(PMO.empty("Die Ansicht konnte nicht aufgebaut werden.", String(e && e.message || e)));
      if (window.console) console.error(e);
    }
    leseModus(main, r);
    var titel = (ctx.db.stammwerte && ctx.db.stammwerte.titel) || "APKV | QPR 2027";
    document.title = titel;
    var bt = document.getElementById("brand-t"); if (bt) bt.textContent = titel;
    var stand = document.getElementById("stand");
    var latest = ctx.db.initiativen.concat(ctx.db.meilensteine).map(function (x) { return x.geaendertAm || ""; }).sort().pop();
    var ich = PMO.ich(ctx.db);
    stand.textContent = (latest ? "Datenstand " + latest.slice(0, 10) : "") + (ich.demo ? " · Demo: alle Rechte" : " · " + ich.kennung + " (" + PMO.rolleName(ich.rolle) + (ich.rolle !== "pmo" && ich.budgetSicht ? ", mit Budgetsicht" : "") + ")");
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
    PMO.resetVosiView && PMO.resetVosiView();
    render(true);
  });
  window.addEventListener("beforeunload", function (e) { if (ctx.dirty) { e.preventDefault(); e.returnValue = ""; } });

  function download(name, text) {
    var url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    var a = h("a", { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function buildFooter() {
    var f = document.getElementById("footer");
    f.textContent = "";
    var demo = ctx.store.mode === "demo";
    var fileIn = h("input", { type: "file", accept: "application/json,.json", hidden: true, id: "import-file", "aria-label": "JSON-Datei zum Importieren wählen", onchange: function () {
      var file = fileIn.files[0]; if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        if (!window.confirm("Alle aktuellen Daten durch den Inhalt der Datei „" + file.name + "“ ersetzen? Das lässt sich nicht rückgängig machen.")) return;
        ctx.store.importJson(String(rd.result)).then(function (d) { ctx.db = d; ctx.dirty = false; location.hash = "#/uebersicht"; PMO.toast("Daten importiert", "ok"); ctx.rerender(); renderUserBox(); }).catch(function (e) { PMO.toast(e.message, "err"); });
      };
      rd.readAsText(file); fileIn.value = "";
    } });
    f.appendChild(h("div.foot-in",
      h("span.small", demo ? "Vorschau-Fassung mit fiktiven Daten: Änderungen liegen nur in diesem Browser. Mit „Exportieren“ sichern, mit „Importieren“ wiederherstellen." : "Zentral gespeichert. Änderungen sind für alle sichtbar."),
      h("span.foot-act",
        demo ? [h("label", { for: "user-name", class: "small" }, "Bearbeiter:in"), ctx.userInput] : null,
        h("button.btn.sm.ghost", { type: "button", onclick: function () { download("pmo-daten-" + PMO.dayKey(PMO.today()) + ".json", ctx.store.exportJson()); } }, "Exportieren"),
        demo ? h("button.btn.sm.ghost", { type: "button", onclick: function () { document.getElementById("import-file").click(); } }, "Importieren") : null,
        demo ? h("button.btn.sm.ghost", { type: "button", onclick: function () { if (window.confirm("Alle lokalen Änderungen verwerfen und Beispieldaten laden?")) ctx.store.reset().then(function (d) { ctx.db = d; ctx.dirty = false; location.hash = "#/uebersicht"; ctx.rerender(); renderUserBox(); PMO.toast("Beispieldaten geladen", "ok"); }); } }, "Zurücksetzen") : null,
        fileIn)));
  }

  /* „Ansicht als“ (nur Vorschau, kein Schutz): die Oberfläche verhält sich wie für die gewählte Person */
  function renderUserBox() {
    var box = document.getElementById("user-box");
    box.textContent = "";
    box.appendChild(h("span#save-state", { class: "small save-state" }, ctx.dirty ? "Ungespeicherte Änderungen" : "Im Browser gespeichert"));
    if (ctx.store.mode !== "demo") return;
    var sel = h("select", { id: "ansicht-als", onchange: function () {
      var old = ctx.store.ansicht;
      if (ctx.dirty && !window.confirm("Es gibt ungespeicherte Änderungen. Verwerfen?")) { sel.value = old; return; }
      ctx.dirty = false;
      ctx.db = ctx.store.setAnsicht(sel.value);
      if (parseHash().name === "berechtigungen" && !PMO.istPmo(ctx.db)) location.hash = "#/uebersicht";
      PMO.toast(sel.value ? "Ansicht als " + sel.options[sel.selectedIndex].text : "Demo: alle Rechte", "ok");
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
    var embed = window.PMO_EMBED;
    ctx.store = embed ? new PMO.BrowserStore(embed) : new PMO.ApiStore();
    var saved = ""; try { saved = localStorage.getItem("pmo-user") || ""; } catch (e) { /* ignorieren */ }
    ctx.userInput = h("input", { id: "user-name", type: "text", value: saved, placeholder: "Name", maxlength: 60, onchange: function (ev) { try { localStorage.setItem("pmo-user", ev.target.value.trim()); } catch (e) { /* ignorieren */ } } });
    ctx.store.load().then(function (d) {
      ctx.db = d;
      buildFooter();
      renderUserBox();
      if (d.benutzer) { var ub = document.getElementById("user-box"); ub.appendChild(h("span.small", "Angemeldet: " + d.benutzer)); }
      if (!location.hash) history.replaceState(null, "", "#/uebersicht");
      lastHash = location.hash;
      render(false);
    }).catch(function (e) {
      document.getElementById("main").appendChild(PMO.empty("Die Daten konnten nicht geladen werden.", String(e.message || e), h("button.btn", { type: "button", onclick: function () { location.reload(); } }, "Erneut versuchen")));
    });
    /* Zweiter Tab hat gespeichert: lesen und anzeigen, ungespeicherte Eingaben hier nicht überschreiben */
    window.addEventListener("storage", function (e) {
      if (!ctx.store || ctx.store.mode !== "demo" || e.key !== ctx.store.key) return;
      if (ctx.dirty) { PMO.toast("In einem anderen Tab wurde gespeichert. Bitte diesen Eintrag verwerfen und neu laden, sonst gibt es einen Versionskonflikt.", "err"); return; }
      var d = ctx.store.refresh();
      if (d) { ctx.db = d; renderUserBox(); ctx.rerender(); PMO.toast("In einem anderen Tab geändert, Daten neu geladen.", "ok"); }
    });
  }
  PMO.ctx = ctx;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
