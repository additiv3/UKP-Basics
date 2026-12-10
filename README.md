# UKP-Basics

**App öffnen:** https://additiv3.github.io/UKP-Basics/

**Auf dem iPhone installieren:** Link in **Safari** öffnen, auf das Teilen-Symbol tippen, „Zum Home-Bildschirm" wählen. Danach startet die App wie eine normale App und läuft offline. Das Symbol aktualisiert iOS nicht selbst: Nach einem Icon-Wechsel die App vom Homescreen löschen und neu hinzufügen. Neue Versionen erscheinen beim Öffnen als Hinweis „Aktualisieren" (oder unter Profil → „Nach Update suchen"). Den Fortschritt unter Profil → „Backup exportieren" regelmäßig sichern.

Persönliche Lern-App für den Einstieg in das Promotionsthema **Ultrakurzpuls-(UKP-)Laserablation im Halbleiter-Packaging**. Statische PWA ohne Backend, offline-fähig, iPhone-first.

- **Neu in 0.9:** K24 „Vom Krater zur Fläche: Versuche auswerten“ (Fluenz eindeutig angeben, D²- und Tiefenmethode mit Gültigkeitsprüfung, Flächenabtrag aus Kraterkennwerten, Effizienz, Rauheit, selbstprüfende Versuche); Erklär-Karten (erst selbst erklären, dann Kernpunkte abhaken); Schwachstellen üben und „Kapitel üben“; privates Inhaltspaket für eigene Messwerte (Profil → Privates Inhaltspaket, bleibt auf dem Gerät); einheitliche Notation ($\Delta x$, $h$, $z$, $\delta$)
- **Neu in 0.8:** K23 „Einstieg: erste Studien an Quarzglas und COC“ (Steckbrief, Schwelle und Inkubation, Flächenabtrag, Wärme in COC, Fehlerbilder, Sechs-Wochen-Plan), aufgebaut auf den Veröffentlichungen der AG alp; Faktencheck aller Kapitel gegen die Literatur, Quellenliste mit geprüften DOIs (76 Einträge)
- **Forschungspfad (ab Version 0.6):** 25 Kapitel in sieben Etappen mit rotem Faden, von der Orientierung (Was ist mein Thema, was braucht das Packaging?) über Laser-Fundament, UKP-Physik, Abtrag und Werkstoffe und Laser im Packaging bis ins Labor und zur Forschungsfrage; jedes Kapitel zeigt, wofür du es brauchst
- **Neu in 0.6:** K21 „Dein Forschungsthema“ (Einstieg, Kette vom Thema zur Forschungsfrage, Fahrplan) und K22 „Erste Versuche“ (Bohrstrategien, Schwelle am Si-Wafer, Bohrungs- und Abtragsreihen, Werkstoffvergleich, Protokoll und Messtechnik)
- **Zweisprachig (DE/EN-Schalter):** Oberfläche, alle Kapitel, Fragen und das Glossar; Vokabelkarten DE ↔ EN aus allen Fachbegriffen
- Fast 1000 Fragen und Karten, 186 Glossarbegriffe
- **Halbleiter-Packaging (K15–K20):** Aufgaben des Packages, Architekturen von Drahtbond bis Chiplet, Werkstoffe und Thermomechanik, IC-Substrat mit UKP-Microvias und Glaskern-TGVs, Dicing und Debonding, Qualität und Forschungslandschaft
- **Lektionen als Seiten:** jede Frage auf einer eigenen Seite, Blättern per Wischen, Fortschrittsleiste mit Sprung zu offenen Fragen
- **Laboralltag (K14) als Spiele:** Strahljustage, Fokussuche, Leistung einstellen, Pulskompressor mit Autokorrelator, Liu-Plot
- **Diagramme lesen:** Fragen mit interaktiven Plots und Ablese-Cursor (Kaustik, Liu-Plot, Abtragskurven, Autokorrelation)
- **Rechnen am Handy:** eingebauter wissenschaftlicher Taschenrechner, Formelbaukasten (Kacheln ziehen oder antippen), Zuordnung und Lückentext per Antippen, Sortieren per Ziehen, Rechenwerkstatt
- **Labor-Tab:** 11 interaktive Simulationen (Gauß-Strahl, Zwei-Temperatur-Modell, Keldysh-Parameter, D²-Methode, CPA …), Formelsammlung, Konstanten, Normen, Taschenrechner und acht Spiele
- Schlaue Wiederholung nach dem SM-2-Verfahren (Abstände wachsen, wenn du etwas sicher kannst)
- Fortschritt lokal im Browser, Export/Import als JSON
- Inhalte sind reine JSON-Dateien in `content/`; unverifizierte Aussagen tragen das Badge „ungeprüft"

Die App-Version steht unter Profil → Über die App.

Architekturentscheidungen: [docs/adr/](docs/adr/) (Zweisprachigkeit: ADR 0006, Rechnen am Handy: ADR 0007). Autorenleitfaden: [docs/inhalte-schreiben.md](docs/inhalte-schreiben.md). Lernpfad und Kapitelplan: [docs/lernpfad.md](docs/lernpfad.md). Roadmap: [docs/roadmap.md](docs/roadmap.md).

## Lokal starten

```bash
python -m http.server 8080
```

Dann `http://localhost:8080/` öffnen. Mit `?nosw` am URL-Ende läuft die App ohne Service Worker (Entwicklung).

## Tests und Prüfungen

```bash
node --test
python tools/validate_content.py
```

## Release

```bash
python tools/release.py --bump patch
```

Zählt die App-Version hoch, schreibt sie in `src/version.js` und `sw.js` und erzeugt die Precache-Liste. Ohne neue Cache-Version sieht der Homescreen-Install die alte App.

## Deployment

GitHub Pages aus dem Branch `main`, Unterpfad `/UKP-Basics/`. Alle Pfade sind relativ.
