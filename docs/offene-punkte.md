# Offene Punkte

## Zu liefern oder zu entscheiden

| Thema | Stand |
|---|---|
| **alp-Logo** | Die Formensprache des Logos der AG alp (facettierter, abgerundeter Kristall in Cyan, Laserstrahl mit Lichtpunkt) diente als Anregung für das App-Icon. Das Original wird nicht verwendet (Marken- und Nutzungsrechte der Hochschule); Kristall, Strahl, Pulse und Plume sind eine eigene Zeichnung (`tools/gen_icons.py`). Wenn die Hochschule eine offizielle Nutzung erlaubt, kann das Original ergänzt werden. |
| **GitHub Pages** | Repo ist öffentlich, Pages aus `main`. Persönliche Projektnotizen (Stelle, Betreuung, Vorwissen) liegen nur lokal und sind nicht im Repo. |
| **Fotos** | Alle Abbildungen sind selbst gezeichnet (`tools/figures/`, [ADR 0011](adr/0011-abbildungen-aus-code.md)) oder Simulationen (`src/sims/`). Fotos oder Mikroskopaufnahmen (Krater, Anlage) brauchen eine klare Lizenz bzw. eigene Bilder. |
| **Eigene Messwerte** | Unveröffentlichte Werte aus den eigenen Versuchen kommen nicht ins öffentliche Repo, sondern in das private Inhaltspaket ([ADR 0009](adr/0009-private-inhaltspakete.md)), das im Wissensordner liegt und auf dem Gerät importiert wird. Öffentliche Kapitel (K22 bis K24) rechnen mit frei gewählten Zahlen. |
| **Englische Texte** | Die Übersetzungen sind Fachübersetzungen (Fachbegriffe nach Glossar). Auffällige Formulierungen bitte direkt in `content/en/` korrigieren. |

## Stand der Faktenprüfung (Version 0.10, Dezember 2026)

**Was „geprüft“ in der App bedeutet.** Ein Block ohne Badge „ungeprüft“ ist entweder eine Herleitung aus Definitionen oder an der genannten Quelle bestätigt, und zwar an deren **Volltext oder Kurzfassung**. Zahlen, die mit Version 0.10 neu dazukamen, sind im Volltext nachgeschlagen, soweit er vorlag (u. a. Schwarz 2023 (Dissertation), Marks et al. 2022, García-Lechuga et al. 2023, Guilberteau et al. 2024, Balage et al. 2025, Zhang et al. 2025, Mücke et al. 2026, Park et al. 2026). Die Arbeiten der AG alp zum Bohren in K18 (Franz et al. 2022, 2023 zu ABF, 2025) sind ebenfalls am Volltext geprüft. Viele andere ältere Angaben sind nur an der Kurzfassung geprüft. Vor dem Zitieren in der eigenen Arbeit also immer den Volltext lesen.

**Stand:** 55 Blöcke tragen noch das Badge „ungeprüft“ (Version 0.9: 144), im Glossar 18 Begriffe (38). Die Quellenliste hat 104 Einträge (76).

### Umstellung auf Mittelfluenz: geänderte Antworten

Bis Version 0.9 rechnete die App mit der Spitzenfluenz, jetzt überall mit der Mittelfluenz $F=E_\mathrm{p}/(\pi w_0^2)$ ([ADR 0010](adr/0010-mittelfluenz.md)). Bei diesen 14 Rechenfragen ist deshalb eine andere Zahl richtig. IDs und Lernstände bleiben.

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

k24.q02, k24.q03 und die Zuordnungen k01.q20 und k24.q17 fragen jetzt nach der Mittel- statt nach der Spitzenfluenz. Bei k07.q11, k14.q12 und k18.q23 ändert sich nur das Formelzeichen, nicht das Ergebnis.

Durch belegte Bandlücken ändern sich außerdem k08.q01 (Aluminiumnitrid statt Siliziumnitrid), k08.q05 (376 → 384 nm) und k08.q06 (5 → 6 Photonen).

### Korrigiert in Version 0.10

- **K07, Wärmeakkumulation:** Das Kriterium stand verkehrt herum. Wärme sammelt sich, wenn sie zwischen zwei Pulsen nicht aus dem Fleck fließt: $\sqrt{D/f}\lesssim w_0$, also $f\gtrsim D/w_0^2$.
- **K14:** k14.q10 nannte das Minimum an der falschen Stelle (es liegt 45° nach dem Maximum, halbe Leistung bei 22,5°); in k14.q15 waren Zeichen beschädigt.
- **K06, Keldysh-Parameter:** Der Übergang zwischen Mehrphotonen- und Tunnelionisation liegt bei $\gamma\approx1$, nicht 1,5.
- **K08, Wellenlänge und Schwelle:** „Kürzere Wellenlänge, niedrigere Schwelle“ gilt nicht pauschal. Bei Quarzglas und Saphir bleibt die Schwelle vom Sichtbaren bis ins mittlere Infrarot fast gleich (García-Lechuga et al. 2023). Die zweite Lücke von k08.q08 fragt deshalb jetzt nach der Art der Absorption.
- **K10, SLE:** Selektivität rund 2100 bei 606 µm/h (Guilberteau et al. 2024) statt einer Zahl aus zweiter Hand.
- **K07, Spallation:** Mechanismus nach Zhigilei et al. (2009); dass er im Mehrpulsbetrieb zusammenbricht, zeigen Redka et al. (2026, Preprint).
- **K08, Bandlücken:** 4H-SiC 3,23 eV, AlN 6,2 eV, Saphir 8,8 eV, mit Quelle.
- **Englische Fassung:** Formelblöcke zeigten das deutsche Komma („1,414“) und einzelne deutsche Wörter („Lawine“). Beides folgt jetzt der Sprache.
- **Konstanten:** CODATA 2022 statt 2018 (ε₀ und mₑ ändern sich erst in der zehnten bzw. neunten Stelle).

### Neu belegt

- Einzelpulsschwelle von Quarzglas bei 160 bis 260 fs: 2,4 bis 4,5 J/cm² als Spitzenfluenz, also 1,2 bis 2,3 J/cm² Mittelfluenz.
- Die Inkubation sättigt an Quarz ab etwa 100 Pulsen (De Palo et al. 2022).
- Bruchfestigkeit vereinzelter Chips: gesägt 260 bis 1240 MPa, Plasma 1306 MPa, Stealth Dicing bis 2170 MPa (Marks et al. 2022).
- TGV (K18, neue Lektion): GHz-Burst-Bohren, Zwei-Puls-Bohren und Kupferfüllung (Balage et al. 2025, Zhang et al. 2025, Park et al. 2026).
- Tiefer Abtrag mit Nachfokussieren (K23, Mücke et al. 2026).

### Weiter offen

- **Grundlagenwissen ohne Primärquelle:** Der größte Teil der 55 Blöcke beschreibt Überblickswissen ohne Zahlen, vor allem zum Packaging (K15 bis K20) und zur Laborpraxis (K09, K11, K14, K22). Hier fehlt ein Lehrbuch als Beleg, z. B. Tummala.
- **Sättigungsmodell der Inkubation** (K23, k23.l02.b05): Die Gleichung wird Ashkenasi et al. (1999) zugeschrieben; am Volltext prüfen.
- **Mücke et al. 2026** (K23): Die Arbeit nennt 1,48 J/cm², sagt aber nicht ausdrücklich, ob das die Mittel- oder die Spitzenfluenz ist. In der Gruppe klären.
- **Bischoff et al. 2022** (K23, k23.q02) nennt für 1030 nm sechs Photonen; aus der dort angegebenen Bandlücke von etwa 4 eV folgen rechnerisch vier. In der Gruppe klären.
- **Datenblattwerte von Quarzglas** (K23, Steckbrief): für die eigenen Proben das Datenblatt der tatsächlichen Sorte verwenden.
- **Glaskern-Substrate** (K18): Stand Dezember 2026 aus der Fachpresse, ändert sich schnell.
- **Franz et al. 2023 (UV, Top-Hat):** Zeitschrift bzw. Tagungsband und DOI nachtragen.
- **Partner der AG alp** (K20, k20.q13): Die Autorenliste ist bestätigt, die Zuordnung zu Einrichtungen nicht.
- **Normen** (Labor → Referenz): Ausgabestände vor dem Zitieren im Normenverzeichnis der Hochschule prüfen.

### Frühere Prüfungen (Version 0.8, weiter gültig)

- Bibliografische Angaben der Quellenliste per Crossref geprüft; DOIs sind eingetragen, wo Crossref einen liefert.
- Franz et al. 2022 und 2023 (FR-4, ABF): 2 ps günstig, 19,5 % Taper-Reduktion, 16,7 % kürzere Bohrzeit. Die 18,2 % (Top-Hat plus Burst) stammen aus der Arbeit mit UV-ps-Pulsen.
- Ostholt et al. 2014: rund 5000 TGV/s, Glasdicken 50 bis 200 µm, Durchmesser 10 bis 50 µm, Taper unter 5°.
- Jee et al. 1988: Das Potenzgesetz der Inkubation wurde an Metall-Einkristallen mit 10-ns-Pulsen aufgestellt (S ≈ 0,92). In K07 ist das so eingeordnet.
- Burst-Mode: Kerse et al. 2016 sowie die Arbeiten der AG alp an Quarzglas (Schwarz et al. 2021, Yang et al. 2023).
- LIPSS auf Quarzglas liegen parallel zur Polarisation (Höhm et al. 2012).
- K14: Die Kurve des Abschwächers aus λ/2-Platte und Polarisator wiederholt sich alle 90° Plattendrehung.
- K01: Intensitäten in der Materialbearbeitung liegen bei rund 10¹³ W/cm²; mehr als 10¹⁴ W/cm² gelingt nur mit Pulsen unter 10 fs (Lenzner et al. 1998).
