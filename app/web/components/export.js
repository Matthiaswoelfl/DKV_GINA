/* Export (CSV für Excel), Druck und gespeicherte Sichten. Liest nur, pflegt nichts. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;

  /* CSV: Semikolon, Dezimalkomma, UTF-8 mit BOM (öffnet in deutschem Excel ohne Import-Assistent).
     Texte, die mit = + - @ beginnen, bekommen ein Hochkomma, damit Excel sie nicht als Formel ausführt. */
  function cell(v) {
    if (v === null || v === undefined) return "";
    if (typeof v === "number") return String(v).replace(".", ",");
    if (typeof v === "boolean") return v ? "ja" : "nein";
    var t = String(v);
    if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+([.,]\d+)?$/.test(t)) t = "'" + t;
    return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  PMO.csvText = function (header, rows) {
    return [header].concat(rows).map(function (r) { return r.map(cell).join(";"); }).join("\r\n") + "\r\n";
  };
  PMO.csvDownload = function (name, header, rows) {
    var blob = new Blob(["\uFEFF" + PMO.csvText(header, rows)], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = h("a", { href: url, download: name + "_" + PMO.dayKey(PMO.today()) + ".csv" });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    PMO.toast("Datei " + a.download + " erstellt", "ok");
  };
  PMO.csvButton = function (label, name, build) {
    return h("button.btn.ghost.no-print", { type: "button", "data-export": name, onclick: function () { var d = build(); PMO.csvDownload(name, d[0], d[1]); } }, label || "Als CSV exportieren");
  };
  PMO.printButton = function () {
    return h("button.btn.ghost.no-print", { type: "button", onclick: function () { window.print(); } }, "Drucken");
  };

  /* Gespeicherte Sicht (Filter) im Browser der Person, nicht zentral */
  var KEY = "pmo-dashboard-az-sicht";
  function all() { try { return JSON.parse(window.localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  PMO.sicht = {
    key: KEY,
    get: function (k, def) { var v = all()[k]; return v === undefined ? def : v; },
    set: function (k, v) { var a = all(); a[k] = v; try { window.localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* Speicher gesperrt */ } },
    clear: function () { try { window.localStorage.removeItem(KEY); } catch (e) { /* ignorieren */ } }
  };
})();
