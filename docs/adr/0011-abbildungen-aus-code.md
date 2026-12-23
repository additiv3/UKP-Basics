# ADR 0011 · Abbildungen aus Code, mit Lesehilfen

**Status:** angenommen (Version 0.10)

**Kontext:** Bis Version 0.9 hatte die App 16 Abbildungen, alle in einem einzigen Skript gezeichnet und ohne Prüfung auf überlappende Beschriftungen. Die meisten Lektionen bestanden nur aus Text. Ein Bild hilft beim Lernen außerdem mehr, wenn man etwas mit ihm tun kann.

**Entscheidung:**

- **Zeichnung = Python-Funktion** in `tools/figures/<thema>.py` mit dem Baukasten `tools/figures/kit.py`. `tools/gen_figures.py` schreibt daraus `assets/figures/<name>.svg` und `<name>.en.svg` und meldet Texte, die sich überlappen oder aus dem Bild ragen. `--check` läuft im Validator und damit in der CI.
- **340 Einheiten breit:** Eine Einheit entspricht auf dem iPhone etwa einem Pixel, Schriftgrößen sind also so groß wie gezeichnet.
- **Farben nur über Klassen** (`src/styles/figures.css`), nie als Wert. Die SVGs werden eingebettet und folgen so Hell und Dunkel. Ein Werkstoff hat in jeder Abbildung dieselbe Farbe.
- **Lesehilfen im Block:** `schritte` baut das Bild Schritt für Schritt auf, `teile` macht Bauteile antippbar und bietet einen Selbsttest („Teste dich“). Der Validator vergleicht beides mit der Zeichnung.
- **Bewegung** über CSS-Klassen (`f.anim("flow")` …). Sie läuft nur, solange das Bild sichtbar ist, lässt sich anhalten und respektiert „Bewegung reduzieren“. Das Standbild muss für sich verständlich sein.
- **Vollbild** für jede Abbildung mit Zoom per Finger, Doppeltippen oder Mausrad (`src/ui/panzoom.js`).
- **Simulationen** folgen demselben Gedanken: Der Baukasten `src/sims/kit/` ist in `canvas`, `plot` und `controls` geteilt, jede Simulation bringt Aufgaben der Form „Frage? (Antwort.)“ mit, und ihre Rechenfunktionen sind exportiert und getestet (`tests/sims.test.js`).

**Alternativen:** Zeichenprogramm (Farben und Übersetzung von Hand, keine Prüfung); Diagrammbibliothek zur Laufzeit (große Abhängigkeit, für Schemata ungeeignet); fertige Abbildungen aus Veröffentlichungen (Rechte).

**Folgen:** 107 Abbildungen (Version 0.10), jede Theorie-Lektion hat mindestens eine Abbildung, Simulation oder ein Laborspiel. Eine neue Abbildung braucht eine Zeichenfunktion und einen Block; Anleitung in `docs/inhalte-schreiben.md`.
