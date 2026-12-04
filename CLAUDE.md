# CLAUDE.md

Hinweise für Claude zu diesem Repository (Materialien für den Mobilen
Sonderpädagogischen Dienst, MSD).

## Werkzeuge für die Lehrkraft (/werkzeuge/)

Im Ordner `/werkzeuge/` liegen Werkzeuge, die nur die Lehrkraft selbst
benutzt. Es sind keine Schüler-Apps. Für sie gelten diese Ausnahmen:

> **MSD-Zeiterfassung umgezogen:** Sie wird jetzt im Projekt
> `werkzeuge-schule/msd-zeit` gepflegt (https://werkzeuge-schule.github.io/msd-zeit/).
> `werkzeuge/msd-zeit/` hier ist nur noch eine alte Kopie mit Umzugshinweis –
> dort keine neuen Funktionen mehr einbauen.

- **Gestaltung:** Die Gestaltungsregeln für Schüler-Apps (Symbole, Vorlesen,
  Zahnrad mit 2 s Halten, 80-px-Knöpfe, Querformat) gelten hier nicht.
  Stattdessen gilt: aufgeräumte normale Bedienung, iPhone hochkant und
  Laptop, Tippflächen mindestens 44 px, Schrift mindestens 16 px,
  Kontrast nach WCAG AA.
- **Mehrere Dateien:** Ein Werkzeug darf aus mehreren Dateien bestehen
  (index.html, Manifest, Service Worker, Icons, Ordner `lib/`).
- **Bibliotheken:** Fertige Bibliotheken sind erlaubt, wenn sie als Datei im
  Ordner des Werkzeugs liegen (kein CDN zur Laufzeit) und eine freie Lizenz
  haben (z. B. MIT, Apache). Die Lizenz wird in der `LIESMICH.md` des
  Werkzeugs genannt.
- **Datenschutz:** Personenbezogene Daten werden nur lokal im Gerät
  gespeichert (IndexedDB), niemals im Repository und nie an einen Server
  geschickt. Beispiele und Tests verwenden nur erfundene Daten
  (z. B. „GS Musterstadt“, Kürzel „A. B.“).
- **Keine Verlinkung:** Werkzeuge werden NICHT auf der Startseite
  `/index.html` verlinkt.

### Hinweise zur Pflege

- Wird eine Datei eines Werkzeugs mit Service Worker geändert, muss die
  Versionsnummer in dessen `sw.js` (Konstante `VERSION`) erhöht werden,
  sonst bekommen installierte Apps die Änderung nicht.
- Tests für `msd-zeit` laufen mit `node werkzeuge/msd-zeit/tests/test.js`
  (Playwright, ohne Installation weiterer Pakete).
