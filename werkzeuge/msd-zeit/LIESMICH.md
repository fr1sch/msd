# MSD-Zeiterfassung (MSD-Zeit)

Ein Werkzeug **nur für die Lehrkraft** im Mobilen Sonderpädagogischen Dienst
(MSD) in Bayern. Damit erfasst du deine Arbeitszeit schnell, auch unterwegs
am iPhone. Plus- und Minusstunden werden automatisch berechnet. Die App läuft
als installierbare Web-App (PWA) auf iPhone und Laptop und funktioniert nach
dem ersten Laden komplett offline.

## Installation

**iPhone (Safari)**
1. Die Adresse der App in **Safari** öffnen.
2. Unten auf **Teilen** tippen (Quadrat mit Pfeil nach oben).
3. **Zum Home-Bildschirm** wählen und **Hinzufügen** tippen.
4. Ab jetzt die App immer über das Symbol „MSD-Zeit“ auf dem Home-Bildschirm öffnen.

**Laptop (Chrome oder Edge)**
1. Die Adresse der App öffnen.
2. In der Adresszeile auf das Symbol **App installieren** klicken
   (oder Menü ⋮ → „App installieren“ bzw. „Apps → Diese Website als App installieren“).

> **Wichtig am iPhone:** Immer die installierte App öffnen, nicht Safari – die
> beiden haben getrennte Speicher. Einträge in Safari sieht die App nicht und umgekehrt.

## Zeit erfassen

### Stoppuhr
1. Schule und Tätigkeit wählen, dann **Start** tippen.
2. Während sie läuft, siehst du die vergangene Zeit, die Tätigkeit und die Startzeit.
   - **Pause / Weiter:** Pausen werden später abgezogen.
   - **Wechseln:** Neue Tätigkeit (und ggf. Schule) wählen. Die laufende Tätigkeit
     wird genau zu diesem Zeitpunkt gespeichert, die neue startet sofort – ohne Lücke.
   - **Ende:** Der Eintrag wird mit Anfangs- und Endzeit gespeichert. Danach kannst
     du Notiz und Unterrichtsstunde ergänzen oder überspringen.
3. Die Zeit wird immer aus dem gespeicherten Startzeitpunkt berechnet. Sie stimmt also
   auch, wenn du die App schließt, das iPhone sperrst oder neu startest.
4. Läuft die Uhr länger als 8 Stunden oder über Mitternacht, fragt die App beim
   Öffnen: **„Läuft das noch?“** – mit „Ja, weiter“ oder „Endzeit eintragen“.

### Nachtragen
Schule, Tätigkeit und Datum wählen, dann umschalten:
- **von–bis** (mit Knopf „Jetzt“ und optionaler Pause) oder
- **Dauer** (z. B. 1 h 30 min) – dann bleiben von und bis leer.

Mit **„Letzten Eintrag kopieren“** füllst du das Formular mit dem zuletzt
angelegten Eintrag (Datum: heute). Unter „+ Eigene Tätigkeit …“ legst du neue
Tätigkeiten an; sie bleiben dauerhaft in der Liste.

Jeder Eintrag lässt sich später antippen, **bearbeiten** oder **löschen** –
in der Liste „Heute“ oder in der Wochenansicht.

## Woche und Übersicht
- **Woche:** Kalenderwoche nach ISO (Montag bis Sonntag) mit Arbeitszeit-Blöcken,
  Tätigkeiten, Tagesstunden sowie Ist, Soll, Plus/Minus und Saldo gesamt
  (inklusive Übertrag). Mit **„Soll dieser Woche ändern“** setzt du für Ferien,
  Krankheit, Feiertage oder Fortbildung 0 h oder einen eigenen Wert.
- **Übersicht:** alle Monate des Schuljahres mit Ist, Soll, Differenz und laufendem
  Saldo; auch nach einer Schule filterbar (dann nur Ist-Stunden).

**So wird gerechnet:** Das Wochen-Soll wird gleichmäßig auf Montag bis Freitag
verteilt. Gezählt wird ab dem **Stichtag** (einschließlich); der **Übertrag** ist
dein Stand an diesem Tag. Der Saldo zählt bis zum Ende der angezeigten Woche
(in der Übersicht: bis zum Ende der aktuellen Woche).

## Sicherung und Übertragung (Einstellungen)
- **Übertragungsdatei erstellen:** Eine Datei `msd-zeit-JJJJ-MM-TT.json` mit allen
  Einträgen, Wochen-Ausnahmen, Einstellungen und Tätigkeiten. Am iPhone öffnet sich
  das Teilen-Menü (z. B. „In Dateien sichern“ oder AirDrop), am Laptop wird die Datei
  heruntergeladen. Eine laufende Stoppuhr wird nicht übertragen.
- **Datei einlesen:** Die Daten werden **zusammengeführt**, nicht überschrieben.
  Vorher siehst du eine Zusammenfassung, z. B. „12 neue, 3 geänderte Einträge – übernehmen?“.
  Bei gleichen Einträgen gewinnt die neuere Version, gelöschte bleiben gelöscht,
  nichts wird doppelt angelegt.
- **So überträgst du zwischen iPhone und Laptop:** auf dem einen Gerät Datei
  erstellen, auf dem anderen einlesen – und für den Abgleich in beide Richtungen
  danach umgekehrt.
- Die App zeigt „Letzte Sicherung“ und „Letzte Übertragung“ an und erinnert dich
  freundlich, wenn die letzte Sicherung älter als 14 Tage ist.

## Datenschutz
- Alle Daten bleiben **nur auf deinem Gerät** (IndexedDB im Browser). Es gibt keinen
  Server, kein Konto und keine Verbindung zu fremden Diensten.
- Die App bittet den Browser, die Daten dauerhaft aufzubewahren. Trotzdem gilt:
  Wer die Website-Daten löscht oder die App vom Home-Bildschirm entfernt, löscht
  auch die Einträge. **Regelmäßig eine Übertragungsdatei erstellen!**
- Die Übertragungsdatei enthält deine Arbeitszeiten und deinen Namen. Bewahre sie
  sicher auf (z. B. in einem dienstlich erlaubten Speicher) und versende sie nicht
  unverschlüsselt.
- In Notizen bitte **nur Kürzel** verwenden (z. B. „A. B.“), keine vollen Namen von
  Schülerinnen und Schülern.
- Keine echten Daten in das Repository, in Beispiele oder Tests.

## Neue Version
Erscheint eine neue Version, zeigt die App „Neue Version verfügbar – Neu laden“.
Eine laufende Stoppuhr läuft danach weiter, weil sie im Gerät gespeichert ist.

## Für später
Excel-, Word- und PDF-Export (Tätigkeitsnachweis) kommen im nächsten Schritt.
Alle Berechnungen liegen dafür getrennt in `js/rechnen.js`
(z. B. `wochenZahlen`, `monatsUebersicht`, `bloecke`), die Daten im
Format der Übertragungsdatei (`MSDApp.uebertragungsDaten()`).

## Dateien
| Datei | Inhalt |
|---|---|
| `index.html` | die Seite |
| `app.css` | Gestaltung |
| `js/rechnen.js` | Rechnen und Formatieren (ohne Bildschirm) |
| `js/speicher.js` | Speicher im Gerät (IndexedDB) |
| `js/app.js` | Bedienung |
| `sw.js` | Service Worker (offline, Aktualisierung) |
| `manifest.webmanifest`, `icons/` | Installation als App |
| `tests/` | automatische Tests (Playwright, nur erfundene Daten) |

Tests starten: `node werkzeuge/msd-zeit/tests/test.js`

## Lizenzen
- Die App verwendet **keine fremden Bibliotheken**. Alle Dateien (auch das Uhr-Symbol)
  wurden für dieses Werkzeug selbst erstellt.
- Für die Tests wird Playwright (Apache-2.0) benutzt; es ist nicht Teil der App.
