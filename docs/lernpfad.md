# Lernpfad und Themen

Wie die Inhalte geordnet sind und warum. Stand: Version 0.11. Wie weit sie gegen die Literatur geprüft sind, steht in [offene Punkte](offene-punkte.md).

## 1. Zwei Wege durch denselben Inhalt

**Themen** sind zum Nachschlagen. 39 Themen in acht Gruppen, je eine Seite mit Erklärung, „So nutzt du es“, Formel, Bild und Animation. Sie zeigen Ausschnitte aus den Kapiteln und führen für mehr Tiefe in die passende Lektion.

**Kapitel** sind der rote Faden. 25 Kapitel mit 127 Lektionen in acht Etappen, vom *Wofür* bis zur eigenen Forschungsfrage. Die Reihenfolge ist ein Vorschlag. Alles ist immer offen ([ADR 0012](adr/0012-nachschlagen-zuerst.md)).

## 2. Didaktische Leitlinien

1. **Von Größenordnungen zu Mechanismen.** Erst ein Gefühl für fs, ps, ns und J/cm², dann das Modell. Ohne Gefühl für die Zeitskalen bleibt „nichtthermisch“ ein Schlagwort.
2. **Neue Photonik-Begriffe werden hergeleitet oder anschaulich eingeführt.** Vorwissen aus Maschinenbau und PBF-LB/M wird nicht wiederholt, sondern dient als Brücke: „Du kennst das vom Schmelzbad, hier ist der Unterschied“.
3. **Zum Nachlesen geschrieben.** Das Ergebnis zuerst, ein Gedanke je Absatz, eine Kurzfassung am Anfang jeder Lektion.
4. **Sehen und anfassen.** Jede Theorie-Lektion hat mindestens eine Abbildung, Animation oder ein Laborspiel. Animationen stellen Fragen, die man am Regler beantwortet.
5. **Rechnen statt nur lesen.** Zahlenfragen mit Toleranz, Rechenwege und Taschenrechner machen die Größen greifbar.
6. **Üben ist ein Angebot.** Fragen und Karten kommen in wachsenden Abständen wieder, wenn man will. XP, Level und Serie stehen nur dort. Keine Strafen, kein Zeitdruck.

## 3. Etappen

| Etappe | Zweck | Kapitel |
|---|---|---|
| A Orientierung | Erst das *Wofür*: Thema und Anwendungsfeld | K21 Forschungsthema, K15 Packaging, K16 Architekturen |
| B Laser-Fundament | Zahlen, Strahl, Licht und Materie | K00 Rechnen, K01 Pulsgrößen, K02 Strahloptik, K03 Absorption |
| C UKP-Physik | Warum kurz anders ist | K04 Pulse erzeugen, K05 Zeitskalen, K06 Nichtlineare Absorption |
| D Abtrag und Werkstoffe | Schwelle, Mechanismen, Schichtverbund | K07 Schwelle und Abtrag, K08 Werkstoffe, K17 Thermomechanik |
| E Laser im Packaging | Bohren, Trennen, Lösen, Ätzen | K18 Microvia und TGV, K19 Trennen und Lösen, K10 Sonderverfahren |
| F Ins Labor | Anlage, Handgriffe, Messen, Versuche planen und auswerten | K09 Prozess und Anlage, K14 Laboralltag, K11 Messtechnik, K22 Versuche planen, K23 Quarzglas und COC, K24 Versuche auswerten |
| G Forschung | Qualität, Forschungslandschaft, wissenschaftlich arbeiten | K20 Qualität und Forschung, K12 Wissenschaftspraxis |
| H Begleitend: Englisch | parallel zu allen Etappen | K13 Englisch |

**Warum so.** K15 und K16 setzen kein Laserwissen voraus und stehen vorn: Wer weiß, wofür die Physik gebraucht wird, liest sie gezielter. K17 braucht K08 und steht deshalb in Etappe D. K10 (SLE, Bessel-Strahl) gehört inhaltlich zu den Durchgängen im Glas (TGV) in Etappe E. K22 plant Versuche an Packaging-Werkstoffen und folgt deshalb nach den Anwendungen, K23 überträgt sie auf Quarzglas und COC, K24 wertet sie aus. K20 und K12 schließen mit dem Übergang zur eigenen Frage.

Reihenfolge, Voraussetzungen („Baut auf“) und der Satz „Wofür du das brauchst“ stehen in `content/index.json`. Kapitel-IDs haben nichts mit der Reihenfolge zu tun und bleiben fest, damit Lernstände gelten.

**K22 bis K24** rechnen mit frei gewählten Zahlen. Erwartungen an Werkstoffe sind als Hypothesen formuliert. K23 baut auf den Arbeiten der AG alp zu Quarzglas und COC auf (Schwarz et al. 2018 und 2021, Yang et al. 2023 und 2024, Bischoff et al. 2022, Franz et al. 2025). Eigene Messwerte stehen im privaten Inhaltspaket ([ADR 0009](adr/0009-private-inhaltspakete.md)).

## 4. Üben

| Element | Regel |
|---|---|
| XP | Frage im ersten Versuch richtig 10, später richtig 3; Karte 5; alle Fragen einer Lektion beantwortet 20; Wiederholung richtig 3; Übungsrunde 1 |
| Level | 1 + ⌊√(XP / 40)⌋, mit Titeln von „Photon-Neuling“ bis „UKP-Meister“ |
| Serie | Tage in Folge mit mindestens einer Antwort, berechnet aus dem Aktivitätslog |
| Tagesziel | einstellbar, Standard 40 XP |
| Gefestigt | Eine Frage gilt als gefestigt, wenn ihr Abstand mindestens 21 Tage beträgt |
| Schwachstellen | Fragen mit Fehlern, die noch nicht gefestigt sind, die wackligsten zuerst |
| Gelesen | Eine Lektion gilt als gelesen, wenn du sie bis zum Ende gescrollt hast. Dafür gibt es keine XP |

**Wiederholung (SM-2) in einfachen Worten.** Die App merkt sich, wie leicht dir eine Frage fiel, und stellt sie in wachsenden Abständen wieder: nach 1 Tag, nach 6 Tagen, danach jeweils nach dem letzten Abstand mal einem Leichtigkeitsfaktor (Start 2,5, mindestens 1,3). Vergisst du etwas, beginnt die Frage von vorn. Leichtes kommt so selten, Schwieriges oft. Umsetzung: [ADR 0004](adr/0004-sm2-wiederholung.md).

Fragen kommen erst dann in die Wiederholung, wenn du sie einmal beantwortet hast. Wer nur liest, bekommt also keine fälligen Fragen.

## 5. Quellen zum Aufbau

Diese Quellen stützen die **Reihenfolge**, nicht einzelne Aussagen (Websuche, Oktober 2026). Belege für Aussagen stehen in `content/quellen.json` und in der App unter „Quellen“.

- Kursaufbau Ultrakurzpuls-Materialbearbeitung: [Uni Kassel, Moodle-Kursinfo](https://moodle.uni-kassel.de/course/info.php?id=12892)
- Femtosekunden-Ablation, Grundlagen und Anwendungen: [core.ac.uk](https://core.ac.uk/works/101132823)
- Ablationsmechanismen nach Fluenz: [IntechOpen-Kapitel](https://intechopen.com/chapters/56805)
- Ionisation in Dielektrika (Keldysh, Avalanche): [IntechOpen-Kapitel](https://intechopen.com/chapters/52832)
- Zwei-Temperatur-Modell, Kopplung und Grenzen: [arXiv 2005.05186](https://arxiv.org/pdf/2005.05186), [arXiv 1911.12414](https://arxiv.org/pdf/1911.12414)
- Chichkov et al. 1996, *Femtosecond, picosecond and nanosecond laser ablation of solids*: [DOI](https://dx.doi.org/10.1007/bf01567637)
- Stuart et al. 1996, *Nanosecond-to-femtosecond laser-induced breakdown in dielectrics*: [OSTI](https://www.osti.gov/biblio/278537)
- Schaffer, Brodeur, Mazur 2001, *Laser-induced breakdown and damage in bulk transparent materials*: [Cornell](https://snlab.bme.cornell.edu/uploads/publication/2001Schaffer.pdf)
- Sugioka & Cheng 2014, *Ultrafast lasers – reliable tools for advanced materials processing*: [Eintrag](https://pure.ecnu.edu.cn/en/publications/ultrafast-lasers-reliable-tools-for-advanced-materials-processing/)
- Diels & Rudolph, *Ultrashort Laser Pulse Phenomena* (Erzeugung, Ausbreitung, Messung)
- SM-2: [Beschreibung von Wozniak](https://supermemo.guru/wiki/SuperMemo_2), [Anki-FAQ zum Scheduler](https://faqs.ankiweb.net/what-spaced-repetition-algorithm)

Etappe E und die Packaging-Kapitel beruhen auf einer eigenen Recherche (November 2026, überwiegend Kurzfassungen und Fachpresse). Die Belege stehen in den Kapiteln K15 bis K20.
