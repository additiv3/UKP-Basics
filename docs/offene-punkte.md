# Offene Punkte

Stand: Version 0.11, Dezember 2026.

## Was „geprüft“ in der App bedeutet

Ein Block ohne das Zeichen „ungeprüft“ ist entweder eine Herleitung aus Definitionen oder an der genannten Quelle bestätigt, und zwar an deren **Volltext oder Kurzfassung**. Im Volltext nachgeschlagen sind die Zahlen, die mit Version 0.10 dazukamen (u. a. Schwarz 2023 (Dissertation), Marks et al. 2022, García-Lechuga et al. 2023, Guilberteau et al. 2024, Balage et al. 2025, Zhang et al. 2025, Mücke et al. 2026, Park et al. 2026), und die Arbeiten der AG alp zum Bohren in K18. Viele ältere Angaben sind nur an der Kurzfassung geprüft. **Vor dem Zitieren in der eigenen Arbeit also immer den Volltext lesen.**

**Ungeprüft sind noch** 67 Blöcke, 18 Glossarbegriffe und 3 Themen (Packaging, Wärmeausdehnung und Verzug, Bohrstrategien). In Version 0.10 waren es 55 Blöcke. Es sind mehr geworden, weil längere Texte jetzt in kürzere Blöcke geteilt sind und kurze Überblicke dazukamen. Ungeprüfte Zahlen sind nicht dazugekommen.

| Kapitel | Blöcke |
|---|---|
| K15 bis K20, Packaging | 39 |
| K22 bis K24, Versuche | 11 |
| K03, K04, K08 bis K11, K14 | 13 |
| K21, Forschungsthema | 4 |

## Weiter offen

- **Grundlagenwissen ohne Primärquelle:** Der größte Teil der 67 Blöcke ist Überblickswissen, vor allem zum Packaging (K15 bis K20) und zur Laborpraxis (K14, K22). Hier fehlt ein Lehrbuch als Beleg, z. B. Tummala.
- **Sättigungsmodell der Inkubation** (K23, k23.l02.b05): Die Gleichung wird Ashkenasi et al. (1999) zugeschrieben, am Volltext prüfen.
- **Mücke et al. 2026** (K23, Nachfokussieren): Die Arbeit nennt 1,48 J/cm², sagt aber nicht ausdrücklich, ob das die Mittel- oder die Spitzenfluenz ist. In der Gruppe klären.
- **Bischoff et al. 2022** (K23, k23.q02) nennt für 1030 nm sechs Photonen. Aus der dort angegebenen Bandlücke von etwa 4 eV folgen rechnerisch vier. In der Gruppe klären.
- **Quarzglas** (K23, Steckbrief): für die eigenen Proben das Datenblatt der tatsächlichen Sorte verwenden.
- **Glaskern-Substrate** (K18): Stand Dezember 2026 aus der Fachpresse, ändert sich schnell.
- **Franz et al. 2023 (UV, Top-Hat):** Zeitschrift oder Tagungsband und DOI nachtragen.
- **Partner der AG alp** (K20, k20.q13): Die Autorenliste ist bestätigt, die Zuordnung zu Einrichtungen nicht.
- **Normen** (Start → Normen): Titel sind sinngemäß wiedergegeben. Wortlaut und Ausgabestand vor dem Zitieren im Normenverzeichnis der Hochschule prüfen.
- **Englische Texte** sind Fachübersetzungen nach dem Glossar. Auffällige Formulierungen direkt in `content/en/` korrigieren.

## Rechte und Vertrauliches

- **Eigene Messwerte** kommen nicht in dieses öffentliche Repo, sondern in das private Inhaltspaket ([ADR 0009](adr/0009-private-inhaltspakete.md)). Öffentliche Kapitel, Fragen und Animationen rechnen mit frei gewählten Zahlen.
- **Logo der AG alp:** Seine Formensprache (Kristall, Laserstrahl mit Lichtpunkt) war Anregung für das App-Symbol. Das Original wird nicht verwendet, Kristall, Strahl und Pulse sind eine eigene Zeichnung (`tools/gen_icons.py`).
- **Bilder:** Alle Abbildungen sind selbst gezeichnet ([ADR 0011](adr/0011-abbildungen-aus-code.md)). Fotos und Mikroskopbilder brauchen eine klare Lizenz oder sind eigene.

## Verlauf der Faktenprüfung

**Version 0.11.** Alle Texte neu gefasst, Zahlen und Quellen dabei beibehalten. Nachgezogen: Beim Burst stieg die Effizienz bei Yang et al. (2023) **auf** etwa das 1,6-Fache, nicht um den Faktor 1,6 zusätzlich. Der Kontrast in der LIPSS-Animation folgt der Übertragungsfunktion eines idealen Objektivs.

**Version 0.10.** Zweiter Faktencheck an Volltexten und Kurzfassungen, ungeprüfte Blöcke von 144 auf 55. Korrigiert:
- K07, Wärmeakkumulation: Das Kriterium stand verkehrt herum. Wärme sammelt sich, wenn sie zwischen zwei Pulsen nicht aus dem Fleck fließt, also $f\gtrsim D/w_0^2$.
- K06, Keldysh-Parameter: Der Übergang liegt bei $\gamma\approx1$, nicht 1,5.
- K08: „Kürzere Wellenlänge, niedrigere Schwelle“ gilt nicht pauschal. Bei Quarzglas und Saphir bleibt die Schwelle vom Sichtbaren bis ins mittlere Infrarot fast gleich (García-Lechuga et al. 2023). Bandlücken: 4H-SiC 3,23 eV, AlN 6,2 eV, Saphir 8,8 eV.
- K10, SLE: Selektivität rund 2100 bei 606 µm/h (Guilberteau et al. 2024).
- K14: Lage des Minimums am Abschwächer (45° nach dem Maximum, halbe Leistung bei 22,5°).

**Version 0.8.** Quellenliste per Crossref geprüft. Festgehalten:
- Franz et al. 2022 und 2023 (FR-4, ABF): 19,5 % weniger Taper, 16,7 % kürzere Bohrzeit. Die 18,2 % (Top-Hat plus Burst) stammen aus der Arbeit mit UV-ps-Pulsen.
- Jee et al. 1988: Das Potenzgesetz der Inkubation wurde an Metall-Einkristallen mit 10-ns-Pulsen aufgestellt (S ≈ 0,92).
- LIPSS auf Quarzglas liegen parallel zur Polarisation (Höhm et al. 2012).
- K01: Intensitäten in der Materialbearbeitung liegen bei rund 10¹³ W/cm². Mehr als 10¹⁴ W/cm² gelingt nur mit Pulsen unter 10 fs (Lenzner et al. 1998).

### Geänderte Antworten durch die Mittelfluenz (seit Version 0.10)

Bis Version 0.9 rechnete die App mit der Spitzenfluenz ([ADR 0010](adr/0010-mittelfluenz.md)). Bei diesen 14 Fragen ist deshalb eine andere Zahl richtig als früher:

| Frage | vorher | jetzt |
|---|---|---|
| k00.q18 | 2,8 J/cm² | 1,4 J/cm² |
| k00.q22 | 1,59 J/cm² | 0,796 J/cm² |
| k01.q08 | 3,18 J/cm² | 1,59 J/cm² |
| k01.q17 | 1,27 J/cm² | 0,637 J/cm² |
| k02.q02 | 4,07 J/cm² | 2,04 J/cm² |
| k07.q13 | 0,509 J/cm² | 0,255 J/cm² |
| k12.q03 | 3 J/cm² | 1,5 J/cm² |
| k14.q19 | 0,177 J/cm² | 0,0884 J/cm² |
| k17.q13 | 1,885 µJ | 3,77 µJ |
| k17.q14 | 0,628 µJ | 1,257 µJ |
| k22.q07 | 0,159 J/cm² | 0,0796 J/cm² |
| k23.q06 | 12,73 J/cm² | 6,37 J/cm² |
| k24.q01 | 7,64 J/cm² | 3,82 J/cm² |
| k24.q06 | 3,93 J/cm² | 1,97 J/cm² |

Durch belegte Bandlücken änderten sich außerdem k08.q01 (Aluminiumnitrid statt Siliziumnitrid), k08.q05 (376 → 384 nm) und k08.q06 (5 → 6 Photonen).
