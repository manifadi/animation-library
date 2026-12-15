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

## Echte Daten (alte Website, Stand 2025/26)
- Quelle: helmutschmidinger.at im Internet Archive (web.archive.org, Aufnahmen 08/2025–04/2026) – die Live-Seite zeigt bereits die Wartungsseite.
- Daraus erzeugt: **162 Werkseiten** (`werk-*.html`), Gattungslisten mit Zählern, „Besonders für Schulen“ (36), „Werke nach Instrument“, Kontexte, Diskographie (73 Aufnahmen).
- Je Werk übernommen: Untertitel, Jahr, Dauer, Besetzung, Libretto, Uraufführung, Erstaufführungen, Widmung, Auftraggeber, Einführungstext, Sätze, Verlag + Bestelllink, Pressestimmen, Aufnahmen (aus der Diskographie), YouTube-Links.
- Fehlt im Archiv: Werkbilder/Partiturseiten (nicht gespeichert) → Werkseiten vorerst ohne Bild.
- Instrumente aus Untertitel/Besetzung abgeleitet (Orchesterwerke, Musiktheater, Bearbeitungen ausgenommen; bei Konzerten nur Soloinstrument). Kontexte: Werkverzeichnis 2024 („Tips zur Programmkomposition“) + Werktexte.
- Bestehende Seiten ohne Archiv-Eintrag bleiben: `werk-22-kreuzer.html`, `werk-kulinarium-vocale.html`.
- Skripte + Rohdaten (auch als Basis für den WordPress-Import): `../_daten/` (`arch_parse.py` liest die Archivseiten, `build_site.py` erzeugt die Seiten).
- Termine: 36 Aufführungen (01/2024 – 11/2026, aus 10 Archiv-Snapshots von „Aktuelles“) und 50 Vorträge/Workshops (2015 – 2026, aus Lehre › Vorträge & Workshops), je eine Detailseite `termin-*.html`. Erzeugt mit `../_daten/build_termine.py` (danach `build_site.py`: Werkseiten zeigen laut Helmuts Feedback nur kommende Aufführungen). Termine vor 07/2025 erscheinen erst nach „Ältere Termine laden“. Das Archiv endet im August 2026 – neue Termine ab Dezember 2026 muss Helmut nachliefern.
- Downloads: `assets/downloads/` (Werkverzeichnis 2024, Druckfehlerliste Stand 01/2019).

## Feedback Helmut 15.12.2026 (umgesetzt)
- Startseite: Tasten-Beschriftung ohne Überschneidung, Termine als Tabelle wie auf der Terminseite, „Kontexte“ als Überschrift ohne Orte.
- Motto rechts oben mit Autor (Rilke), jetzt auch auf Laptops sichtbar (ab 1100 px Startseite / 1200 px Unterseiten).
- Footer: Name in der Adresszeile, © nur im Impressum. Menü „Kontakt“ springt zum Footer (`#kontakt`).
- Terminseite: Auswahl Aufführungen / Vorträge / Workshops. Vortrag/Workshop: „Abstract“ statt „Zum Vortrag/Workshop“.
- Werkseiten (`_daten/build_site.py`, Quelle jetzt `_daten/works_arch.json`): „Einführungstext“-Label, Pressestimmen je Bericht ein Feld (serifenlos), Bestellung/Anfrage nur einmal am Ende.
- Werk-Übersicht: „Werke“ statt „Werke nach Gattung“, kompakte Schul-Box, Gattungsseiten nur mit dem Standardsatz.
- Kontexte: „Komponisten und einzelne Werke“, Sortierung nach Komponist bzw. Persönlichkeit. Kontexte/Diskographie ohne Titelzeile unter den Rechtecken.
- … und außerdem: nur Bildcollage (ohne Radtouren-Tabelle, Satz und Mahler-Zitat). Zur Person: Babyfoto aus dem Webarchiv (nur 376 px – Original von Helmut). YouTube: nur Videos desselben Kanals am Ende (`rel=0`).
- Nicht übernommen (eigener Schritt): Ziffern entfernen (Punkt „Ziffern“ im Feedback).
