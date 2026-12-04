/*
 * Tests für die MSD-Zeiterfassung (Playwright, nur erfundene Daten).
 * Aufruf:  node werkzeuge/msd-zeit/tests/test.js
 * Läuft in 390 × 844 (iPhone) und 1280 × 800 (Laptop).
 */
const { chromium } = require('playwright');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { starte } = require('./server.js');

const WURZEL = path.resolve(__dirname, '..');
const PORT = 8766;
const URL_APP = 'http://127.0.0.1:' + PORT + '/';
const SCHULE = 'GS Musterstadt';
const BILDER = process.env.TEST_BILDER || null; // Ordner für Bildschirmfotos (optional)

const GROESSEN = [
  { name: 'iPhone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'Laptop', viewport: { width: 1280, height: 800 } },
];

let browser;
const seitenFehler = [];
const ergebnisse = [];

async function neueSeite(groesse, zeit, opt) {
  opt = opt || {};
  const ctx = await browser.newContext({
    viewport: groesse.viewport, isMobile: !!groesse.isMobile, hasTouch: !!groesse.hasTouch,
    locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true,
    serviceWorkers: opt.mitServiceWorker ? 'allow' : 'block',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => seitenFehler.push(e.message));
  if (zeit) await page.clock.install({ time: new Date(zeit) });
  await page.goto(URL_APP);
  await page.waitForSelector('#uhr-start, #uhr-ende');
  return { ctx, page };
}

async function zustand(page) {
  return page.evaluate(() => JSON.parse(JSON.stringify(window.MSDApp.zustand)));
}
async function aktiveEintraege(page) {
  const z = await zustand(page);
  return z.eintraege.filter((e) => !e.geloescht)
    .sort((a, b) => (a.datum + a.von).localeCompare(b.datum + b.von));
}
async function schuleAnlegen(page) {
  await page.goto(URL_APP + '#einstellungen');
  await page.fill('#sch-neu', SCHULE);
  await page.click('#sch-hinzu');
  await page.waitForSelector('#schulen-liste >> text=' + SCHULE);
}
async function einstellungen(page, werte) {
  await page.goto(URL_APP + '#einstellungen');
  if (werte.soll !== undefined) await page.fill('#es-soll', werte.soll);
  if (werte.uebertrag !== undefined) await page.fill('#es-ue', werte.uebertrag);
  if (werte.art) await page.selectOption('#es-ue-art', werte.art);
  if (werte.stichtag) await page.fill('#es-stichtag', werte.stichtag);
  if (werte.beginn) await page.fill('#es-beginn', werte.beginn);
  if (werte.ende) await page.fill('#es-ende', werte.ende);
  await page.click('#es-speichern');
  await page.waitForSelector('#toast >> text=Einstellungen gespeichert');
}
async function nachtragen(page, e) {
  await page.goto(URL_APP + '#erfassen');
  await page.selectOption('#nt-schule', e.schule === undefined ? SCHULE : e.schule);
  await page.selectOption('#nt-taet', e.taet);
  await page.fill('#nt-datum', e.datum);
  if (e.dauerH !== undefined) {
    await page.click('text=Dauer');
    await page.fill('#nt-h', e.dauerH);
    await page.fill('#nt-min', e.dauerMin || '');
  } else {
    await page.click('#nachtragen .umschalter >> text=von–bis');
    await page.fill('#nt-von', e.von);
    await page.fill('#nt-bis', e.bis);
    await page.fill('#nt-pause', e.pause || '');
  }
  if (e.notiz || e.ustd) {
    await page.evaluate(() => { document.querySelector('#nt-mehr').open = true; });
    if (e.ustd) await page.selectOption('#nt-ustd', String(e.ustd));
    if (e.notiz) await page.fill('#nt-notiz', e.notiz);
  }
  const vorher = await page.evaluate(() => window.MSDApp.zustand.eintraege.length);
  await page.click('#nt-speichern');
  await page.waitForFunction((n) => window.MSDApp.zustand.eintraege.length > n, vorher);
}
async function uhrStarten(page, taet) {
  await page.goto(URL_APP + '#erfassen');
  await page.selectOption('#uhr-schule', SCHULE);
  await page.selectOption('#uhr-taet', taet);
  await page.click('#uhr-start');
  await page.waitForSelector('#uhr-ende', { state: 'visible' });
}
async function vorspulen(page, minuten) {
  await page.clock.fastForward(minuten * 60000);
}
/** Wartet, bis ein Element genau diesen Text zeigt (Anzeige wird nach dem Speichern erneuert). */
async function textIst(page, sel, wert) {
  try {
    await page.waitForFunction(([s, w]) => { const el = document.querySelector(s); return el && el.textContent === w; }, [sel, wert], { timeout: 5000 });
  } catch (e) {
    assert.strictEqual(await page.textContent(sel), wert, sel);
  }
}
async function dialogText(page) {
  await page.waitForSelector('#dialog[open]');
  return page.textContent('#dialog');
}

/* ======================= Testfälle ======================= */

const FAELLE = {
  async 'Nachtragen von–bis und Dauer, bearbeiten, löschen'(g) {
    const { ctx, page } = await neueSeite(g, '2026-03-02T15:00:00+01:00');
    await schuleAnlegen(page);
    await nachtragen(page, { taet: 'Beratung Lehrkraft', datum: '2026-03-02', von: '08:00', bis: '09:30', pause: '15', ustd: 1, notiz: 'A. B.' });
    await nachtragen(page, { taet: 'Bericht/Gutachten', datum: '2026-03-02', dauerH: '1', dauerMin: '30' });
    let liste = await aktiveEintraege(page);
    assert.strictEqual(liste.length, 2);
    const vb = liste.find((e) => e.von);
    assert.deepStrictEqual([vb.von, vb.bis, vb.pausenMinuten, vb.dauer, vb.ustd, vb.notiz, vb.quelle],
      ['08:00', '09:30', 15, 75, 1, 'A. B.', 'nachgetragen']);
    const da = liste.find((e) => !e.von);
    assert.deepStrictEqual([da.von, da.bis, da.dauer], ['', '', 90]);
    await textIst(page, '#heute-summe', '2,75 h');
    if (BILDER) await page.screenshot({ path: path.join(BILDER, 'erfassen-' + g.name + '.png'), fullPage: true });

    // bearbeiten
    await page.click('#heute-liste .eintrag:has-text("Beratung Lehrkraft")');
    await page.waitForSelector('#dialog[open]');
    assert.strictEqual(await page.inputValue('#be-von'), '08:00');
    await page.fill('#be-bis', '10:00');
    await page.click('#be-speichern');
    await page.waitForSelector('#dialog', { state: 'hidden' });
    liste = await aktiveEintraege(page);
    assert.strictEqual(liste.find((e) => e.id === vb.id).dauer, 105);
    await textIst(page, '#heute-summe', '3,25 h');

    // löschen (mit Rückfrage im selben Dialog)
    await page.click('#heute-liste .eintrag:has-text("Bericht/Gutachten")');
    await page.click('#be-loeschen');
    await textIst(page, '#be-loeschen', 'Wirklich löschen?');
    await page.click('#be-loeschen');
    await page.waitForSelector('#dialog', { state: 'hidden' });
    liste = await aktiveEintraege(page);
    assert.strictEqual(liste.length, 1);
    const alle = (await zustand(page)).eintraege;
    assert.strictEqual(alle.find((e) => e.id === da.id).geloescht, true, 'gelöscht wird nur markiert');
    await textIst(page, '#heute-summe', '1,75 h');

    // ungültig: bis vor von
    await page.selectOption('#nt-taet', 'Telefonat');
    await page.click('#nachtragen .umschalter >> text=von–bis');
    await page.fill('#nt-von', '10:00');
    await page.fill('#nt-bis', '09:00');
    await page.click('#nt-speichern');
    assert.ok((await page.textContent('#nt-meldung')).includes('nach „von“'));
    await ctx.close();
  },

  async 'Eigene Tätigkeit und Letzten Eintrag kopieren'(g) {
    const { ctx, page } = await neueSeite(g, '2026-03-02T15:00:00+01:00');
    await schuleAnlegen(page);
    await page.goto(URL_APP + '#erfassen');
    await page.selectOption('#nt-taet', '__neu__');
    await page.fill('#nt-neu .neu-name', 'Netzwerktreffen');
    await page.click('#nt-neu .neu-ok');
    await page.waitForSelector('#nt-neu', { state: 'hidden' });
    assert.strictEqual(await page.inputValue('#nt-taet'), 'Netzwerktreffen');
    const z = await zustand(page);
    assert.ok(z.taetigkeiten.some((t) => t.name === 'Netzwerktreffen'), 'dauerhaft übernommen');
    assert.ok(await page.$('#uhr-taet option[value="Netzwerktreffen"]'), 'auch in der Stoppuhr-Auswahl');
    await nachtragen(page, { taet: 'Netzwerktreffen', datum: '2026-03-02', von: '13:00', bis: '14:00' });
    await page.click('#nt-kopieren');
    assert.strictEqual(await page.inputValue('#nt-taet'), 'Netzwerktreffen');
    assert.strictEqual(await page.inputValue('#nt-von'), '13:00');
    assert.strictEqual(await page.inputValue('#nt-schule'), SCHULE);
    await ctx.close();
  },

  async 'Stoppuhr: Start → Ende, Pause wird abgezogen'(g) {
    const { ctx, page } = await neueSeite(g, '2026-03-03T08:00:00+01:00');
    await schuleAnlegen(page);
    await uhrStarten(page, 'EF (Einzelförderung)');
    await vorspulen(page, 30);
    await page.click('#uhr-pause');
    await page.waitForSelector('#uhr-pause:has-text("Weiter")');
    await vorspulen(page, 15);
    const inPause = await page.textContent('#uhr-anz-zeit');
    assert.ok(inPause.startsWith('00:30:0'), 'in der Pause steht die Uhr: ' + inPause);
    await page.click('#uhr-pause');
    await vorspulen(page, 15);
    await page.waitForFunction(() => document.querySelector('#uhr-anz-zeit').textContent.startsWith('00:45:0'));
    if (BILDER) await page.screenshot({ path: path.join(BILDER, 'stoppuhr-' + g.name + '.png') });
    await page.click('#uhr-ende');
    const text = await dialogText(page);
    assert.ok(text.includes('0,75 h'), text);
    await page.selectOption('#nn-ustd', '2');
    await page.fill('#nn-notiz', 'A. B.');
    await page.click('#nn-speichern');
    await page.waitForSelector('#dialog', { state: 'hidden' });
    const [e] = await aktiveEintraege(page);
    assert.deepStrictEqual([e.datum, e.von, e.bis, e.pausenMinuten, e.dauer, e.quelle, e.ustd, e.notiz],
      ['2026-03-03', '08:00', '09:00', 15, 45, 'stoppuhr', 2, 'A. B.']);
    assert.strictEqual((await zustand(page)).uhr, null);
    await ctx.close();
  },

  async 'Stoppuhr: Wechseln ergibt zwei lückenlose Einträge'(g) {
    const { ctx, page } = await neueSeite(g, '2026-03-03T10:00:00+01:00');
    await schuleAnlegen(page);
    await uhrStarten(page, 'EF (Einzelförderung)');
    await vorspulen(page, 60);
    await page.click('#uhr-wechseln');
    await page.waitForSelector('#dialog[open]');
    await page.selectOption('#ws-taet', 'Diagnostik');
    await page.click('#ws-ok');
    await page.waitForSelector('#dialog', { state: 'hidden' });
    await textIst(page, '#uhr-anz-taet', 'Diagnostik');
    await vorspulen(page, 30);
    await page.click('#uhr-ende');
    await page.click('#nn-ueberspringen');
    const liste = await aktiveEintraege(page);
    assert.strictEqual(liste.length, 2);
    assert.deepStrictEqual(liste.map((e) => [e.taetigkeit, e.von, e.bis, e.dauer]), [
      ['EF (Einzelförderung)', '10:00', '11:00', 60],
      ['Diagnostik', '11:00', '11:30', 30],
    ]);
    // In der Woche als ein Block
    await page.goto(URL_APP + '#woche');
    assert.ok((await page.textContent('[data-tag="2026-03-03"] .bloecke')).includes('10.00–11.30 Uhr'));
    await ctx.close();
  },

  async 'Stoppuhr: Neu laden während sie läuft'(g) {
    const { ctx, page } = await neueSeite(g, '2026-03-04T09:00:00+01:00');
    await schuleAnlegen(page);
    await uhrStarten(page, 'Hospitation');
    await vorspulen(page, 125);
    await page.reload();
    await page.waitForSelector('#uhr-ende', { state: 'visible' });
    const zeit = await page.textContent('#uhr-anz-zeit');
    assert.ok(zeit.startsWith('02:05:'), 'Zeit nach Neuladen: ' + zeit);
    await textIst(page, '#uhr-anz-taet', 'Hospitation');
    assert.ok((await page.textContent('#uhr-anz-info')).includes('seit 09.00 Uhr'));
    await vorspulen(page, 5);
    await page.waitForFunction(() => document.querySelector('#uhr-anz-zeit').textContent.startsWith('02:10:'));
    await ctx.close();
  },

  async 'Stoppuhr: Nachfrage nach 8 Stunden und über Mitternacht'(g) {
    const { ctx, page } = await neueSeite(g, '2026-03-05T07:30:00+01:00');
    await schuleAnlegen(page);
    await uhrStarten(page, 'Ablage');
    await vorspulen(page, 7 * 60);
    await page.reload();
    await page.waitForSelector('#uhr-ende', { state: 'visible' });
    await page.waitForTimeout(200);
    assert.strictEqual(await page.$('#dialog[open]'), null, 'nach 7 Stunden noch keine Nachfrage');
    await vorspulen(page, 90); // 8,5 Stunden
    await page.reload();
    assert.ok((await dialogText(page)).includes('Läuft das noch?'));
    await page.click('#nf-weiter');
    await page.waitForSelector('#dialog', { state: 'hidden' });
    await page.reload();
    await page.waitForSelector('#uhr-ende', { state: 'visible' });
    await page.waitForTimeout(200);
    assert.strictEqual(await page.$('#dialog[open]'), null, 'nach „Ja, weiter“ keine erneute Nachfrage');
    // über Mitternacht (16:00 → 00:30 am nächsten Tag)
    await vorspulen(page, 8 * 60 + 30);
    await page.reload();
    assert.ok((await dialogText(page)).includes('Läuft das noch?'));
    await page.click('#nf-ende');
    await page.waitForSelector('#ez-zeit');
    assert.strictEqual(await page.inputValue('#ez-datum'), '2026-03-05');
    await page.fill('#ez-zeit', '15:45');
    await page.click('#ez-ok');
    await page.waitForSelector('#nn-ueberspringen');
    await page.click('#nn-ueberspringen');
    const [e] = await aktiveEintraege(page);
    assert.deepStrictEqual([e.datum, e.von, e.bis, e.dauer], ['2026-03-05', '07:30', '15:45', 495]);
    assert.strictEqual((await zustand(page)).uhr, null);
    await ctx.close();
  },

  async 'Summen: Tag, Woche, Saldo mit Übertrag, Ferienwoche, Übersicht, Übertragung'(g) {
    const { ctx, page } = await neueSeite(g, '2026-03-06T12:00:00+01:00');
    await schuleAnlegen(page);
    await einstellungen(page, { soll: '40', uebertrag: '2,5', art: 'plus', stichtag: '2026-03-02', beginn: '2025-08-01', ende: '2026-07-31' });
    await nachtragen(page, { taet: 'EF (Einzelförderung)', datum: '2026-03-02', von: '08:00', bis: '12:15', ustd: 1 });
    await nachtragen(page, { taet: 'Telefonat', datum: '2026-03-02', von: '12:15', bis: '13:00' });
    await nachtragen(page, { taet: 'Bericht/Gutachten', datum: '2026-03-02', dauerH: '1,5' });
    await nachtragen(page, { taet: 'Fahrt', datum: '2026-02-27', von: '08:00', bis: '09:00' }); // vor dem Stichtag
    await nachtragen(page, { taet: 'Diagnostik', datum: '2026-03-06', von: '08:00', bis: '10:00', schule: '' });
    await textIst(page, '#heute-summe', '2,00 h');

    await page.goto(URL_APP + '#woche');
    await textIst(page, '#woche-titel', 'KW 10 vom 02.03. bis 08.03.2026');
    const mo = await page.textContent('[data-tag="2026-03-02"]');
    assert.ok(mo.includes('08.00–13.00 Uhr'), mo);
    assert.ok(mo.includes('+ 1,50 h'), mo);
    assert.ok(mo.includes('(1. Std.)'), mo);
    await textIst(page, '[data-tag="2026-03-02"] .tag-summe', '6,50 h');
    await textIst(page, '#w-ist', '8,50 h');
    await textIst(page, '#w-soll', '40,00 h');
    await textIst(page, '#w-diff', '−31,50 h');
    await textIst(page, '#w-saldo', '−29,00 h'); // 2,5 + 8,5 − 40
    if (BILDER) await page.screenshot({ path: path.join(BILDER, 'woche-' + g.name + '.png'), fullPage: true });

    // Ferienwoche (KW 11) mit Soll 0
    await page.click('#woche-vor');
    await textIst(page, '#woche-titel', 'KW 11 vom 09.03. bis 15.03.2026');
    await page.click('#soll-aendern');
    await page.check('input[name="sa-art"][value="null"]');
    await page.selectOption('#sa-grund', 'Ferien');
    await page.click('#sa-ok');
    await page.waitForSelector('#dialog', { state: 'hidden' });
    await textIst(page, '#w-soll', '0,00 h');
    await textIst(page, '#w-diff', '0,00 h');
    await textIst(page, '#w-saldo', '−29,00 h');
    assert.ok((await page.textContent('#woche-summen')).includes('Soll (Ferien)'));
    // eigener Wert in KW 12
    await page.click('#woche-vor');
    await page.click('#soll-aendern');
    await page.check('input[name="sa-art"][value="eigen"]');
    await page.fill('#sa-wert', '20');
    await page.selectOption('#sa-grund', 'krank');
    await page.click('#sa-ok');
    await page.waitForSelector('#dialog', { state: 'hidden' });
    await textIst(page, '#w-soll', '20,00 h');
    await textIst(page, '#w-saldo', '−49,00 h');
    // zurück auf Standard
    await page.click('#soll-aendern');
    await page.check('input[name="sa-art"][value="standard"]');
    await page.click('#sa-ok');
    await page.waitForSelector('#dialog', { state: 'hidden' });
    await textIst(page, '#w-soll', '40,00 h');

    // Übersicht: Saldo bis Ende der aktuellen Woche
    await page.goto(URL_APP + '#uebersicht');
    await textIst(page, '#ueb-saldo', '−29,00');
    const tab = await page.textContent('#ueb-tab');
    assert.ok(tab.includes('März 2026') && tab.includes('Sept. 2025'), tab);
    await page.selectOption('#ueb-schule', SCHULE);
    const tabSchule = await page.textContent('#ueb-tab');
    assert.ok(tabSchule.includes('Summe') && tabSchule.includes('7,50'), tabSchule); // 4,25+0,75+1,5+1 (ohne Diagnostik)
    if (BILDER) await page.screenshot({ path: path.join(BILDER, 'uebersicht-' + g.name + '.png'), fullPage: true });

    // Übertragungsdatei erstellen (eine laufende Stoppuhr wird nicht übertragen)
    await uhrStarten(page, 'Telefonat');
    await page.goto(URL_APP + '#einstellungen');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#si-export')]);
    assert.strictEqual(download.suggestedFilename(), 'msd-zeit-2026-03-06.json');
    const datei = path.join(os.tmpdir(), 'msd-zeit-test-' + g.name + '.json');
    await download.saveAs(datei);
    const inhalt = JSON.parse(fs.readFileSync(datei, 'utf8'));
    assert.strictEqual(inhalt.format, 'msd-zeit-uebertragung');
    assert.ok(!('stoppuhr' in inhalt) && !JSON.stringify(inhalt).includes('"pausen"'), 'keine Stoppuhr in der Datei');
    assert.strictEqual(inhalt.eintraege.length, 5);
    await page.waitForFunction((sel) => document.querySelector(sel).textContent !== 'noch nie', '#si-letzte');
    if (BILDER) await page.screenshot({ path: path.join(BILDER, 'einstellungen-' + g.name + '.png'), fullPage: true });

    // In eine leere App einlesen
    const leer = await neueSeite(g, '2026-03-06T13:00:00+01:00');
    const p2 = leer.page;
    await p2.goto(URL_APP + '#einstellungen');
    await p2.setInputFiles('#si-datei', datei);
    const t1 = await dialogText(p2);
    assert.ok(t1.includes('5 neue Einträge – übernehmen?'), t1);
    assert.ok(t1.includes('1 Wochen-Ausnahme') && t1.includes('Einstellungen'), t1);
    await p2.click('#ein-ok');
    await p2.waitForSelector('#toast >> text=Übernommen');
    assert.strictEqual((await aktiveEintraege(p2)).length, 5);
    assert.strictEqual((await zustand(p2)).uhr, null);
    await p2.goto(URL_APP + '#woche');
    await p2.click('#woche-heute');
    await textIst(p2, '#w-saldo', '−29,00 h');
    // ein zweites Mal einlesen: nichts doppelt
    await p2.goto(URL_APP + '#einstellungen');
    await p2.setInputFiles('#si-datei', datei);
    assert.ok((await dialogText(p2)).includes('nichts Neues'));
    await p2.click('#ein-ok');
    assert.strictEqual((await zustand(p2)).eintraege.length, 5);
    const z2 = await zustand(p2);
    assert.strictEqual(z2.taetigkeiten.length, 14, 'Tätigkeiten nicht doppelt');
    await p2.waitForFunction((sel) => document.querySelector(sel).textContent !== 'noch nie', '#si-uebertragung');

    // Änderung + Löschung auf Gerät 2, zurück zu Gerät 1: neuere Version gewinnt, Gelöschtes bleibt gelöscht
    await p2.goto(URL_APP + '#woche');
    await p2.click('#woche-heute');
    await p2.click('.eintrag:has-text("Telefonat")');
    await p2.fill('#be-bis', '13:30');
    await p2.click('#be-speichern');
    await p2.waitForSelector('#dialog', { state: 'hidden' });
    await p2.click('.eintrag:has-text("Bericht/Gutachten")');
    await p2.click('#be-loeschen');
    await p2.click('#be-loeschen');
    await p2.waitForSelector('#dialog', { state: 'hidden' });
    await p2.goto(URL_APP + '#einstellungen');
    const [dl2] = await Promise.all([p2.waitForEvent('download'), p2.click('#si-export')]);
    const datei2 = datei.replace('.json', '-2.json');
    await dl2.saveAs(datei2);
    await page.goto(URL_APP + '#einstellungen');
    await page.setInputFiles('#si-datei', datei2);
    const t3 = await dialogText(page);
    assert.ok(t3.includes('1 geänderter, 1 gelöschter Eintrag – übernehmen?'), t3);
    await page.click('#ein-ok');
    await page.waitForSelector('#toast >> text=Übernommen');
    const l1 = await aktiveEintraege(page);
    assert.strictEqual(l1.length, 4);
    assert.strictEqual(l1.find((e) => e.taetigkeit === 'Telefonat').bis, '13:30');
    assert.ok((await zustand(page)).uhr, 'laufende Stoppuhr bleibt beim Einlesen erhalten');
    // die alte Datei erneut einlesen: Gelöschtes bleibt gelöscht
    await page.setInputFiles('#si-datei', datei);
    assert.ok((await dialogText(page)).includes('nichts Neues'));
    await page.click('#ein-ok');
    assert.strictEqual((await aktiveEintraege(page)).length, 4);
    await leer.ctx.close();
    await ctx.close();
  },

  async 'Offline-Betrieb nach dem ersten Laden'(g) {
    const { ctx, page } = await neueSeite(g, null, { mitServiceWorker: true });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('#uhr-start', { state: 'visible' });
    await page.goto(URL_APP + '#woche');
    await page.waitForSelector('#woche-titel:has-text("KW")');
    // Offline etwas erfassen
    await page.goto(URL_APP + '#erfassen');
    await page.selectOption('#uhr-taet', 'Fahrt');
    await page.click('#uhr-start');
    await page.waitForSelector('#uhr-ende', { state: 'visible' });
    const manifest = await page.evaluate(async () => (await fetch('manifest.webmanifest')).json());
    assert.strictEqual(manifest.short_name, 'MSD-Zeit');
    const icon = await page.evaluate(async () => (await fetch('icons/icon-512.png')).status);
    assert.strictEqual(icon, 200);
    await ctx.close();
  },
};

function versionPruefen() {
  const sw = fs.readFileSync(path.join(WURZEL, 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
  const app = fs.readFileSync(path.join(WURZEL, 'js/app.js'), 'utf8').match(/APP_VERSION = '([^']+)'/)[1];
  assert.strictEqual(sw, app, 'VERSION in sw.js und APP_VERSION in app.js müssen gleich sein');
  const liste = fs.readFileSync(path.join(WURZEL, 'sw.js'), 'utf8').match(/DATEIEN = \[([\s\S]*?)\]/)[1]
    .match(/'([^']+)'/g).map((s) => s.slice(1, -1)).filter((d) => d !== './');
  for (const d of liste) assert.ok(fs.existsSync(path.join(WURZEL, d)), 'fehlt: ' + d);
}

(async () => {
  const server = await starte(WURZEL, PORT);
  browser = await chromium.launch();
  try {
    versionPruefen();
    ergebnisse.push(['ok', 'Versionen und Dateiliste des Service Workers']);
  } catch (e) {
    ergebnisse.push(['FEHLER', 'Versionen und Dateiliste: ' + e.message]);
  }
  const nur = process.argv[2];
  for (const g of GROESSEN) {
    for (const [name, fall] of Object.entries(FAELLE)) {
      if (nur && !name.includes(nur)) continue;
      try {
        seitenFehler.length = 0;
        await fall(g);
        assert.deepStrictEqual(seitenFehler, [], 'Fehler auf der Seite');
        ergebnisse.push(['ok', g.name + ': ' + name]);
      } catch (e) {
        ergebnisse.push(['FEHLER', g.name + ': ' + name + '\n    ' + (e.stack || e.message).split('\n').slice(0, 4).join('\n    ')]);
      }
    }
  }
  await browser.close();
  server.close();
  for (const [s, t] of ergebnisse) console.log((s === 'ok' ? '✔ ' : '✘ ') + t);
  const fehler = ergebnisse.filter((r) => r[0] !== 'ok').length;
  console.log('\n' + (ergebnisse.length - fehler) + ' bestanden, ' + fehler + ' fehlgeschlagen');
  process.exit(fehler ? 1 : 0);
})();
