/* Gantt-Baustein: zeichnet Zeilen mit Balken und Markern auf einer Monatsachse. Pflegt nichts, rechnet nur Positionen. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;
  var DAY = 864e5;
  var MONTH_PX = 84;

  function dayIdx(from, d) { return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - from) / DAY); }
  function px(el, k, v) { el.style.setProperty(k, v); return el; }

  /* opts: { fromKey:"YYYY-MM", months:n, rows:[row], label }
     row:  { level, label, sub, href, pill (Element), pct, toggle:{open,fn}, bar:{start,end,pct,cls,text}, marks:[{date,href,node,text,cls}] } */
  PMO.gantt = function (opts) {
    var p = opts.fromKey.split("-");
    var from = new Date(+p[0], +p[1] - 1, 1);
    var to = new Date(from.getFullYear(), from.getMonth() + opts.months, 0);
    var total = dayIdx(from, to) + 1;
    function pos(d) { return dayIdx(from, d) / total * 100; }
    function clampPct(v) { return Math.max(0, Math.min(100, v)); }

    var nowKey = PMO.monthKey(PMO.today());
    var head = h("div.g-head", h("div.g-label.g-corner", opts.label || "Zeile"));
    var headTrack = h("div.g-track.g-months");
    for (var i = 0; i < opts.months; i++) {
      var key = PMO.addMonths(opts.fromKey, i);
      var a = new Date(+key.split("-")[0], +key.split("-")[1] - 1, 1);
      var b = new Date(a.getFullYear(), a.getMonth() + 1, 0);
      var cell = h("span.g-m" + (key === nowKey ? ".now" : ""), PMO.monthLabel(key));
      px(px(cell, "left", pos(a) + "%"), "width", (pos(b) - pos(a) + 100 / total) + "%");
      headTrack.appendChild(cell);
    }
    head.appendChild(headTrack);

    var rows = opts.rows.map(function (r) {
      var label = h("div.g-label", { "data-level": r.level || 0 });
      px(label, "padding-left", (0.5 + (r.level || 0) * 1.1) + "rem");
      if (r.toggle) {
        label.appendChild(h("button.g-tog", { type: "button", "aria-expanded": String(!!r.toggle.open), "aria-label": (r.toggle.open ? "Einklappen: " : "Ausklappen: ") + r.label, onclick: r.toggle.fn }, r.toggle.open ? "▾" : "▸"));
      } else label.appendChild(h("span.g-tog-s"));
      label.appendChild(h("span.g-lt", r.href ? h("a", { href: r.href }, r.label) : h("span", r.label), r.sub ? h("span.small.muted", r.sub) : null));
      if (r.pill) label.appendChild(r.pill);
      var track = h("div.g-track");
      if (r.bar) {
        var s = pos(r.bar.start), e = pos(r.bar.end) + 100 / total;
        if (e > 0 && s < 100) {
          var el = h(r.bar.href ? "a.g-bar" : "span.g-bar", { title: r.bar.text, "aria-label": r.bar.text, href: r.bar.href || false });
          el.className += " " + (r.bar.cls || "");
          px(px(el, "left", clampPct(s) + "%"), "width", Math.max(0.6, clampPct(e) - clampPct(s)) + "%");
          if (r.bar.pct !== null && r.bar.pct !== undefined) el.appendChild(px(h("span.g-fill"), "width", r.bar.pct + "%"));
          track.appendChild(el);
        }
      }
      (r.marks || []).forEach(function (m) {
        var x = pos(m.date);
        if (x < 0 || x > 100) return;
        var el = h(m.href ? "a.g-mk" : "span.g-mk", { href: m.href || false, title: m.text, "aria-label": m.text }, m.node);
        if (m.cls) el.className += " " + m.cls;
        track.appendChild(px(el, "left", x + "%"));
      });
      return h("div.g-row" + (r.cls ? "." + r.cls : ""), label, track);
    });

    var overlay = h("div.g-overlay", { "aria-hidden": "true" });
    for (var k = 0; k <= opts.months; k++) {
      var d0 = new Date(from.getFullYear(), from.getMonth() + k, 1);
      overlay.appendChild(px(h("span.g-line"), "left", (k === opts.months ? 100 : pos(d0)) + "%"));
    }
    (opts.vlines || []).forEach(function (v) {
      if (v.date < from || v.date > to) return;
      overlay.appendChild(px(h("span.g-vosi", { title: v.text }, h("span.g-vosi-l", v.label)), "left", pos(v.date) + "%"));
    });
    var t = PMO.today();
    if (t >= from && t <= to) {
      overlay.appendChild(px(h("span.g-today", h("span.g-today-l", "heute")), "left", pos(t) + "%"));
    }
    var body = h("div.g-body", overlay, rows);
    var inner = h("div.g-inner", head, body);
    px(inner, "min-width", "calc(18rem + " + opts.months * MONTH_PX + "px)");
    return h("div.gantt", { role: "region", "aria-label": opts.caption || "Plan", tabindex: "0" }, inner);
  };

  PMO.ganttLegend = function () {
    return h("p.legend.small.muted", { "aria-label": "Legende" },
      h("span.g-key.g-bar-k"), " Balken (Füllung = Fortschritt) ",
      h("span.mk.mgmt.open"), " Management-Meilenstein ", h("span.mk.open"), " sonstiger ", h("span.mk.done"), " erreicht ", h("span.mk.over"), " überfällig ",
      h("span.g-key.g-task-k"), " Aufgabe (Fälligkeit) ", h("span.g-key.g-today-k"), " heute ", h("span.g-key.g-vosi-k"), " VoSi-Termin");
  };
})();
