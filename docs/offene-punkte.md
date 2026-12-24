# Offene Punkte

Stand: Version 0.11.1, Dezember 2026.

## Was „geprüft“ in der App bedeutet

Ein Block ohne das Zeichen „ungeprüft“ ist entweder eine Herleitung aus Definitionen oder an der genannten Quelle bestätigt, und zwar an deren **Volltext oder Kurzfassung**. Im Volltext nachgeschlagen sind die Zahlen, die mit Version 0.10 dazukamen (u. a. Schwarz 2023 (Dissertation), Marks et al. 2022, García-Lechuga et al. 2023, Guilberteau et al. 2024, Balage et al. 2025, Zhang et al. 2025, Mücke et al. 2026, Park et al. 2026), und die Arbeiten der AG alp zum Bohren in K18. Viele ältere Angaben sind nur an der Kurzfassung geprüft. **Vor dem Zitieren in der eigenen Arbeit also immer den Volltext lesen.**

Auch von den Quellen aus Version 0.11.1 war ein Teil nur als Kurzfassung zugänglich, z. B. Hu et al. 2009, Rabie et al. 2018, Barcikowski et al. 2009, Račiukaitis 2021, Berényi 2026 und Franz et al. 2023 (UV, Top-Hat).

**Ungeprüft sind noch 2 Blöcke**, beide in K14: die Reihenfolge am Labortag (k14.l01.b01) und die vier Prüfpunkte vor dem ersten Puls (k14.c01). Sie beschreiben den Ablauf im eigenen Labor. Dafür gelten Betriebsanweisung und Unterweisung der Arbeitsgruppe, eine Veröffentlichung kann das nicht belegen. Glossar und Themen sind vollständig belegt.

| Version | Blöcke | Glossarbegriffe | Themen |
|---|---|---|---|
| 0.11 | 67 | 18 | 3 |
| **0.11.1** | **2** | **0** | **0** |

## Weiter offen

- **Laborablauf** (K14, k14.l01.b01 und k14.c01): mit der Betriebsanweisung der Arbeitsgruppe abgleichen, dann `verifiziert` setzen.
- **Mücke et al. 2026** (K23, k23.l03.b05): Die 1,48 J/cm² sind in Gl. (3) der Arbeit der Höchstwert des Gauß-Profils, also die Spitzenfluenz. Nachgerechnet ergibt das 7,0 bis 8,6 J/cm² aufsummierte Fluenz, das ist der Bereich in Abb. 4b. Wäre es die Mittelfluenz, kämen 14 bis 17 J/cm² heraus. Umgerechnet sind es 0,74 J/cm² Mittelfluenz. Die Pulsenergie fehlt in der Arbeit, deshalb in der Gruppe bestätigen lassen.
- **Bischoff et al. 2022** (K23, k23.q02): Im Volltext stehen für 1030 nm sechs Photonen, aus der dort genannten Bandlücke von 4 eV folgen rechnerisch vier. Den Grund in der Gruppe klären.
- **Quarzglas** (K23, Steckbrief): Die Werte stammen aus dem Datenblatt von Corning HPFS 7980. Für die eigenen Proben das Datenblatt der tatsächlichen Sorte verwenden.
- **Glaskern-Substrate** (K18, k18.l04.b05): Stand Dezember 2026 aus Firmenmeldungen und Fachpresse, ändert sich schnell.
- **Normen** (Start → Normen): Die Titel sind mit den Einträgen von DIN Media und BSI abgeglichen, der deutsche von DIN EN 60825-1 mit der DGUV Information 203-042. Für den deutschen Titel von ISO/TR 11146-3 fand sich kein Eintrag, er trägt „Titel ungeprüft“. Ausgabestand vor dem Zitieren im Normenverzeichnis der Hochschule prüfen.
- **Englische Texte** sind Fachübersetzungen nach dem Glossar. Auffällige Formulierungen direkt in `content/en/` korrigieren.

## Rechte und Vertrauliches

- **Eigene Messwerte** kommen nicht in dieses öffentliche Repo, sondern in das private Inhaltspaket ([ADR 0009](adr/0009-private-inhaltspakete.md)). Öffentliche Kapitel, Fragen und Animationen rechnen mit frei gewählten Zahlen.
- **Logo der AG alp:** Seine Formensprache (Kristall, Laserstrahl mit Lichtpunkt) war Anregung für das App-Symbol. Das Original wird nicht verwendet, Kristall, Strahl und Pulse sind eine eigene Zeichnung (`tools/gen_icons.py`).
- **Bilder:** Alle Abbildungen sind selbst gezeichnet ([ADR 0011](adr/0011-abbildungen-aus-code.md)). Fotos und Mikroskopbilder brauchen eine klare Lizenz oder sind eigene.

## Verlauf der Faktenprüfung

**Version 0.11.1.** Dritter Faktencheck: 65 Blöcke, 18 Glossarbegriffe und 3 Themen belegt. 69 Quellen kamen dazu, jetzt sind es 173, und alle 140 DOIs sind geprüft. In 62 Blöcken änderte sich der Text, oft nur durch die genannte Quelle. Korrigiert:
- **K19, k19.q03, andere Antwort:** Die Schutzschicht wird vor dem Sägen abgewaschen, nicht am Ende.
- K03: Photonen über der Bandlücke werden absorbiert, aber nicht immer stark. In Silizium bleibt die Absorption knapp darüber schwach, weil die Bandlücke indirekt ist.
- K04: Im CPA-System zieht der Strecker den Puls auseinander, erst der Kompressor nimmt den Chirp wieder weg. In Quarzglas kehrt sich die Dispersion oberhalb von etwa 1,3 µm um.
- K05, Glossar TTM: Elektronen und Gitter gleichen sich je nach Metall in rund 1 ps (Eisen) bis über 100 ps (Gold) an, nicht allgemein nach einigen Pikosekunden (Förster et al. 2021).
- K08: „Absorbierend“ heißt Metall oder Halbleiter mit Photonen klar über der Bandlücke, nicht „kleine Bandlücke“. Galliumnitrid hat 3,4 eV.
- K10: Im idealen Bessel-Strahl trägt jeder einzelne Ring rund 1,3-mal so viel Energie wie der Kern (gerechnet).
- K11: Beispiel für überlagerte Skalen sind jetzt LIPSS, gröbere Rippel und Mikrokrater auf Werkzeugstahl (Thomas et al. 2026) statt Schmelztröpfchen und Welligkeit.
- K16: Drahtbond-Pads liegen meist am Rand, auch in mehreren Reihen, nicht nur dort.
- K17, Thema Verzug: Silizium 2,6 ppm/K, organische Substrate 15 bis 18, Moldmasse 10 bis 20 (HIR 2025). Die Angabe zu Kupfer ist entfallen.
- K18: Intel nennt für Glaskerne eine bis zu zehnfach höhere **Verbindungsdichte**, nicht Lochdichte. Die Termine der Hersteller sind auf dem Stand Dezember 2026. Microvias verbinden in der Regel, nicht immer, zwei Nachbarlagen.
- K19: Dass das Sägeblatt an Ablagerungen hängen bleibt, war nicht zu belegen und ist gestrichen. Laser allein liefert „womöglich“ keine gratfreie Kante. Beim Debonding wird überschüssige Energie zu Wärme und kann die Schicht verkohlen.
- K20: *Cost of Ownership* sind alle Kosten samt Ausschuss je gutem Teil, nicht die Kosten pro Stunde (Jimenez 2009). Die Partner der AG alp in k20.q13 sind an den Arbeiten bestätigt.
- K22, Glossar LSM: Bei Messungen durch Glas muss die Tiefe mit der Brechzahl korrigiert werden, statt „Reflexe der Rückseite stören“. Der Messkopf misst die mittlere Leistung, daraus folgt die Pulsenergie. Die Gründe für das Ende des Abtrags in der Tiefe sind neu gefasst (Gruner et al. 2019).
- K23: Einzelpulskrater in Quarzglas sind knapp über der Schwelle etwa 65 nm und höchstens rund 450 nm tief, nicht „wenige zehn bis hundert Nanometer“. Partikel verstärken das Lichtfeld örtlich, statt „linear zu absorbieren“ (Kafka et al. 2020). Das Sättigungsmodell steht in dieser Form bei Nolasco et al. (2021), mit Verweis auf Ashkenasi et al. (1999).
- Glossar: Bei der WEZ sind Anlauffarben und veränderte Brechzahl entfallen, beim REM die Schärfentiefe, beim SPIDER „für sehr kurze Pulse“. Dafür fehlte ein Beleg.
- Normen: Amtlicher Wortlaut für ISO 11146-2, 11554, 13694, 21920-2 und 25178-2. Teil 3 der ISO 11146 ist ein Technischer Bericht (ISO/TR).
- Franz et al. 2023 (UV, Top-Hat) ist ein Konferenzbeitrag der ICALEO 2023, nicht begutachtet. Eine DOI ist nicht zu finden.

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
