# Helmut Schmidinger – Klickdummy

Statischer HTML/CSS/JS-Klickdummy für den WordPress-Relaunch. Start: `index.html`, alle Komponenten auf einen Blick: `styleguide.html`.

## Seiten → WordPress-Template
| Datei | WP-Template | Inhalt |
|---|---|---|
| index.html | front-page.php | Hero, 3 Teaser (ACF), nächste Aufführungen (automatisch) |
| aktuelles.html | archive-termin.php | CPT **termin** (Aufführung / Vortrag / Workshop, Art per Icon), ohne Filter |
| zur-person.html, biographie.html, preise.html, privates.html | page.php | Gutenberg |
| werk.html | page.php | Gattungs-Kacheln, Downloads |
| gattung-*.html | taxonomy-gattung.php | Werkliste je Gattung (+ „für Schulen“) |
| werk-*.html | single-werk.php | CPT **werk**: Fakten (ACF), Aufführungen (automatisch), Anfrageformular |
| werk-musterwerk-eigenverlag.html, werk-musterwerk-fremdverlag.html | single-werk.php | Musterwerke mit **allen** Feldern (Vorlage Helmut, 11/2026) – Feldliste: `WERK-FELDER.md` |
| termin-*.html | single-termin.php | CPT **termin** (Art Workshop/Vortrag): Fakten, Beschreibung, Anmeldung, weitere Termine – Aufführungen verlinken auf die Werkseite |
| diskographie.html | page-diskographie.php | automatisch aus ACF-Feld „diskographie“ |
| kontexte.html | taxonomy-kontext.php | Taxonomie **kontext** |
| kontakt.html | page-kontakt.php | Theme-Optionen (ohne Formular) |
| impressum.html, datenschutz.html, suche.html | page.php / search.php | |

## Konventionen
- `l-` Layout · `c-` Komponente (BEM) · `p-` Seitentemplate · `u-` Utility · `is-` Zustand (JS)
- Design-Tokens als CSS-Variablen in `assets/css/main.css` (Abschnitt 1)
- `data-acf="…"` markiert, welches ACF-Feld an der Stelle ausgegeben wird
- HTML-Kommentare `WP-Template:` / `ACF:` zeigen die Zuordnung
- Hover-/Focus-Zustände sind zusätzlich als Klassen `.is-hover` / `.is-focus` vorhanden (für Figma-Import, siehe Styleguide)

## Hinweise
- Bilder in `assets/img/` sind Platzhalter aus den KI-Mockups – durch echte Fotos ersetzen.
- Inhalte = Beispieldaten aus der Live-Seite (nicht vollständig geprüft); `[…]` = Inhalt folgt.
- Schriften: Playfair Display + Jost (Google Fonts, in WP lokal einbinden – DSGVO).
- EN-Umschalter ist Platzhalter (später optional Polylang).

## Design
- `assets/css/main.css` + `assets/css/version-b.css` (Unslop-Durchgang, Methode „unslop“ von Damir Sokolovsky, @heydamir, CC BY 4.0) – beides gilt.
- `assets/js/klaviatur.js`: Tasten, Facetten-Panel und Facetten-Daten (oben in der Datei).
- `assets/css/fonts.css` + `assets/fonts/`: Schriften lokal (OFL), Instrument Serif + Geist.
- Frühere Varianten (Startseiten A–D, Design-Version C mit Facetten-Seite, Lehre-Seiten) liegen in `../_archiv/`.

## Vorher / Nachher (Feedback Helmut 12/2026)
- `../klickdummy-vorher/` = eingefrorener Stand vor dem Feedback (Commit 0156e66) – nur zum Vergleichen, nicht weiterpflegen.
- Umschalter „Stand: Vorher | Nachher“ unten links (assets/js/version.js) öffnet dieselbe Seite im anderen Stand.

## Echte Daten (Werkverzeichnis 2024)
- Gattungslisten, Zähler, „Werke nach Instrument“, Diskographie und Kontexte stammen aus dem Werkverzeichnis (Stand 13.09.2024), automatisch ausgelesen: 150 Werke, 72 Aufnahmen, 31 Werke „für Schulen“ (Symbol im PDF).
- Instrumente wurden aus der Besetzung abgeleitet (Orchesterwerke, Musiktheater, Bearbeitungen ausgenommen; bei Konzerten nur das Soloinstrument).
- „Ensemble mit und ohne Solisten“ = Werke mit „Ensemble“ in der Besetzungszeile (im Werkverzeichnis Teil von „Soloinstrumente mit Orchester / Ensemble“).
- Kontexte: Komponisten/Persönlichkeiten aus „Tips zur Programmkomposition“, Genuss und Bibelstellen aus den Werktexten.
- Nur Werke mit eigener Seite im Klickdummy sind verlinkt; die übrigen Zeilen sind nicht klickbar.
- Downloads: `assets/downloads/` (Werkverzeichnis, Druckfehlerliste Stand 01/2019).
