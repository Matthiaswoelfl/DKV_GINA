/* Jira-Import (CSV) im Reiter Workstreams einer Initiative.
   Ablauf: Datei wählen, Spalten zuordnen, Epic/Label und Status zuordnen, Vorschau, erst nach Bestätigung schreiben.
   Der Jira-Schlüssel ist der Abgleichsschlüssel: ein zweiter Import aktualisiert, es entstehen keine Dubletten.
   Importierte Aufgaben haben quelle "jira" und sind in der Oberfläche schreibgeschützt (Jira bleibt führend). */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, fail = PMO.fail;
  var KEY = "pmo-dashboard-az-jira";
  var state = null;     // null = geschlossen, sonst { csv, datei, namen, basis, wsMap, statusMap }

  var FELDER = [["key", "Schlüssel (Jira-Key)", true], ["summary", "Zusammenfassung", true], ["status", "Status", false], ["assignee", "Zuständig", false], ["due", "Fälligkeit", false], ["group", "Epic bzw. Label", false]];
  var STATUS = [["offen", "Offen"], ["in-arbeit", "In Arbeit"], ["blockiert", "Blockiert"], ["erledigt", "Erledigt"]];

  function load() { try { return JSON.parse(window.localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(o) { try { window.localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* Speicher gesperrt: Zuordnung wird nicht gemerkt */ } }

  PMO.resetJiraImport = function () { state = null; };
  PMO.jiraImportOpen = function () { return !!state; };
  PMO.jiraImportStart = function () { state = { csv: null, datei: "", namen: {}, basis: load().basis || "", wsMap: {}, statusMap: {} }; };

  function spaltenIndex(namen, header) {
    var sp = {};
    FELDER.forEach(function (f) { sp[f[0]] = namen[f[0]] ? header.indexOf(namen[f[0]]) : -1; });
    return sp;
  }
  function distinct(csv, idx) {
    var seen = {}, out = [];
    if (idx < 0) return out;
    csv.rows.forEach(function (r) { var v = String(r[idx] === undefined ? "" : r[idx]).trim(); if (!seen[v]) { seen[v] = true; out.push(v); } });
    return out.sort();
  }

  /* Nach dem Einlesen: gemerkte Zuordnung anwenden, sonst Spalten raten */
  function adopt(text, name, ini) {
    var csv = PMO.parseCsv(text), saved = load();
    if (!csv.header.length || !csv.rows.length) throw new Error("Die Datei enthält keine Zeilen.");
    var guess = PMO.jiraSpalten(csv.header), namen = {};
    FELDER.forEach(function (f) {
      var k = f[0], mem = saved.namen && saved.namen[k];
      namen[k] = mem && csv.header.indexOf(mem) >= 0 ? mem : (guess[k] >= 0 ? csv.header[guess[k]] : "");
    });
    state.csv = csv; state.datei = name; state.namen = namen;
    var sp = spaltenIndex(namen, csv.header);
    var memWs = (saved.wsMap && saved.wsMap[ini.id]) || {}, memSt = saved.statusMap || {};
    state.wsMap = {}; state.statusMap = {};
    distinct(csv, sp.group).forEach(function (g) { state.wsMap[g] = memWs[g] || ""; });
    distinct(csv, sp.status).forEach(function (s) { state.statusMap[s] = memSt[s] || PMO.jiraStatusRaten(s); });
  }

  function rebuildMaps(ini) {
    var sp = spaltenIndex(state.namen, state.csv.header), oldWs = state.wsMap, oldSt = state.statusMap;
    state.wsMap = {}; state.statusMap = {};
    distinct(state.csv, sp.group).forEach(function (g) { state.wsMap[g] = oldWs[g] || ""; });
    distinct(state.csv, sp.status).forEach(function (s) { state.statusMap[s] = oldSt[s] || PMO.jiraStatusRaten(s); });
  }

  function remember(ini) {
    var saved = load();
    saved.namen = state.namen; saved.basis = state.basis;
    saved.wsMap = saved.wsMap || {}; saved.wsMap[ini.id] = state.wsMap;
    saved.statusMap = Object.assign(saved.statusMap || {}, state.statusMap);
    save(saved);
  }

  function select(id, label, options, value, onchange) {
    var s = h("select", { id: id, onchange: function () { onchange(s.value); } });
    options.forEach(function (o) { s.appendChild(h("option", { value: o[0], selected: String(o[0]) === String(value) }, o[1])); });
    return h("div.field", h("label", { for: id }, label), s);
  }

  var ART = { neu: "Neu", geaendert: "Geändert", unveraendert: "Unverändert", nicht: "Nicht zuordenbar" };
  var FELD_NAME = { workstreamId: "Workstream", titel: "Titel", jiraUrl: "Jira-Adresse", status: "Status", verantwortlich: "Zuständig", faellig: "Fälligkeit", quelle: "Quelle" };

  function panel(db, ini, cfg, ctx) {
    var wss = PMO.workstreamsOf(db, ini.id);
    function again() {
      var focusId = document.activeElement && document.activeElement.id;
      box.replaceWith(panel(db, ini, cfg, ctx));
      var f = focusId && document.getElementById(focusId); if (f) f.focus();
    }
    var box;
    box = h("section.card.jira-import", { "aria-labelledby": "jira-h" }, h("h3#jira-h", "Jira-CSV importieren"),
      h("p.muted.small", "Exportieren Sie in Jira die Vorgänge als CSV und wählen Sie die Datei hier aus. Es wird erst geschrieben, wenn Sie die Vorschau bestätigen. Importierte Aufgaben sind danach schreibgeschützt, Jira bleibt führend."));
    var file = h("input", { id: "jira-file", type: "file", accept: ".csv,text/csv", onchange: function () {
      var f = file.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try { adopt(String(rd.result), f.name, ini); again(); }
        catch (e) { PMO.toast(e.message || "Die Datei konnte nicht gelesen werden.", "err"); }
      };
      rd.readAsText(f, "utf-8");
    } });
    box.appendChild(h("div.field", h("label", { for: "jira-file" }, "1. Jira-CSV-Datei wählen"), file, state.datei ? h("p.hint", "Gelesen: " + state.datei + " (" + state.csv.rows.length + " Zeilen)") : null));

    if (state.csv) {
      var header = state.csv.header;
      var spOpts = [["", "(nicht verwenden)"]].concat(header.map(function (x) { return [x, x]; }));
      var sp = h("fieldset.checks", h("legend", "2. Spalten zuordnen"), h("div.grid", FELDER.map(function (f) {
        return select("jira-sp-" + f[0], f[1] + (f[2] ? " *" : ""), spOpts, state.namen[f[0]], function (v) { state.namen[f[0]] = v; rebuildMaps(ini); again(); });
      })));
      box.appendChild(sp);
      box.appendChild(h("div.field", h("label", { for: "jira-basis" }, "Jira-Basisadresse für die Links"),
        h("input", { id: "jira-basis", type: "text", value: state.basis, maxlength: 200, placeholder: "https://jira.example.com/browse", onchange: function (ev) { state.basis = ev.target.value.trim(); again(); } }),
        h("p.hint", "Nur https://. Der Link entsteht aus Basisadresse und Schlüssel. Leer: Aufgaben ohne Link.")));
      var idx = spaltenIndex(state.namen, header);
      var okCols = idx.key >= 0 && idx.summary >= 0;
      if (!okCols) box.appendChild(h("p.err-c.small", { role: "alert" }, "Bitte mindestens die Spalten für Schlüssel und Zusammenfassung zuordnen."));
      else {
        var wsOpts = [["", "(nicht zuordnen)"]].concat(wss.map(function (w) { return [w.id, w.titel]; }));
        var gkeys = Object.keys(state.wsMap);
        if (idx.group >= 0) box.appendChild(h("fieldset.checks", h("legend", "3. Epic bzw. Label → Workstream"), h("div.grid", gkeys.map(function (g, n) {
          return select("jira-ws-" + n, g || "(ohne Epic/Label)", wsOpts, state.wsMap[g], function (v) { state.wsMap[g] = v; again(); });
        })), wss.length ? null : h("p.small.muted", "Diese Initiative hat noch keinen Workstream. Legen Sie zuerst einen an.")));
        else box.appendChild(h("p.small.muted", "Ohne Epic-/Label-Spalte werden nur Aufgaben aktualisiert, die schon einem Workstream zugeordnet sind. Neue Aufgaben brauchen eine Zuordnung."));
        if (idx.status >= 0) box.appendChild(h("fieldset.checks", h("legend", "4. Jira-Status → Status im Dashboard"), h("div.grid", Object.keys(state.statusMap).map(function (s, n) {
          return select("jira-st-" + n, s || "(ohne Status)", STATUS, state.statusMap[s], function (v) { state.statusMap[s] = v; again(); });
        }))));

        var vor = PMO.jiraVorschau(state.csv, { db: db, ini: ini, spalten: idx, wsMap: state.wsMap, statusMap: state.statusMap, basis: state.basis, stammwerte: cfg });
        var n = { neu: 0, geaendert: 0, unveraendert: 0, nicht: 0 };
        vor.forEach(function (v) { n[v.art]++; });
        box.appendChild(h("h4#jira-vh", "5. Vorschau"));
        box.appendChild(h("p.jira-count", { role: "status" }, n.neu + " neu · " + n.geaendert + " geändert · " + n.unveraendert + " unverändert · " + n.nicht + " nicht zuordenbar"));
        box.appendChild(h("div.tablecard", h("table.tbl", { "aria-labelledby": "jira-vh" },
          h("thead", h("tr", ["Zeile", "Schlüssel", "Zusammenfassung", "Ergebnis", "Hinweis"].map(function (t) { return h("th", { scope: "col" }, t); }))),
          h("tbody", vor.map(function (v) {
            return h("tr", h("td", v.zeile), h("td", v.key || "–"), h("td", v.titel || "–"), h("td", h("strong", ART[v.art])),
              h("td.small", v.art === "nicht" ? v.grund : v.art === "geaendert" ? v.felder.map(function (f) { return FELD_NAME[f] || f; }).join(", ") : ""));
          })))));
        var todo = n.neu + n.geaendert;
        box.appendChild(h("div.actions",
          h("button.btn", { type: "button", id: "jira-go", disabled: todo ? false : true, onclick: function () {
            if (!window.confirm(n.neu + " Aufgaben neu anlegen und " + n.geaendert + " aktualisieren?")) return;
            var recs = vor.filter(function (v) { return v.art === "neu" || v.art === "geaendert"; }).map(function (v) { return v.alt ? Object.assign({}, v.alt, v.rec) : v.rec; });
            ctx.store.upsertMany("aufgaben", recs, ctx.user(), { jira: true }).then(function () {
              remember(ini); state = null; ctx.dirty = false;
              PMO.toast("Jira-Import: " + n.neu + " neu, " + n.geaendert + " aktualisiert" + (n.nicht ? ", " + n.nicht + " nicht übernommen" : ""), "ok");
              ctx.rerender();
            }).catch(function (e) { fail(e, ctx); });
          } }, "Import übernehmen" + (todo ? " (" + todo + ")" : "")),
          h("button.btn.ghost", { type: "button", onclick: function () { state = null; ctx.dirty = false; ctx.rerender(); } }, "Abbrechen")));
        if (!todo) box.appendChild(h("p.small.muted", "Es gibt nichts zu übernehmen. Ordnen Sie Epics oder Labels einem Workstream zu."));
      }
    } else {
      box.appendChild(h("div.actions", h("button.btn.ghost", { type: "button", onclick: function () { state = null; ctx.dirty = false; ctx.rerender(); } }, "Abbrechen")));
    }
    return box;
  }

  PMO.jiraImportPanel = function (db, ini, cfg, ctx) { return panel(db, ini, cfg, ctx); };
})();
