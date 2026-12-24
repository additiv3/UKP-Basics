# ADR 0012 · Zuerst nachschlagen, alles offen

**Status:** angenommen (Version 0.11). Ergänzt [ADR 0005](0005-labor-simulationen-spiele.md) (Labor) und [ADR 0008](0008-lektionen-als-seiten-und-laborspiele.md) (Lektionen als Seiten).

**Kontext:** Die App war als Kurs gebaut. Kapitel öffneten sich nacheinander, die Startseite zeigte XP, Serie und die nächste Lektion, und jede Lektion war eine Folge von Seiten mit Fragen dazwischen. Zum Einstieg passte das. Wer schon im Thema steckt, will etwas anderes: kurz nachsehen, wie die Schwelle definiert ist, welche Formel gilt und was passiert, wenn man an einem Regler dreht. Dazu kam ein neues Handy ohne alten Lernstand, auf dem fast alles gesperrt war.

**Entscheidung:**

- **Keine Sperren.** Alle Kapitel und Lektionen sind immer offen. Voraussetzungen stehen auf der Kapitelseite nur als Hinweis („Baut auf“).
- **Startseite zum Nachschlagen:** oben die Suche, darunter zuletzt Geöffnetes, sechs Knöpfe (Formeln, Glossar, Konstanten, Normen, Quellen, Rechner), die wichtigsten Themen, die Animationen und alle Kapitel nach Etappen. Welche Themen dort stehen, legt der Stern an jedem Thema fest.
- **Themenseiten** (`content/themen.json`): Ein Thema bündelt Erklärung, „So nutzt du es“, Formel, Bild und Animation auf einer Seite und verweist auf Lektionen, Begriffe und verwandte Themen. Formel, Bild und Animation sind Verweise auf Blöcke der Kapitel, sie werden nicht kopiert.
- **Suche** über Themen, Lektionen, Formeln, Begriffe, Animationen, Bilder, Normen, Konstanten und Quellen (`src/core/searchindex.js`), überall mit `/` oder Strg+K. Sie läuft im Speicher und offline.
- **Lektionen als Lesetext**, durchgehend zum Scrollen und mit Sprungmarken. „Mit Fragen“ zeigt dieselbe Lektion wie bisher Seite für Seite. Die App merkt sich die Wahl.
- **Vier Bereiche:** Start, Kapitel, Labor, Üben. XP, Serie, Tagesziel und fällige Fragen stehen nur unter „Üben“.

**Alternativen:** ein Schalter „Alles freischalten“ in den Einstellungen (löst nur die Sperre, nicht das Suchen); roter Faden als Startseite mit Suche darüber (Nachschlagen bleibt ein Umweg); Themenseiten mit eigenen Texten und Bildern (doppelte Pflege, Zahlen laufen auseinander).

**Folgen:** Der gespeicherte Stand bleibt gültig: Alte Freischaltungen werden beim Laden verworfen, Antworten, XP und Übungsplan bleiben. Neu gemerkt werden gelesene Lektionen (`read`), die Themen der Startseite und die Ansicht der Lektionen. Alte Adressen wie `#/labor/formeln` leiten weiter. Ein neues Thema ist ein Eintrag in `themen.json` und `en/themen.json`; der Validator prüft alle Verweise.
