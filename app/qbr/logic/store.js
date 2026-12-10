/* Speicher-Schnittstelle mit zwei Varianten:
     BrowserStore – Demo: Daten im localStorage, Export/Import als JSON-Datei
     ApiStore     – Posit Connect: zentrale Speicherung über /api (app/server)
   Beide bieten dieselben Methoden. Gleichzeitige Änderungen werden über `version` je Datensatz erkannt. */
(function () {
  "use strict";
  var PMO = (window.PMO = window.PMO || {});

  function ConflictError(msg) { this.name = "ConflictError"; this.message = msg; }
  ConflictError.prototype = Object.create(Error.prototype);
  PMO.ConflictError = ConflictError;

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function nowIso() { return new Date().toISOString().replace(/\.\d+Z$/, "Z"); }
  function nextId(list, prefix) {
    var max = 0;
    list.forEach(function (x) { var n = parseInt(String(x.id).split("-")[1], 10); if (n > max) max = n; });
    return prefix + "-" + ("000" + (max + 1)).slice(-3);
  }
  function show(v) { return Array.isArray(v) ? v.join(", ") : v === undefined || v === null ? "" : typeof v === "object" ? (v.wert ? v.wert + ": " + (v.begruendung || "") : JSON.stringify(v)) : String(v); }

  var FIELDS = {
    rahmen: ["titel", "beschreibung", "jiraKey"],
    initiativen: ["titel", "rahmenId", "beschreibung", "ziel", "herkunft", "jiraKey", "einreichendeEinheit", "ausgangslage", "outcome", "outcomeZielwert", "outcomeZieldatum", "belege", "abhaengigkeitenText", "beitragTeams", "fragenVorstand", "planAufwandPT", "phase", "aktuellerStand", "fertigstellung", "spoke", "projektmanager", "statusOverride", "aktiv"],
    meilensteine: ["initiativeId", "workstreamId", "titel", "beschreibung", "termin", "phase", "status", "managementRelevant", "terminId"],
    workstreams: ["initiativeId", "titel", "einheit", "verantwortlich", "start", "ende", "status", "zugesagt", "tshirt", "fortschrittsmodus", "fortschrittManuell"],
    aufgaben: ["workstreamId", "titel", "jiraKey", "jiraUrl", "status", "verantwortlich", "faellig", "quelle"],
    confidence: ["epicId", "stichtag", "terminId", "wert", "erfasstAm"],
    budgets: ["initiativeId", "titel", "freigegeben", "prognoseManuell"],
    budgetwerte: ["initiativeId", "titel", "monat", "plan", "ist"],
    budgetapkv: ["jahr", "titel", "freigegeben", "monate"],
    personen: ["titel", "kennung", "rolle", "einheit", "rechteOverride", "budgetSicht"],
    kpis: ["titel", "art", "ebene", "einheit", "richtung", "zielwert", "zieltermin", "quelle", "beschreibung", "verantwortlicheEinheit", "aufUebersicht"],
    kpizuordnungen: ["initiativeId", "kpiId", "titel", "beitrag", "ausgangswert", "zielwert", "zieltermin"],
    kpiwerte: ["initiativeId", "kpiId", "titel", "monat", "wert"],
    statusberichte: ["initiativeId", "titel", "datum", "ampelZeit", "ampelBudget", "ampelRisiko", "ampelUmfang", "zusammenfassung", "naechsteSchritte", "verfasser"],
    entscheidungen: ["initiativeId", "titel", "benoetigtVon", "bis", "status", "ergebnis", "terminId"],
    termine: ["typ", "titel", "start", "ende", "quartal", "ort", "besprochen", "diskutieren", "steht", "vorhabenIds", "notiz", "durchgefuehrt"],
    sitzungen: ["terminId", "teilnehmer", "schwelle", "status", "aktuellesVorhabenId", "freigegebenAm", "freigegebenVon", "vorhabenIds", "schritt", "runde", "aufgedeckt", "kat", "einstimmig", "katBegruendung"],
    themen: ["terminId", "vorhabenId", "anlass", "quelle", "confidence", "aenderung", "vorschlag", "art", "vorstandNoetig", "pruefungZiel", "pruefungGrund", "minuten", "reihenfolge", "einheiten", "status", "ergebnis"],
    decisionlog: ["datum", "quelle", "terminId", "vorhabenId", "themaId", "art", "entscheidung", "begruendung", "umsetzendeEinheit", "frist", "watchlist", "status", "jiraRelevant"],
    dokumente: ["bezug", "art", "dateiname", "typ", "groesse", "blobKey", "hochgeladenAm", "hochgeladenVon"],
    stimmen: ["sitzungId", "vorhabenId", "platz", "runde", "wert"],
    bewertungen: ["vorhabenId", "sitzungId", "kategorie", "kategorieEinstimmig", "kategorieBegruendung", "runden", "durchschnitt", "demoBedarf", "demoTerminId", "rangUrsprung", "rangFinal", "rangBegruendung", "abgeschlossen"],
    ausgang: ["art", "betreff", "empfaenger", "inhalt", "bezug", "erzeugtDurch", "status", "freigegebenAm", "freigegebenVon"],
    abhaengigkeiten: ["initiativeId", "aufInitiativeId", "titel", "beschreibung", "kritisch"],
    risiken: ["initiativeId", "titel", "beschreibung", "kategorie", "wahrscheinlichkeit", "auswirkung", "massnahme", "verantwortlich", "frist", "status"]
  };
  var PREFIX = { rahmen: "RI", initiativen: "VH", meilensteine: "MS", workstreams: "EP", aufgaben: "AUF", confidence: "CW", risiken: "RIS", budgets: "BUD", budgetwerte: "BW", budgetapkv: "BA", kpis: "KPI", kpizuordnungen: "KZ", kpiwerte: "KW", personen: "PER", statusberichte: "SB", entscheidungen: "ENT", abhaengigkeiten: "ABH", termine: "TER", sitzungen: "BS", stimmen: "ST", themen: "TH", decisionlog: "DL", dokumente: "DOK", bewertungen: "BWT", ausgang: "AUS" };
  var LABEL = { rahmen: "Rahmen-Initiative", initiativen: "Vorhaben", meilensteine: "Meilenstein", workstreams: "Epic", aufgaben: "Aufgabe", confidence: "Confidence", risiken: "Risiko", budgets: "Budget", budgetwerte: "Budgetwert", budgetapkv: "Budget APKV", kpis: "KPI", kpizuordnungen: "KPI-Zuordnung", kpiwerte: "KPI-Messwert", personen: "Person", statusberichte: "Statusbericht", entscheidungen: "Entscheidung", abhaengigkeiten: "Abhängigkeit", termine: "Termin", stimmen: "Stimme", themen: "BWR-Thema", decisionlog: "Decision-Log-Eintrag", dokumente: "Dokument", sitzungen: "Bewertungssitzung", bewertungen: "Bewertung", ausgang: "Ausgangseintrag", einstellungen: "Einstellung", rollenrechte: "Rollenrecht" };
  var KINDS = Object.keys(FIELDS);
  function ensureKinds(db) { KINDS.forEach(function (k) { db[k] = db[k] || []; }); db.protokoll = db.protokoll || []; db.einstellungen = db.einstellungen || {}; db.rollenrechte = db.rollenrechte || {}; return db; }

  /* Gemeinsame Änderungslogik (spiegelt app/server/storage.py) */
  function applyUpsert(db, kind, obj, user) {
    var list = db[kind], idx = -1, i, rec, entries = [], ts = nowIso();
    if (obj.id) for (i = 0; i < list.length; i++) if (list[i].id === obj.id) idx = i;
    if (idx >= 0) {
      var old = list[idx];
      if (obj.version !== old.version)
        throw new ConflictError("Dieser Eintrag wurde zwischenzeitlich von " + (old.geaendertVon || "jemand anderem") + " geändert. Bitte neu laden.");
      rec = clone(old);
      if (kind === "initiativen" && obj.status !== old.status) { rec.statusVorher = old.status; rec.statusSeit = PMO.dayKey(PMO.today()); }   // Trend: wird nur hier gesetzt
      FIELDS[kind].forEach(function (f) {
        if (show(old[f]) !== show(obj[f])) entries.push({ zeit: ts, person: user, objekt: LABEL[kind] + " " + old.id, feld: f, alt: show(old[f]), neu: show(obj[f]) });
        rec[f] = obj[f];
      });
      rec.version = old.version + 1;
    } else {
      rec = clone(obj);
      rec.id = nextId(list, PREFIX[kind]);
      rec.version = 1;
      if (kind === "meilensteine" && !rec.terminBasis) rec.terminBasis = rec.termin;
      if (kind === "workstreams" && rec.zugesagt === undefined) rec.zugesagt = !((db.einstellungen || {}).commitmentDatum && PMO.heute() > db.einstellungen.commitmentDatum);   // neuer Scope nach dem Commitment
      entries.push({ zeit: ts, person: user, objekt: LABEL[kind] + " " + rec.id, feld: "(neu angelegt)", alt: "", neu: rec.titel });
    }
    rec.geaendertAm = ts;
    rec.geaendertVon = user;
    if (idx >= 0) list[idx] = rec; else list.push(rec);
    if (kind !== "stimmen") db.protokoll = (db.protokoll || []).concat(entries);   // Stimmen bleiben geheim
    return rec;
  }

  function applyDelete(db, kind, id, user) {
    var idx = -1;
    db[kind].forEach(function (x, i) { if (x.id === id) idx = i; });
    if (idx < 0) return;
    var rec = db[kind][idx], ts = nowIso(), log = [];
    db[kind].splice(idx, 1);
    if (kind === "stimmen") return;
    log.push({ zeit: ts, person: user, objekt: LABEL[kind] + " " + id, feld: "(gelöscht)", alt: rec.titel, neu: "" });
    if (kind === "kpizuordnungen") {   // Messwerte dieser Zuordnung mitlöschen
      db.kpiwerte = db.kpiwerte.filter(function (w) {
        if (w.initiativeId !== rec.initiativeId || w.kpiId !== rec.kpiId) return true;
        log.push({ zeit: ts, person: user, objekt: LABEL.kpiwerte + " " + w.id, feld: "(gelöscht)", alt: w.titel, neu: "mit KPI-Zuordnung " + id }); return false;
      });
    }
    if (kind === "workstreams") {   // Aufgaben mitlöschen, Meilensteine bleiben ohne Zuordnung
      db.aufgaben = db.aufgaben.filter(function (a) {
        if (a.workstreamId !== id) return true;
        log.push({ zeit: ts, person: user, objekt: LABEL.aufgaben + " " + a.id, feld: "(gelöscht)", alt: a.titel, neu: "mit Workstream " + id }); return false;
      });
      db.confidence = (db.confidence || []).filter(function (c) { return c.epicId !== id; });
      db.meilensteine.forEach(function (m) { if (m.workstreamId === id) { m.workstreamId = ""; m.version += 1; } });
    }
    db.protokoll = (db.protokoll || []).concat(log);
  }

  /* ---------- Browser (HTML-Datei, Daten im localStorage) ---------- */
  var LOG_MAX = 5000;
  function capLog(db) { if (db.protokoll.length > LOG_MAX) db.protokoll = db.protokoll.slice(db.protokoll.length - LOG_MAX); }
  var STORE_KEY = "qbr-tool-prototyp-v1", VIEW_KEY = "qbr-ansicht-als";

  function BrowserStore(embed) {
    this.mode = "demo";
    this.key = STORE_KEY;
    this.embed = embed;
    this.full = null;      // vollständiger Datenbestand
    this.db = null;        // Sicht der gewählten Person (ohne Budget, wenn kein Recht); bei „Demo: alle Rechte“ derselbe Bestand
    this.ansicht = "";     // Kennung der Person, als die die Oberfläche sich verhält; leer = Demo mit allen Rechten
    try { this.ansicht = window.localStorage.getItem(VIEW_KEY) || ""; } catch (e) { /* Speicher gesperrt */ }
  }
  BrowserStore.prototype._read = function () {
    var raw = null, d = null;
    try { raw = window.localStorage.getItem(this.key); } catch (e) { /* Speicher gesperrt */ }
    if (raw) { try { d = JSON.parse(raw); } catch (e) { d = null; } }
    if (d && (!Array.isArray(d.initiativen) || PMO.validateDb(ensureKinds(d), this.embed.stammwerte).length)) d = null;   // unlesbar oder beschädigt: Beispieldaten
    return d;
  };
  BrowserStore.prototype.load = function () {
    var d = this._read();
    this.full = d || clone(this.embed.data);
    this.full.stammwerte = this.embed.stammwerte;
    ensureKinds(this.full);
    this._view();
    return Promise.resolve(this.db);
  };
  BrowserStore.prototype._view = function () {
    var f = this.full, kennung = this.ansicht;
    if (kennung && !(f.personen || []).some(function (p) { return p.kennung === kennung; })) { kennung = this.ansicht = ""; this._saveAnsicht(); }
    PMO.setDemoDatum((f.einstellungen || {}).demoDatum || "");
    var v = Object.assign({}, f);
    v.ich = kennung ? PMO.ermittelnPerson(f, kennung) : undefined;
    if (!v.ich) delete v.ich;
    v.initiativen = f.initiativen.map(function (i) { var o = Object.assign({}, i); o.status = PMO.vorhabenStatus(f, i).status; return o; });   // Status wird abgeleitet, nie gespeichert
    if (!PMO.istAdmin(v)) v.personen = (f.personen || []).map(function (p) { return { id: p.id, kennung: p.kennung, titel: p.titel, rolle: p.rolle, einheit: p.einheit }; });
    this.db = v;
  };
  BrowserStore.prototype._saveAnsicht = function () {
    try { if (this.ansicht) window.localStorage.setItem(VIEW_KEY, this.ansicht); else window.localStorage.removeItem(VIEW_KEY); } catch (e) { /* ignorieren */ }
  };
  BrowserStore.prototype.setAnsicht = function (kennung) { this.ansicht = kennung || ""; this._saveAnsicht(); this._view(); return this.db; };
  BrowserStore.prototype._persist = function () {
    var copy = Object.assign({}, this.full); delete copy.stammwerte; delete copy.ich;
    try { window.localStorage.setItem(this.key, JSON.stringify(copy)); } catch (e) { throw new Error("Speichern im Browser nicht möglich (Speicher gesperrt oder voll). Bitte jetzt exportieren."); }
  };
  /* Änderung atomar: bei Fehler (Recht, Version, Speicher) bleibt der Bestand unverändert */
  BrowserStore.prototype._tx = function (fn) {
    var snap = JSON.stringify(this.full), res;
    try { res = fn(this.full); capLog(this.full); this._persist(); this._view(); return res; }
    catch (e) { this.full = JSON.parse(snap); this._view(); throw e; }
  };
  BrowserStore.prototype._check = function (kind, obj, user, opts) {
    var f = this.full, ich = PMO.ich(this.db), old = obj && obj.id ? f[kind].filter(function (x) { return x.id === obj.id; })[0] : null;
    var why = PMO.pruefenSchreiben(ich, kind, obj, old, f);
    if (why) throw new Error(why);
    if (kind === "aufgaben" && old && old.quelle === "jira" && !(opts && opts.jira)) throw new Error("Aus Jira importierte Aufgaben sind schreibgeschützt. Änderungen kommen mit dem nächsten Import.");
    if (kind === "personen" && old && old.rolle === "admin" && obj.rolle !== "admin" && f.personen.filter(function (p) { return p.rolle === "admin"; }).length < 2) throw new Error("Die letzte Admin-Person lässt sich nicht herabstufen.");
    if (kind === "confidence" && !(old) && f.confidence.some(function (c) { return c.epicId === obj.epicId && c.stichtag === obj.stichtag; })) throw new Error("Für dieses Epic gibt es am Stichtag schon einen Wert.");
  };
  BrowserStore.prototype.upsert = function (kind, obj, user, opts) {
    var self = this;
    try { return Promise.resolve(clone(self._tx(function (f) { self._check(kind, obj, user, opts); return applyUpsert(f, kind, obj, user); }))); }
    catch (e) { return Promise.reject(e); }
  };
  /* Mehrere Datensätze einer Art in einem Zug schreiben (Jira-Import): entweder alle oder keiner */
  BrowserStore.prototype.upsertMany = function (kind, objs, user, opts) {
    var self = this;
    try { return Promise.resolve(self._tx(function (f) { return objs.map(function (o) { self._check(kind, o, user, opts); return clone(applyUpsert(f, kind, o, user)); }); })); }
    catch (e) { return Promise.reject(e); }
  };
  BrowserStore.prototype.remove = function (kind, id, user) {
    var self = this;
    try {
      self._tx(function (f) {
        var old = f[kind].filter(function (x) { return x.id === id; })[0];
        var why = PMO.pruefenSchreiben(PMO.ich(self.db), kind, null, old || null, f);
        if (why) throw new Error(why);
        if (kind === "personen" && old && old.rolle === "admin" && f.personen.filter(function (p) { return p.rolle === "admin"; }).length < 2) throw new Error("Die letzte Admin-Person lässt sich nicht entfernen.");
        applyDelete(f, kind, id, user);
      });
      return Promise.resolve();
    } catch (e) { return Promise.reject(e); }
  };
  /* Einstellungen und Rollenrechte (Admin): ganze Objekte, mit Protokoll */
  BrowserStore.prototype.setConfig = function (art, wert, user) {
    var self = this;
    try {
      self._tx(function (f) {
        var why = PMO.pruefenSchreiben(PMO.ich(self.db), art, wert, f[art], f);
        if (why) throw new Error(why);
        var alt = f[art] || {}, ts = nowIso();
        Object.keys(wert).forEach(function (k) {
          if (JSON.stringify(alt[k]) !== JSON.stringify(wert[k])) f.protokoll = (f.protokoll || []).concat([{ zeit: ts, person: user, objekt: LABEL[art], feld: k, alt: show(alt[k]), neu: show(wert[k]) }]);
        });
        f[art] = wert;
      });
      return Promise.resolve(self.db);
    } catch (e) { return Promise.reject(e); }
  };
  BrowserStore.prototype.exportJson = function () {
    var copy = Object.assign({}, this.full); delete copy.stammwerte; delete copy.ich;
    copy.exportiertAm = nowIso();
    return JSON.stringify(copy, null, 1);
  };
  BrowserStore.prototype.importJson = function (text) {
    var d;
    try { d = JSON.parse(text); } catch (e) { return Promise.reject(new Error("Die Datei ist kein gültiges JSON.")); }
    if (!d || typeof d !== "object" || !Array.isArray(d.initiativen)) return Promise.reject(new Error("Die Datei enthält keine Initiativen."));
    ensureKinds(d);
    var errs = PMO.validateDb(d, this.embed.stammwerte);
    if (errs.length) return Promise.reject(new Error("Import abgewiesen, es wurde nichts übernommen (" + errs.length + " Fehler). " + errs.slice(0, 5).join(" · ")));
    delete d.ich; d.stammwerte = this.embed.stammwerte;
    var before = this.full;
    this.full = d;
    try { this._persist(); } catch (e) { this.full = before; return Promise.reject(e); }
    this._view();
    return Promise.resolve(this.db);
  };
  BrowserStore.prototype.reset = function () {
    try { window.localStorage.removeItem(this.key); } catch (e) { /* ignorieren */ }
    this.ansicht = ""; this._saveAnsicht();
    return this.load();
  };
  /* Anderer Tab hat gespeichert: Bestand neu lesen. Liefert die neue Sicht oder null, wenn nichts Lesbares da ist. */
  BrowserStore.prototype.refresh = function () {
    var d = this._read();
    if (!d) return null;
    d.stammwerte = this.embed.stammwerte; this.full = d; this._view(); return this.db;
  };

  /* ---------- Server (Posit Connect) ---------- */
  function ApiStore() { this.mode = "server"; this.db = null; }
  ApiStore.prototype._fetch = function (path, opt) {
    return fetch(path, opt).then(function (r) {
      if (r.status === 409) return r.json().then(function (j) { throw new ConflictError(j.detail || "Konflikt"); });
      if (r.status === 403) return r.json().then(function (j) { throw new Error(typeof j.detail === "string" ? j.detail : "Dafür fehlt die Berechtigung."); });
      if (r.status === 422) return r.json().then(function (j) { throw new Error(typeof j.detail === "string" ? j.detail : "Eingaben ungültig."); });
      if (!r.ok) throw new Error("Server-Fehler " + r.status);
      return r.status === 204 ? null : r.json();
    });
  };
  ApiStore.prototype.load = function () {
    var self = this;
    var u = window.PMO.ctx && window.PMO.ctx.user ? window.PMO.ctx.user() : "";
    return this._fetch("api/data", { headers: { "X-PMO-User": encodeURIComponent(u || "") } }).then(function (d) { self.db = ensureKinds(d); return d; });
  };
  ApiStore.prototype._send = function (method, path, body, user) {
    return this._fetch(path, { method: method, headers: { "Content-Type": "application/json", "X-PMO-User": encodeURIComponent(user || "") }, body: body ? JSON.stringify(body) : undefined });
  };
  ApiStore.prototype.upsert = function (kind, obj, user) {
    var self = this;
    var req = obj.id ? this._send("PUT", "api/" + kind + "/" + obj.id, obj, user) : this._send("POST", "api/" + kind, obj, user);
    return req.then(function (rec) { return self.load().then(function () { return rec; }); });
  };
  ApiStore.prototype.upsertMany = function (kind, objs, user) {
    var self = this, out = [], chain = Promise.resolve();
    objs.forEach(function (o) { chain = chain.then(function () { return self._send(o.id ? "PUT" : "POST", "api/" + kind + (o.id ? "/" + o.id : ""), o, user).then(function (r) { out.push(r); }); }); });
    return chain.then(function () { return self.load(); }).then(function () { return out; });
  };
  ApiStore.prototype.remove = function (kind, id, user) {
    var self = this;
    return this._send("DELETE", "api/" + kind + "/" + id, null, user).then(function () { return self.load(); }).then(function () { return null; });
  };
  ApiStore.prototype.exportJson = function () {
    var copy = clone(this.db); delete copy.stammwerte; copy.exportiertAm = nowIso();
    return JSON.stringify(copy, null, 1);
  };
  ApiStore.prototype.importJson = function () { return Promise.reject(new Error("Import ist im Server-Betrieb nicht vorgesehen.")); };

  PMO.BrowserStore = BrowserStore;
  PMO.ApiStore = ApiStore;
})();
