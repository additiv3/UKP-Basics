# Roadmap

Abweichung vom ursprünglichen Projektentwurf: Die Wiederholungslogik (SM-2) und der Lernpfad mit Spielmechanik ziehen in **Phase 1** vor, weil sie den Kern der App ausmachen. Karteikarten-Ansicht, Mini-Spiele und Diagramme bleiben später.

## Phase 1 · Gerüst und Lernkern (jetzt)

- [x] Repo `UKP-Basics` (privat), Projektdoku, Lernpfad-Plan
- [x] App-Shell: Router (Hash), Tab-Navigation, Hell/Dunkel, Safe-Area
- [x] Store mit Export/Import (JSON), Persistenzanfrage für iOS
- [x] SM-2-Modul mit Tests
- [x] Block-Registry und Blöcke: `text`, `formel`, `bild`, `merke`, `beispiel`, `quiz`, `karte`, `rechner`, `quelle`
- [x] Quizarten: Multiple Choice, Zuordnung, Lückentext, Sortieren, Zahl
- [x] Lernpfad-Startseite, Kapitel- und Lektionsansicht, weiches Freischalten
- [x] Wiederholungssitzung (SM-2), XP, Level, Tagesserie
- [x] Glossar (Start: 14 Begriffe aus dem Fachkontext) mit Verlinkung
- [x] Kapitel K01 komplett, K02 bis K12 als Gliederung
- [x] Icon, Manifest, Service Worker (offline), Release-Skript, Inhaltsvalidierung
- [x] CI-Prüfung (GitHub Actions)
- [x] GitHub Pages aktiv (https://additiv3.github.io/UKP-Basics/)

## Phase 2 · Inhalte, Labor und Spiele (Version 0.2, erledigt)

- [x] Neues Erscheinungsbild und neues Icon (Kristall mit fokussiertem Pulszug), animierte Startseite, Stufenfarben
- [x] Blocktypen `sim` und `spiel`, Baukasten `src/sims/kit.js` ([ADR 0005](adr/0005-labor-simulationen-spiele.md))
- [x] 11 interaktive Simulationen: Gauß-Strahl, Absorption, Puls und Chirp, CPA, Wärmediffusion, Zwei-Temperatur-Modell, Mehrphotonen und Keldysh, Schwelle (D²-Methode), Effizienz, Inkubation, Überlapp und Hatch
- [x] Labor-Tab mit Formelsammlung (aus den Kapiteln), Konstanten, Faustformeln, Normen und Spielen
- [x] Spiele: Zahlen-Blitz, Schwellenjäger (Bestwerte im Fortschritt, Export/Import)
- [x] Kapitel K02 bis K07, K09 und K11 ausgearbeitet (insgesamt rund 150 Fragen und Karten)

Offen aus Phase 2: Karteikarten-Ansicht pro Kapitel (Blättern ohne SM-2), Statistik-Ansicht, K08/K10/K12.

## Phase 2b · Version 0.3 (erledigt)

- [x] DE/EN-Schalter mit Overlay-Dateien für alle Inhalte ([ADR 0006](adr/0006-zweisprachigkeit.md)), Glossar von 43 auf 131 Begriffe, zweisprachig
- [x] Vokabeltrainer: 262 SM-2-Karten (DE → EN, EN → DE) aus dem Glossar
- [x] Taschenrechner, Rechenweg-Quizart, Kacheln und Ziehen für Zuordnung und Sortieren, Lösung zeigen, Tipps ([ADR 0007](adr/0007-rechnen-am-handy.md)), Rechenwerkstatt
- [x] Neue Kapitel: K00 Werkzeugkasten, K08 Werkstoffe, K10 Sonderverfahren, K12 Wissenschaftliche Praxis, K13 Wissenschaftliches Englisch (neue Stufe E)
- [x] Rechentraining-Lektion in K01 bis K07, K09 und K11 (über 100 neue Fragen)
- [x] Neue Startseite (Wochenstreifen, Weiter-Karte, Schnellzugriffe, Lernpfad als Zeitleiste)

## Phase 2c · Version 0.4 (erledigt)

- [x] Lektionen als Seiten mit Wischgeste, Fortschrittsleiste und Abschlussseite ([ADR 0008](adr/0008-lektionen-als-seiten-und-laborspiele.md))
- [x] Kapitel K14 „Laboralltag an der UKP-Anlage“ mit fünf Laborspielen (Strahljustage, Fokussuche, Leistung, Pulskompressor, Liu-Plot)
- [x] Diagrammfragen (`plot`-Feld) mit Ablese-Cursor, Lektionen „Diagramme lesen“ in K02, K06 und K07

## Phase 2d · Version 0.5 (erledigt)

- [x] Neue Stufe F **Halbleiter-Packaging** mit sechs Kapiteln (K15 bis K20, 26 Lektionen, 133 Fragen und Karten), zweisprachig
- [x] Schwerpunkt auf UKP-Microvias in ABF und FR-4 und auf TGVs für Glaskern-Substrate (Arbeiten der AG alp), dazu Dicing, Stealth Dicing, Plasma und Laser-Debonding
- [x] 45 neue Glossarbegriffe (mit Vokabelkarten), 21 neue Quellen, zwei neue Grafiken (Flip-Chip-BGA im Schnitt, Microvia)
- [x] Diagrammfragen zu Weibull-Auswertung und Lochdurchmesser über Fluenz

Offen aus Phase 2d: Simulation „Microvia-Bohren“ (Taper aus Gauß- und Top-Hat-Profil, Wärmeakkumulation im Burst), Laborspiel zum Prozessfenster im Schichtverbund, Belege aus den Volltexten.

## Phase 2e · Version 0.6 (erledigt)

- [x] Lernpfad als **Forschungspfad** mit sieben Etappen und rotem Faden (Orientierung → Laser-Fundament → UKP-Physik → Abtrag und Werkstoffe → Laser im Packaging → Ins Labor → Forschung, Englisch begleitend); Kapitel-IDs und Lernstände bleiben erhalten
- [x] Feld `bezug` je Kapitel, auf der Kapitelseite als „Wofür du das brauchst“
- [x] Neues Kapitel K21 „Dein Forschungsthema: UKP im Packaging“ (4 Lektionen) und K22 „Erste Versuche: Bohren und Abtragen“ (5 Lektionen), zweisprachig, 51 neue Fragen und Karten
- [x] Glossar: Trepanieren, Wendelbohren, Aspektverhältnis, Laser-Scanning-Mikroskop, Rasterelektronenmikroskop; Definition Perkussionsbohren präzisiert
- [x] App-Icon und Startseiten-Szene mit grünem Laser (515 nm statt Orange), Untertitel „UKP-Ablation im Halbleiter-Packaging“, zwei neue Etappenfarben

Offen aus Phase 2e: Kapitel zur Anlage selbst, sobald Aufbau und Datenblätter vorliegen; eigene Messbilder aus den Vorversuchen in K22.

## Phase 2f · Version 0.7 (erledigt)

- [x] DE/EN-Schalter direkt in jeder Lektion und auf der Kapitelseite; Seite und Scrollposition bleiben beim Umschalten erhalten
- [x] Glossar-Links öffnen ein Nachschlagefenster über der Lektion („Zurück zum Text“ führt an dieselbe Stelle)
- [x] Ausführlichere Erklärungen („Genauer erklärt“, DE/EN) und englische Beispielsätze für 69 Fachbegriffe, auf Vokabelkarten mit Text in der anderen Sprache zum Aufklappen
- [x] Neun neue Abbildungen (Kaustik, Lambert-Beer, ns vs. UKP, CPA, Mehrphotonen, Lawine, D²-Plot, Scanraster, SLE); alle Abbildungen zweisprachig (`src_en`)

## Phase 2g · Version 0.8 (erledigt)

- [x] Faktencheck aller Kapitel gegen die Literatur (November 2026): Quellenliste per Crossref geprüft und um DOIs ergänzt, 33 neue Quellen, Korrekturen in K01, K07, K08, K10, K14, K18, K20 und im Glossar (Details in `docs/offene-punkte.md`)
- [x] Neues Kapitel K23 „Einstieg: erste Studien an Quarzglas und COC“ (6 Lektionen, 31 Fragen, 12 Karten, zweisprachig) auf Basis der Veröffentlichungen der AG alp
- [x] K18 um die TGV-Arbeit der AG alp (Franz et al. 2025) und den Stand der Glaskern-Substrate 2026 ergänzt
- [x] Glossar: COC, Glasübergangstemperatur, Rückseitenabtrag, Borosilikatglas, Abtragseffizienz; Burst-Mode, Inkubation, LIPSS, SLE und Quarzglas überarbeitet

Offen aus Phase 2g: Angaben zur eigenen Anlage und zu den Proben (Glassorte, COC-Typ) in K23 eintragen, sobald sie bekannt sind; eigene Messbilder der Einstiegsversuche.

## Phase 2h · Version 0.9 (erledigt)

- [x] Neues Kapitel K24 „Vom Krater zur Fläche: Versuche auswerten“ (6 Lektionen, 23 Fragen, 14 Karten, zweisprachig): Fluenz eindeutig angeben, D²- und Tiefenmethode mit Gültigkeitsprüfung, Inkubation, Tiefe pro Überfahrt aus Kraterkennwerten, Effizienz und flaches Optimum, Rauheit, Textur und Defokus, selbstprüfende Versuche
- [x] Erklär-Karten (`karte` mit `punkte`): erst selbst erklären, dann Kernpunkte abhaken, Bewertungsvorschlag
- [x] Schwachstellen üben (Wiederholen-Tab und Startseite) und „Kapitel üben“ auf der Kapitelseite; Übungsrunden verschieben den SM-2-Plan nur bei Fehlern
- [x] Privates Inhaltspaket: eigene Kapitel aus einer lokalen Datei importieren (Etappe P), mit Validator (`--paket`), siehe ADR 0009
- [x] Einheitliche Notation: Pulsabstand $\Delta x$, Hatch $h$, Abtragtiefe $z$, effektive Eindringtiefe $\delta$ (K00, K07, K09, K22, K23, Glossar, Abbildung Scanraster, Simulationen); K23 an den Stand nach den ersten Versuchen angepasst

Offen aus Phase 2h: Erklär-Karten auch in älteren Kapiteln ergänzen.

## Phase 2i · Version 0.10 (erledigt)

- [x] **Mittelfluenz in der ganzen App** ([ADR 0010](adr/0010-mittelfluenz.md)): Texte, Fragen, Formeln, Simulationen, Spiele und Glossar; Hinweis auf die Definition an jeder Stelle, an der eine Fluenz steht; der Validator prüft das
- [x] Zweiter Faktencheck (Dezember 2026) an Volltexten und Kurzfassungen: 29 neue Quellen (jetzt 104), ungeprüfte Blöcke von 144 auf 55, ungeprüfte Glossarbegriffe von 38 auf 18; sachliche Fehler in K07 und K14 behoben (siehe `docs/offene-punkte.md`)
- [x] **107 Abbildungen** statt 16 ([ADR 0011](adr/0011-abbildungen-aus-code.md)): jede Theorie-Lektion hat mindestens eine Abbildung, Simulation oder ein Laborspiel; schrittweiser Aufbau, antippbare Bauteile mit Selbsttest, Bewegung, Vollbild mit Zoom
- [x] **23 Simulationen** statt 11, nach Themen gruppiert, mit „Probier aus“-Aufgaben samt Lösung. Neu: Mittel- und Spitzenfluenz, Modenkopplung, Keldysh, Plasma und kritische Dichte, Wärmeakkumulation, Scanner mit und ohne f-Theta-Linse, Bessel-Strahl, Autokorrelation, Waferkarte, Verzug, Weibull, Ausbeute
- [x] **Neue Lektion** „TGV: neue Bohrverfahren und das Füllen“ (K18) nach Balage et al. 2025, Zhang et al. 2025 und Park et al. 2026; Abschnitt „Tief abtragen: den Fokus nachführen“ (K23) nach Mücke et al. 2026
- [x] **Literaturverzeichnis:** Im Text genannte Arbeiten sind antippbar (Titel, Autoren, DOI, Kapitel), jedes Kapitel zeigt alle zitierten Quellen, durchsuchbare Gesamtliste unter Glossar → Literatur
- [x] Bedienung: Nachlesen zur Frage in der Wiederholung, Abschlussseite mit offenen Fragen und Kernpunkten, Rechner-Knopf in den Leisten statt schwebend, Fenster per Ziehen schließen, Formeln passen sich der Breite an
- [x] Code: Stile nach Themen geordnet, Quizarten und Simulations-Baukasten in eigene Module geteilt, Naturkonstanten an einer Stelle (CODATA 2022), Tests für Simulationen, Zahlenformat, Textauszeichnung und Quellenverweise

Offen aus Phase 2i: Erklär-Karten in den älteren Kapiteln; die übrigen 55 ungeprüften Blöcke (vor allem Packaging-Grundlagen, siehe `docs/offene-punkte.md`).

## Phase 3 · Vertiefung

- Weitere Simulationen: LIPSS-Periode, Microvia-Bohren (Taper aus Gauß- und Top-Hat-Profil)
- Suche über Kapitel, Notizen
- Karteikarten-Ansicht pro Kapitel, Statistik-Ansicht

## Phase 4 · Eigene Literatur und Experimente

- Inhalte aus Zotero-Export, Ergebnisse der ersten Experimente
- Evtl. FSRS als Scheduler-Alternative zu SM-2 (siehe ADR 0004)
