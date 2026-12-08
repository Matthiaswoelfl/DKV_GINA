/* Wiederverwendbare Bausteine. Alles per DOM-API (kein innerHTML), damit die CSP streng bleiben kann. */
(function () {
  "use strict";
  var PMO = (window.PMO = window.PMO || {});
  var SVGNS = "http://www.w3.org/2000/svg";

  /* h("div.card", {onclick: fn, "aria-label": "x"}, kind1, "text", ...) */
  function h(spec, attrs) {
    var parts = spec.split("."), tag = parts[0] || "div", el = document.createElement(tag), i;
    if (parts.length > 1) el.className = parts.slice(1).join(" ");
    var start = 1;
    if (attrs && typeof attrs === "object" && !attrs.nodeType && !Array.isArray(attrs)) {
      start = 2;
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === false || v === null || v === undefined) return;
        if (k.slice(0, 2) === "on" && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (k === "value") el.value = v;
        else if (k === "checked") el.checked = !!v;
        else if (k === "selected") el.selected = !!v;
        else if (k === "class") el.className += (el.className ? " " : "") + v;
        else if (k === "style" && typeof v === "object") Object.keys(v).forEach(function (p) { el.style.setProperty(p, v[p]); });
        else el.setAttribute(k, v === true ? "" : v);
      });
    }
    for (i = start; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { append(el, x); });
    else if (c.nodeType) el.appendChild(c);
    else el.appendChild(document.createTextNode(String(c)));
  }
  function svg(tag, attrs) {
    var el = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) el.appendChild(arguments[i]);
    return el;
  }
  PMO.h = h; PMO.svg = svg;

  /* Status-Pille: Farbe plus Symbol plus Text (nicht nur Farbe) */
  var STATUS_CLASS = { "im-plan": "ok", beobachten: "warn", kritisch: "err" };
  var STATUS_ICON = { "im-plan": "●", beobachten: "▲", kritisch: "■" };
  PMO.statusPill = function (cfg, id) {
    return h("span.pill." + (STATUS_CLASS[id] || ""), h("span", { "aria-hidden": "true" }, STATUS_ICON[id] || "○"), PMO.statusName(cfg, id));
  };

  /* Fortschrittsring Phase x/6 */
  PMO.ring = function (phase, total) {
    var r = 15, c = 2 * Math.PI * r, frac = Math.max(0, Math.min(1, phase / total));
    var s = svg("svg", { viewBox: "0 0 40 40", width: "44", height: "44", role: "img", "aria-label": "Phase " + phase + " von " + total },
      svg("circle", { cx: 20, cy: 20, r: r, fill: "none", stroke: "#DFEFF2", "stroke-width": 5 }),
      svg("circle", { cx: 20, cy: 20, r: r, fill: "none", stroke: "#003781", "stroke-width": 5, "stroke-linecap": "round", "stroke-dasharray": (c * frac).toFixed(1) + " " + c.toFixed(1), transform: "rotate(-90 20 20)" }),
      (function () { var t = svg("text", { x: 20, y: 24, "text-anchor": "middle", "font-size": "11", "font-weight": "700", fill: "#122B54" }); t.textContent = phase + "/" + total; return t; })()
    );
    return h("span.ring", s);
  };

  /* Meilenstein-Zeichen: Form trägt die Bedeutung (Raute = Management, Kreis = sonstige), Farbe den Zustand */
  PMO.msMark = function (m) {
    var over = PMO.isOverdue(m);
    var cls = "mk " + (m.managementRelevant ? "mgmt " : "") + (m.status === "erreicht" ? "done" : over ? "over" : "open");
    return h("span." + cls.split(" ").join("."), { "aria-hidden": "true" });
  };
  PMO.msStateText = function (m) {
    if (m.status === "erreicht") return "erreicht";
    return PMO.isOverdue(m) ? "überfällig" : "offen";
  };

  PMO.empty = function (title, text, action) {
    return h("div.empty", h("p.empty-t", title), text ? h("p.muted", text) : null, action || null);
  };

  /* Meldungen */
  var toastTimer;
  PMO.toast = function (text, kind) {
    var box = document.getElementById("toast");
    box.className = "toast " + (kind || "ok");
    box.textContent = text;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.hidden = true; }, kind === "err" ? 8000 : 3500);
  };

  /* Formularfeld mit Beschriftung und Fehlertext */
  PMO.field = function (id, label, control, opt) {
    opt = opt || {};
    var err = h("p.err-t", { id: id + "-err", role: "alert" });
    control.id = id;
    control.setAttribute("aria-describedby", id + "-err");
    var wrap = h("div.field" + (opt.wide ? ".wide" : ""),
      h("label", { for: id }, label, opt.required ? h("span.req", { "aria-hidden": "true" }, " *") : null),
      control, opt.hint ? h("p.hint", opt.hint) : null, err);
    return wrap;
  };
  PMO.showErrors = function (form, errors) {
    Array.prototype.forEach.call(form.querySelectorAll(".field"), function (f) {
      var ctl = f.querySelector("input,select,textarea");
      var key = ctl && ctl.getAttribute("data-key");
      var msg = key && errors[key];
      f.classList.toggle("has-err", !!msg);
      if (ctl) ctl.setAttribute("aria-invalid", msg ? "true" : "false");
      var e = f.querySelector(".err-t"); if (e) e.textContent = msg || "";
    });
    var first = form.querySelector(".has-err input,.has-err select,.has-err textarea");
    if (first) first.focus();
  };
  PMO.input = function (key, value, attrs) {
    return h("input", Object.assign({ type: "text", "data-key": key, value: value === undefined || value === null ? "" : value }, attrs || {}));
  };
  PMO.textarea = function (key, value, rows) {
    var t = h("textarea", { "data-key": key, rows: rows || 3 }); t.value = value || ""; return t;
  };
  PMO.select = function (key, options, value) {
    var s = h("select", { "data-key": key });
    options.forEach(function (o) { s.appendChild(h("option", { value: o.value, selected: String(o.value) === String(value) }, o.label)); });
    return s;
  };

  /* Werte eines Formulars einsammeln (Felder mit data-key) */
  PMO.collect = function (form) {
    var v = {};
    Array.prototype.forEach.call(form.querySelectorAll("[data-key]"), function (el) {
      v[el.getAttribute("data-key")] = el.type === "checkbox" ? el.checked : el.value;
    });
    return v;
  };
  PMO.fail = function (e, ctx) {
    if (e instanceof PMO.ConflictError) { PMO.toast(e.message, "err"); ctx.reload(); }
    else PMO.toast(e.message || "Speichern fehlgeschlagen.", "err");
  };
  PMO.guard = function (ctx, fn) {
    if (ctx.dirty && !window.confirm("Es gibt ungespeicherte Änderungen. Verwerfen?")) return;
    ctx.dirty = false; fn();
  };

  /* Fortschrittsbalken; pct = null → "–" */
  PMO.progressBar = function (pct, label, soll) {
    var has = pct !== null && pct !== undefined;
    var fill = h("span.pb-fill"); fill.style.setProperty("width", (has ? pct : 0) + "%");
    var hasSoll = soll !== null && soll !== undefined;
    var tick = hasSoll ? h("span.pb-soll", { title: "Soll " + soll + " %" }) : null;
    if (tick) tick.style.setProperty("left", soll + "%");
    return h("span.pb", { role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": has ? pct : false, "aria-valuetext": has ? pct + " % Ist" + (hasSoll ? ", Soll " + soll + " %" : "") : false, "aria-label": label || "Fortschritt" },
      h("span.pb-track", fill, tick), h("span.pb-t", has ? pct + " %" : "–"));
  };
  /* Ampel mit Beschriftung: Farbe plus Symbol plus Text */
  PMO.ampel = function (cfg, dim, id, hidden) {
    if (hidden) return h("span.amp", h("span.amp-d", dim), h("span.muted.small", "nicht sichtbar"));
    return h("span.amp", h("span.amp-d", dim), id ? PMO.statusPill(cfg, id) : h("span.muted.small", "–"));
  };


  var TASK_ICON = { offen: "○", "in-arbeit": "◐", blockiert: "■", erledigt: "✓" };
  var TASK_CLASS = { offen: "", "in-arbeit": "blue", blockiert: "err", erledigt: "ok" };
  PMO.taskPill = function (cfg, id) {
    var s = cfg.aufgabenStatus.filter(function (x) { return x.id === id; })[0];
    return h("span.pill." + (TASK_CLASS[id] || "g"), h("span", { "aria-hidden": "true" }, TASK_ICON[id] || "○"), s ? s.name : id);
  };

  /* Brotkrumen: [["Text", "#/ziel"], ..., ["Aktuell"]] */
  PMO.crumbs = function (items) {
    return h("nav.crumbs", { "aria-label": "Brotkrumen" }, h("ol", items.map(function (it, i) {
      var last = i === items.length - 1;
      return h("li", last ? h("span", { "aria-current": "page" }, it[0]) : h("a", { href: it[1] }, it[0]));
    })));
  };

  /* Jira-Link nur bei https-Adresse */
  PMO.jiraLink = function (a) {
    if (!a.jiraKey) return h("span.muted", "–");
    if (a.jiraUrl && /^https:\/\//.test(a.jiraUrl)) return h("a", { href: a.jiraUrl, target: "_blank", rel: "noopener noreferrer" }, a.jiraKey, h("span.sr-only", " (öffnet Jira in neuem Tab)"));
    return h("span", a.jiraKey);
  };
})();
