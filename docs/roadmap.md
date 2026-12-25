# Roadmap

Was die App kann, seit wann, und was als Nächstes sinnvoll ist. Einzelheiten je Version stehen in den Commits, Begründungen in den [ADRs](adr/).

## Versionen

| Version | Datum | Was dazukam |
|---|---|---|
| 0.11.2 | Dezember 2026 | Knopfleisten in Animationen und Lektionen passen auf Handys ab 320 px, auch auf Englisch |
| 0.11.1 | Dezember 2026 | Dritter Faktencheck: 2 statt 67 ungeprüfte Blöcke, 69 neue Quellen, Korrekturen siehe [offene Punkte](offene-punkte.md) |
| **0.11** | Dezember 2026 | **Zuerst nachschlagen, alles offen** ([ADR 0012](adr/0012-nachschlagen-zuerst.md)), siehe unten |
| 0.10 | 23.12.2026 | Mittelfluenz in der ganzen App ([ADR 0010](adr/0010-mittelfluenz.md)), 107 Abbildungen aus Code ([ADR 0011](adr/0011-abbildungen-aus-code.md)), 23 Simulationen mit Aufgaben, antippbare Quellen, zweiter Faktencheck |
| 0.9 | 10.12.2026 | K24 „Versuche auswerten“, Erklär-Karten, Schwachstellen üben, privates Inhaltspaket ([ADR 0009](adr/0009-private-inhaltspakete.md)) |
| 0.8 | 17.11.2026 | Faktencheck aller Kapitel gegen die Literatur, K23 zu Quarzglas und COC |
| 0.7 | 11.11.2026 | Glossar-Fenster über der Lektion, DE/EN-Schalter in jeder Lektion, neun neue Abbildungen |
| 0.6 | 08.11.2026 | Roter Faden in Etappen, K21 „Dein Forschungsthema“, K22 zum Planen von Versuchen |
| 0.5 | 05.11.2026 | Halbleiter-Packaging: K15 bis K20 |
| 0.4 | 26.10.2026 | Lektionen als Seiten ([ADR 0008](adr/0008-lektionen-als-seiten-und-laborspiele.md)), Laboralltag K14 mit fünf Spielen, Diagrammfragen |
| 0.3 | 20.10.2026 | Zweisprachig ([ADR 0006](adr/0006-zweisprachigkeit.md)), Vokabeltrainer, Taschenrechner ([ADR 0007](adr/0007-rechnen-am-handy.md)), K00, K08, K10, K12, K13 |
| 0.2 | 14.10.2026 | Labor mit elf Simulationen ([ADR 0005](adr/0005-labor-simulationen-spiele.md)), Formelsammlung, Normen, Spiele, K02 bis K07, K09, K11 |
| 0.1 | 14.10.2026 | Gerüst: Router, Speicher mit Export, SM-2, Blocktypen, offline nutzbar, K01 |

## Version 0.11 im Einzelnen

**Bedienung**
- Alle Kapitel und Lektionen sind immer offen.
- Neue Startseite: Suche, zuletzt Geöffnetes, Nachschlage-Knöpfe, „Das Wichtigste“, Animationen, alle Kapitel auf einen Blick.
- 39 Themenseiten in acht Gruppen: Erklärung, „So nutzt du es“, Formel, Bild und Animation auf einer Seite. Der Stern legt fest, was auf der Startseite steht.
- Suche über Themen, Begriffe, Formeln, Animationen, Bilder, Textstellen, Normen und Quellen.
- Lektionen öffnen als Lesetext mit Kurzfassung und Sprungmarken, „Mit Fragen“ bleibt als Umschalter.
- XP, Serie, Tagesziel und fällige Fragen stehen nur noch unter „Üben“.
- „Zurück“ führt an die Stelle, von der du kamst.
- Alle Abbildungen als Galerie im Labor.
- Passt auf Handys ab 320 px Breite, iPhone und Android.

**Animationen:** 31 statt 23. Neu sind „Ein Puls in Zeitlupe“, „Fläche abtragen“, „Defokus in der Tiefe“, „Linienanfang und Skywriting“, „Vom Höhenprofil zum Rauheitswert“, „Warum Löcher konisch werden“, „Eine Energie, viele Pulse“ (Burst) und „Riffel lesen“ (LIPSS). „Schwelle und D²-Methode“ zeigt jetzt auch, wie sehr die Wahl des Kraterrands das Ergebnis verschiebt.

**Inhalte**
- Alle 25 Kapitel in beiden Sprachen überarbeitet: kürzer, klarer, besser zum Nachlesen. Zahlen, Quellen und Frage-IDs sind geblieben.
- Jede Lektion hat eine Kurzfassung in einem oder zwei Sätzen.
- K22 heißt jetzt „Versuche planen: Bohren und Abtragen“, K23 „Quarzglas und COC abtragen“. Die Planung der ersten Wochen ist entfallen.
- 72 Formeln in der Sammlung, jetzt auch die Grundformeln aus K01, geordnet vom Puls bis zum Versuch.

**Code:** Animationen und Spiele tragen Titel und Kurztext in `content/labor.json` statt im Modul, die Suche ist ein eigener Index, Freischalt-Logik ist entfernt, der Validator prüft Themen und Labor-Listen, der Sprachtest findet auch Texte in Bedingungen und Listen.

## Als Nächstes sinnvoll

- Erklär-Karten (erst selbst erklären, dann Kernpunkte abhaken) auch in den älteren Kapiteln, bisher vor allem in K24.
- Laborablauf in K14 mit der Betriebsanweisung der Arbeitsgruppe abgleichen, siehe [offene Punkte](offene-punkte.md).
- Kapitel zur Anlage und eigene Messbilder. Was unveröffentlicht ist, kommt in das private Inhaltspaket.
- Statistik zum Üben und FSRS als Alternative zu SM-2 ([ADR 0004](adr/0004-sm2-wiederholung.md)), falls das Üben wieder mehr Gewicht bekommt.
