/* Abnahmetest Klick-Prototyp v3. Start: node tests/acceptance/at-qbr.js  (benötigt playwright; qbr-tool-prototyp.html im Projektordner) */
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const FILE = path.resolve(__dirname, "../../qbr-tool-prototyp.html"), URL = "file://" + FILE;
let fails = 0;
const ok = (n, c, i) => { console.log((c ? "OK    " : "FEHLT ") + n + (i ? " – " + i : "")); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } }), p = await ctx.newPage();
  const errs = [], net = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  p.on("request", r => { if (!/^(file|data|blob):/.test(r.url())) net.push(r.url()); });
  p.on("dialog", d => d.accept());
  const w = (ms = 600) => p.waitForTimeout(ms);
  const txt = async () => (await p.innerText("main")).replace(/\s+/g, " ");
  const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await w(); };
  const als = async k => { await p.selectOption("#ansicht-als", k); await w(800); };

  ok("0a Datei unter 900 KB", fs.statSync(FILE).size < 900 * 1024, Math.round(fs.statSync(FILE).size / 1024) + " KB");
  await p.goto(URL); await p.evaluate(() => { localStorage.clear(); }); await p.reload(); await w(900);
  ok("0b Start in Modul B, Übersicht", /Übersicht/.test(await p.innerText("h1")));

  /* Status aus Confidence */
  const k = await p.evaluate(() => PMO.portfolioKennzahlen(PMO.ctx.db));
  ok("B1a Status 6 Auf Kurs / 2 Beobachten / 1 Kritisch", k.imPlan === 6 && k.beobachten === 2 && k.kritisch === 1, JSON.stringify(k));
  const vh = id => p.evaluate(i => PMO.vorhabenStatus(PMO.ctx.db, PMO.ctx.db.initiativen.filter(x => x.id === i)[0]).status, id);
  ok("B1b VH-008 kritisch, VH-003 beobachten", (await vh("VH-008")) === "kritisch" && (await vh("VH-003")) === "beobachten");
  await go("#/b/vorhaben/VH-001/workstreams"); await p.click("table a >> nth=0"); await w();
  await p.selectOption("form.inline-form select", "0"); await p.click("form.inline-form button"); await w(800);
  ok("B1c Confidence 0 → Vorhaben kritisch", (await vh("VH-001")) === "kritisch");
  const bad = await p.evaluate(() => PMO.validateConfidence({ epicId: "EP-001", stichtag: "2027-02-22", wert: 70 }));
  ok("B1d nur die fünf Stufen erlaubt", !!bad.wert);

  /* Demo-Datum */
  await p.evaluate(() => PMO.ctx.store.setConfig("einstellungen", Object.assign({}, PMO.ctx.db.einstellungen, { demoDatum: "2026-12-17" }), "Test")); await w(); await go("#/b/uebersicht");
  ok("B2a Demo-Datum 17.12.2026 wirkt (nächster BWR 26.01.)", /26\.01\./.test(await txt()));
  await p.evaluate(() => PMO.ctx.store.setConfig("einstellungen", Object.assign({}, PMO.ctx.db.einstellungen, { demoDatum: "2027-02-22" }), "Test")); await w();

  /* Rechte */
  await als("leser.test"); await go("#/b/uebersicht");
  ok("R1 Leser: kein Anlegen", !(await p.$("button:has-text('Rahmen-Initiative anlegen')")));
  await als("nur-c.test");
  ok("R2 Nur-C: kein Modulschalter mit Auswahl", (await p.$$("#modswitch a, #modswitch button")).length <= 1);
  await go("#/b/uebersicht"); ok("R3 Nur-C: #/b/uebersicht = Kein Zugriff", /Kein Zugriff/.test(await txt()));
  await als("tribe1.test");
  const schreib = await p.evaluate(() => { const d = PMO.ctx.db, f = d.workstreams.filter(e => e.einheit !== PMO.ich(d).einheit)[0]; return PMO.pruefenSchreiben(PMO.ich(d), "workstreams", f, f, d); });
  ok("R4b Tribe darf fremdes Epic nicht ändern", !!schreib, schreib);
  await als("");
  const letzter = await p.evaluate(async () => { try { for (const x of PMO.ctx.db.personen.filter(q => q.rolle === "admin")) await PMO.ctx.store.remove("personen", x.id, "Test"); return "erlaubt"; } catch (e) { return "blockiert"; } });
  ok("R5 letzter Admin nicht löschbar", letzter === "blockiert");

  /* Termine */
  await go("#/termine"); const t1 = await txt();
  ok("T1 Termine zeigen BWR und QBR", /BWR/.test(t1) && /QBR/.test(t1));

  /* Modul A */
  await go("#/a/sitzung"); await p.click('button:has-text("Neue Sitzung")'); await w(300);
  const cbs = await p.$$("form input[type=checkbox]"); for (let i = 0; i < cbs.length; i++) { if (i < 2) await cbs[i].check(); else await cbs[i].uncheck(); }
  await p.click('button:has-text("Sitzung anlegen")'); await w(700);
  for (let v = 0; v < 2; v++) {
    await p.click('button:has-text("Aufrufen")'); await w(); await p.click("text=Stimmen simulieren"); await w(900); await p.click('button:has-text("Aufdecken")'); await w();
    if (await p.$('button:has-text("Kategorie übernehmen")')) { const bg = await p.$("form.inline-form input"); if (bg) await bg.fill("Mehrheit"); await p.click('button:has-text("Kategorie übernehmen")'); await w(900); }
    if (await p.$("text=Stimmen simulieren")) { await p.click("text=Stimmen simulieren"); await w(900); await p.click('button:has-text("Aufdecken")'); await w(); await p.click('button:has-text("Score übernehmen")'); await w(); }
    await p.click('button:has-text("Abschließen und weiter")'); await w(900);
  }
  const bw = await p.evaluate(() => PMO.ctx.db.bewertungen.filter(b => b.sitzungId === "BS-002"));
  ok("A1 zwei Vorhaben bewertet, Rangfolge berechnet", bw.length === 2 && bw.every(b => b.rangFinal >= 1));
  const geheim = await p.evaluate(() => PMO.ctx.db.stimmen.length === 0 && !/Stimme ST/.test(JSON.stringify(PMO.ctx.db.protokoll)));
  ok("A2 keine Einzelstimmen gespeichert oder protokolliert", geheim);
  /* Kategorienwechsel in der Rangfolge */
  const nichtA = () => p.evaluate(() => PMO.ctx.db.bewertungen.filter(b => b.sitzungId === "BS-002").sort((a, b) => a.rangFinal - b.rangFinal).findIndex(b => b.kategorie !== "A"));
  await go("#/a/rangfolge");
  await p.click('button:has-text("Kategorie ändern") >> nth=' + (await nichtA())); await w(300);
  await p.selectOption("td[colspan] select", "A"); await p.fill("td[colspan] input", "Setzen wegen Pflicht"); await p.click('form.inline-form button:has-text("Kategorie ändern")'); await w(900);
  const wa = await p.evaluate(() => PMO.ctx.db.bewertungen.filter(b => b.sitzungId === "BS-002" && b.kategorie === "A")[0]);
  ok("KW1 Wechsel nach A entfernt den Score, Rangfolge neu", !!wa && wa.durchschnitt === null && wa.runden.length >= 1 && wa.rangFinal === 1, JSON.stringify(wa));
  ok("KW2 Wechsel steht im Decision Log", (await p.evaluate(() => PMO.ctx.db.decisionlog.some(d => d.quelle === "Rangänderung" && /Kategorienwechsel/.test(d.entscheidung)))));
  await p.click('button:has-text("Kategorie ändern") >> nth=' + (await nichtA())); await w(300);
  await p.selectOption("td[colspan] select", { index: 1 }); await p.fill("td[colspan] input", "Nutzen geringer"); await p.click('form.inline-form button:has-text("Kategorie ändern")'); await w(1000);
  ok("KW3 B→C startet neue Score-Runde in der Sitzung", /Score, Runde 2/.test(await txt()));
  await p.click("text=Stimmen simulieren"); await w(900); await p.click('button:has-text("Aufdecken")'); await w(); await p.click('button:has-text("Score übernehmen")'); await w();
  await p.click('button:has-text("Abschließen und weiter")'); await w(1000);
  const wc = await p.evaluate(() => PMO.ctx.db.bewertungen.filter(b => b.sitzungId === "BS-002" && b.runden.length === 2)[0]);
  ok("KW4 Bewertung hat zwei Runden, Ursprungsrang bleibt", !!wc && wc.runden.length === 2 && !!wc.rangUrsprung);
  await als("leser.test"); await go("#/a/rangfolge");
  ok("A3 vor Freigabe: Rangfolge verborgen", /nach dem EMT-Kreis freigegeben|Kein Zugriff/.test(await txt()));
  await als(""); await go("#/a/rangfolge"); await p.click('button:has-text("Rangfolge final")'); await w(); await p.click('button:has-text("Rangfolge freigeben")'); await w(900);
  ok("A4 Freigabe erzeugt Ausgang-Einträge", (await p.evaluate(() => PMO.ctx.db.ausgang.filter(a => a.art === "Jira schreiben").length)) >= 2);
  await als("leser.test"); await go("#/a/rangfolge"); ok("A5 nach Freigabe sichtbar", /Rang/.test(await txt()) && !/nach dem EMT-Kreis/.test(await txt()));
  await als("");

  /* Modul C */
  await go("#/c/bwr/TER-012"); await p.click('a.subtab:has-text("Themen")'); await w();
  const n0 = await p.evaluate(() => (PMO.ctx.db.themen || []).length);
  await p.click('section button:has-text("Aufnehmen") >> nth=0'); await w();
  ok("C1 Thema aufnehmen", (await p.evaluate(() => PMO.ctx.db.themen.length)) === n0 + 1);
  await go("#/c/einreichen"); await p.click('button:has-text("Thema einreichen")'); await w(300);
  ok("C2 Einreichen ohne Vorhaben wird abgelehnt", /Bitte ein Vorhaben wählen/.test(await p.innerText("main")));
  await go("#/c/bwr/TER-012"); await p.click('a.subtab:has-text("Live")'); await w();
  await p.click("form.inline-form button"); await w(800);
  await p.click('a.subtab:has-text("Ergebnis")'); await w(); await p.click('button:has-text("Decision-Log-Entwurf")'); await w(900);
  ok("C3 Decision-Log-Eintrag entsteht", (await p.evaluate(() => PMO.ctx.db.decisionlog.length)) >= 1);

  /* Leinwand und Abstimmungslink in eigenen Tabs */
  await p.evaluate(() => PMO.ctx.store.upsert("termine", { typ: "QBR-Bewertung", titel: "AT QBR", start: "2027-07-12T09:30", ende: "2027-07-12T15:30", quartal: "Q3 2027", ort: "", besprochen: [], diskutieren: [], steht: [], vorhabenIds: [], notiz: "" }, "Test")); await w();
  await go("#/a/sitzung"); await p.click('button:has-text("Neue Sitzung")'); await w(300);
  const cb2 = await p.$$("form input[type=checkbox]"); for (let i = 0; i < cb2.length; i++) { if (i < 1) await cb2[i].check(); else await cb2[i].uncheck(); }
  await p.click('button:has-text("Sitzung anlegen")'); await w(800);
  const sid = await p.evaluate(() => PMO.ctx.db.sitzungen.slice(-1)[0].id);
  await p.click('button:has-text("Aufrufen")'); await w(800);
  const lw = await ctx.newPage(); await lw.goto(URL + "#/a/leinwand"); await lw.waitForTimeout(900);
  const lt = async () => (await lw.innerText("main")).replace(/\s+/g, " ");
  ok("L1 Leinwand zeigt Vorhaben, ohne Kopfzeile", /Vorhaben/.test(await lt()) && !(await lw.isVisible(".hdr")));
  const sw = await ctx.newPage(); await sw.goto(URL + "#/a/stimme/tok-2"); await sw.waitForTimeout(900);
  await sw.click('button:has-text("B")'); await sw.waitForTimeout(900);
  await p.reload(); await w(900); await go("#/a/sitzung");
  ok("L2 Stimme aus dem Link kommt in der Steuerung an", /1 von 5 abgestimmt/.test(await txt()));
  await lw.reload(); await lw.waitForTimeout(900);
  ok("L3 Leinwand zeigt vor dem Aufdecken keine Werte", /1 von 5 abgestimmt/.test(await lt()) && (await lw.$$(".praes-chip")).length === 0);
  await p.click("text=Stimmen simulieren"); await w(900); await p.click('button:has-text("Aufdecken")'); await w(900);
  await lw.reload(); await lw.waitForTimeout(900);
  ok("L4 nach dem Aufdecken zeigt die Leinwand die Kategorien", (await lw.$$(".praes-chip")).length === 5);
  await lw.close(); await sw.close();
  await p.evaluate(id => { const s = PMO.ctx.db.sitzungen.filter(x => x.id === id)[0]; return PMO.ctx.store.upsert("sitzungen", Object.assign({}, s, { status: "abgeschlossen", aktuellesVorhabenId: "" }), "Test"); }, sid); await w();

  /* Plan-Aufwand-Import */
  await go("#/b/vorhaben"); await p.click('button:has-text("Plan-Aufwand importieren")'); await w(300);
  await p.setInputFiles('input[aria-label="CSV-Datei der Jahrespriorisierung"]', { name: "j.csv", mimeType: "text/csv", buffer: Buffer.from("Vorhaben-ID;Bezeichnung;PT\nVH-001;x;120\n;[Dummy] Vorhaben 1.2;80,5\nVH-999;nix;5\nVH-003;y;abc\n") }); await w(500);
  ok("P1 Vorschau erkennt Treffer und Fehler", /Vorhaben nicht gefunden/.test(await txt()) && /PT nicht lesbar/.test(await txt()));
  await p.click('button:has-text("Zeilen übernehmen")'); await w(900);
  const pts = await p.evaluate(() => ["VH-001", "VH-002"].map(i => PMO.ctx.db.initiativen.filter(x => x.id === i)[0].planAufwandPT));
  ok("P2 Import setzt PT (ID- und Titel-Treffer, Komma-Zahl)", pts[0] === 120 && pts[1] === 80.5, JSON.stringify(pts));

  /* Termine: Dokumente und Präsentation */
  await go("#/termine/TER-012");
  await p.setInputFiles("main input[type=file]", { name: "protokoll.txt", mimeType: "text/plain", buffer: Buffer.from("Hallo Protokoll") }); await w(900);
  ok("D1 Upload an BWR-Termin", /protokoll\.txt/.test(await txt()) && (await p.evaluate(() => PMO.ctx.db.dokumente.length)) === 1);
  await p.click('button:has-text("Anzeigen")'); await w(500);
  ok("D2 Textdatei wird angezeigt", /Hallo Protokoll/.test(await txt()));
  await p.setInputFiles("main input[type=file]", { name: "x.exe", mimeType: "application/octet-stream", buffer: Buffer.from("x") }); await w(400);
  ok("D3 falscher Dateityp abgelehnt", (await p.evaluate(() => PMO.ctx.db.dokumente.length)) === 1);
  await go("#/termine/TER-002"); ok("D4 QBR-Bewertung: kein Upload", !(await p.$("main input[type=file]")));
  await go("#/termine/TER-012"); await p.click('button:has-text("Präsentationsmodus")'); await w(300);
  ok("D5 Präsentationsmodus öffnet", !!(await p.$(".praes")));
  await p.keyboard.press("Escape"); await w(200); ok("D6 Esc schließt", !(await p.$(".praes")));
  /* Ausgang und Jira (simuliert) */
  const j0 = await p.evaluate(() => PMO.ctx.db.ausgang.filter(a => a.art === "Jira schreiben").length);
  await go("#/b/vorhaben/VH-002/workstreams"); await p.click("table a >> nth=0"); await w();
  await p.selectOption("form.inline-form select", "50"); await p.click("form.inline-form button"); await w(900);
  ok("J1 Confidence-Änderung erzeugt „Jira schreiben“", (await p.evaluate(() => PMO.ctx.db.ausgang.filter(a => a.art === "Jira schreiben").length)) === j0 + 1);
  await go("#/ausgang"); await p.click('button:has-text("Freigeben") >> nth=0'); await w(800);
  ok("J2 Freigabe setzt Status und Protokoll", (await p.evaluate(() => PMO.ctx.db.ausgang.filter(a => a.status === "freigegeben").length)) >= 1 && (await p.evaluate(() => PMO.ctx.db.protokoll.some(x => /Ausgang|Freigabe/.test(x.objekt) && x.neu === "freigegeben"))));
  await p.click('button:has-text("Aus Jira aktualisieren")'); await w(300);
  ok("J3 „Aus Jira aktualisieren“ zeigt Anbindung folgt", /Anbindung folgt/.test(await p.innerText("#toast")));

  /* Portfolio-KPIs und Budget */
  await go("#/b/kpis");
  await p.setInputFiles("input[type=file]", { name: "b.csv", mimeType: "text/csv", buffer: Buffer.from("Monat;Plan;Ist\n2027-04;100000;95.000\nxx;1;2\n") }); await w();
  ok("K1 Import zeigt Vorschau mit Fehlerzeile", /Monat nicht lesbar/.test(await txt()));
  await p.click('button:has-text("Zeilen übernehmen")'); await w(800);
  ok("K2 Import übernimmt gültige Zeilen (95.000 = 95000)", (await p.evaluate(() => PMO.budgetApkv(PMO.ctx.db).rec.monate.filter(m => m.monat === "2027-04")[0].ist)) === 95000);
  const nk = await p.evaluate(() => PMO.ctx.db.kpiwerte.length);
  await p.fill("section.card >> nth=3 >> input[type=number]", "55"); await p.click('section.card >> nth=3 >> button:has-text("Messwert erfassen")'); await w(800);
  ok("K3 Messwert erfassen", (await p.evaluate(() => PMO.ctx.db.kpiwerte.length)) === nk + 1);
  await p.click('button:has-text("KPI anlegen")'); await w(); await p.fill("input[data-key=titel]", "Test KPI"); await p.click('button:has-text("Speichern")'); await w(800);
  ok("K4 KPI anlegen", /Test KPI/.test(await txt()));
  await als("leser.test"); await go("#/b/kpis"); ok("K5 Leser: keine Pflege", !(await p.$('button:has-text("KPI anlegen")'))); await als("");

  /* Feinschliff */
  await p.setViewportSize({ width: 1920, height: 1080 }); await go("#/b/uebersicht");
  ok("F1 KPIs über die ganze Breite, darunter Termin-Roadmap", !!(await p.$(".kpis-breit")) && !!(await p.$(".roadmap .rm-svg")) && (await p.$$(".roadmap .rm-card")).length >= 3);
  await p.setViewportSize({ width: 1400, height: 1000 });
  await go("#/c/bwr/TER-010"); await p.click('a.subtab:has-text("Live")'); await w();
  ok("F2 Timebox-Uhr vorhanden", !!(await p.$(".uhr")) || /Keine Themen/.test(await txt()));
  await go("#/b/uebersicht"); await p.keyboard.press("Tab"); await p.keyboard.press("Tab");
  ok("F3 Tastatur: Fokus landet auf einem bedienbaren Element", await p.evaluate(() => /^(A|BUTTON|SELECT|INPUT)$/.test(document.activeElement.tagName)));
  await p.keyboard.press("Alt+3"); await w(); ok("F4 Alt+3 wechselt in Modul C", /#\/c\//.test(await p.evaluate(() => location.hash)));
  for (const h of ["#/b/uebersicht", "#/b/vorhaben", "#/b/projektplan", "#/b/kpis", "#/termine", "#/ausgang", "#/admin/rechte", "#/a/pitches", "#/a/bogen", "#/c/uebersicht", "#/c/decisionlog", "#/c/doku"]) { await go(h); }
  ok("Z1 keine Konsolenfehler", errs.length === 0, errs.slice(0, 3).join(" | "));
  ok("Z2 keine Netzwerkzugriffe", net.length === 0, net.slice(0, 2).join(" "));
  console.log(fails ? "\nFEHLGESCHLAGEN: " + fails : "\nBESTANDEN");
  await b.close(); process.exit(fails ? 1 : 0);
})();
