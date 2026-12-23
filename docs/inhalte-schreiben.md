# Inhalte schreiben

Die App ist zweisprachig. **Deutsch ist die Quelle** (`content/*.json`), **Englisch ein Overlay** in `content/en/` mit gleichen Dateinamen (siehe [ADR 0006](adr/0006-zweisprachigkeit.md)). Zu jedem neuen Block gehört also ein Eintrag im Overlay.

Inhalte sind reine JSON-Dateien in `content/`. Für neue Kapitel ist keine Codeänderung nötig. Nach jeder Änderung:

```bash
python tools/validate_content.py --update   # prüft alles und registriert neue Frage-IDs
node --test                                  # Logik, Simulationen, Textauszeichnung
python tools/release.py --bump patch         # neue Cache-Version, sonst sieht der Homescreen die alte App
```

## Englisches Overlay

`content/en/chapters/<datei>.json`:

```json
{
  "titel": "…", "einleitung": "…", "ziele": ["…"],
  "lektionen": { "k01.l01": "Lesson title" },
  "blocks": { "k01.q02": { "frage": "…", "optionen": ["…", "…"], "erklaerung": "…" } }
}
```

Übersetzbare Felder: `inhalt`, `titel`, `erklaerung`, `alt`, `unterschrift`, `aufgabe`, `schritte`, `ergebnis`, `frage`, `optionen`, `paare`, `text`, `luecken`, `items`, `oben`, `unten`, `vorne`, `hinten`, `tipp`, `gegeben`, `sammlung`, `punkte`, `teile` sowie bei `rechenweg` auch `vorlage`, `richtig`, `ablenker`. Reihenfolge und Anzahl von `optionen`, `items`, `paare`, `luecken`, `punkte`, `schritte` und `teile` müssen dem deutschen Block entsprechen (der Validator prüft das). Dezimalzahlen schreibst du im Englischen mit Punkt (`0.3`, in LaTeX ohne `{,}`). `latex` gehört nicht ins Overlay: Die App setzt im Englischen selbst den Dezimalpunkt und übersetzt Wörter in Formeln (`FORMULA_WORDS` in `src/core/richtext.js`; ein Test meldet unbekannte Wörter). Schreibweise: britisch mit -ize (*polarization*, *centimetre*), *USP* statt *UKP*.

`content/en/index.json` übersetzt Stufen und Kapiteltitel, `content/en/glossar.json` die Begriffe (`kurz`, `definition`), `content/en/referenz.json` Konstanten, Faustformeln und Normen. UI-Texte stehen in `src/i18n/en.js` (Schlüssel ist der deutsche Text).

## Kapitel anlegen

Neue Stufe: Eintrag in `stufen` von `content/index.json` und `content/en/index.json`, dazu in `src/styles/theme.css` eine Farbe `--st-<x>` (hell und dunkel) und die Zeile `[data-stage='<X>'] { --stage: … }`.

1. Eintrag in `content/index.json` (`datei` setzen; `lektionen_geplant` entfällt dann).
2. Datei `content/chapters/NN-name.json` mit `id`, `titel`, `einleitung`, `ziele[]`, optional `weiterlesen[]` (Quellen-IDs) und `lektionen[]`.
3. Jede Lektion: `id` (z. B. `k02.l01`), `titel`, `minuten`, `blocks[]`.

Jeder Block braucht eine **global eindeutige `id`** und einen `typ`. Frage- und Karten-IDs (`quiz`, `karte`) sind **stabil**: nie umbenennen oder löschen, sonst gehen Lernstände verloren (der Validator prüft das über `content/id-registry.json`).

## Textauszeichnung

`**fett**`, `*kursiv*`, `$latex$` (KaTeX), `` `code` ``, `[[glossar-id]]` oder `[[glossar-id|Anzeigetext]]`. Formeln dürfen in fettem oder kursivem Text stehen; Klammern und Satzzeichen direkt daran bleiben beim Umbruch mit der Formel zusammen. Leerzeile = neuer Absatz, Zeilen mit `- ` = Liste, `1. ` = nummerierte Liste. Texte dürfen ein String oder ein Array von Absätzen sein. Im JSON müssen Backslashes verdoppelt werden (`"\\frac{a}{b}"`).

## Blocktypen

| typ | Felder |
|---|---|
| `text` | `inhalt`, optional `titel` |
| `formel` | `latex` (eine Zeile breiter als das Handy mit `\\begin{gathered} … \\\\ … \\end{gathered}` umbrechen), optional `einheit` (LaTeX), `erklaerung`; mit `sammlung` (Kategorie) und `titel` landet die Formel in der Formelsammlung im Labor-Tab |
| `bild` | `figur` = Name einer eigenen Zeichnung (siehe „Abbildungen“), optional `unterschrift`, optional **eine** Lesehilfe: `schritte[]` (ein Text je Bildschritt) oder `teile[{id, titel, text}]` (antippbare Bauteile mit Selbsttest). Für fremde Bilder stattdessen `src`, `alt`, optional `src_en` |
| `merke` | `inhalt`, optional `titel` |
| `beispiel` | `aufgabe`, `schritte[]`, `ergebnis`; Lösung wird erst auf Tippen gezeigt |
| `rechner` | `modell` (`fluenz`, `photon`), optional `titel` |
| `sim` | `modell` = Dateiname in `src/sims/` (z. B. `gauss`, `ttm`), optional `titel` (dann auch im Overlay); Formel und „Probier aus“-Aufgaben kommen aus dem Modul |
| `spiel` | `spiel` = Dateiname in `src/games/` |
| `quiz` | `art` und Felder siehe unten, immer `frage` und `erklaerung` |
| `karte` | `vorne`, `hinten`; optional `punkte[]` (mindestens zwei Kernpunkte) macht daraus eine **Erklär-Karte**: erst in eigenen Worten erklären (Textfeld, wird nicht gespeichert), dann Musterantwort aufdecken, die getroffenen Kernpunkte abhaken; die App schlägt daraus eine Bewertung vor |
| `quiz` mit `art: "rechenweg"` | siehe unten |
| `quelle` | `refs[]` (Quellen-IDs aus `content/quellen.json`) |

Quizarten:

- `multiple-choice`: `optionen[]`, `richtig` (Index oder Array für Mehrfachauswahl), optional `fest: true` (Reihenfolge nicht mischen)
- `zuordnung`: `paare[[links, rechts], ...]` (rechte Werte eindeutig, nur Klartext, keine Formeln)
- `luecke`: `text` mit `___` je Lücke, `luecken[{optionen[], richtig}]`
- `sortieren`: `items[]` in richtiger Reihenfolge, optional `oben`, `unten` (Beschriftung der Enden)
- `zahl`: `antwort` (Zahl), `einheit`, `toleranz` (relativ, Standard 0,05; 0 = exakt). Eingaben wie `12,5`, `1.2e13`, `1,2 x 10^13` werden akzeptiert. Bei Einheiten wie `MW`, `µm` oder `·10⁻¹⁹ J` gilt auch der reine SI-Wert als richtig. Das Antwortfeld hat einen Taschenrechner-Knopf.
- `rechenweg`: Formel aus Kacheln bauen, optional danach rechnen. Felder: `vorlage` (`[]` = Feld, `{{ oben // unten }}` = Bruch, `$latex$` erlaubt), `richtig` (Kacheltexte in Feldreihenfolge), `ablenker` (falsche Kacheln), `tausch` (Gruppen vertauschbarer Felder, z. B. `[[0,1]]`), `gegeben` (Liste angezeigter Größen), optional `antwort`, `einheit`, `toleranz` für den Zahlenteil.
- Diagrammfrage: Jede Quizart kann ein Feld `plot` haben: `{"x": {"label": "z / mm", "min": -2, "max": 2, "log": false, "sym": "z"}, "y": {…}, "kurven": [{"f": "15*sqrt(1+(x/0.6)^2)", "label": "w(z)", "sym": "w", "farbe": "accent", "gestrichelt": false}], "punkte": [{"daten": [[x, y], …], "label": "Messung", "label_en": "measured"}], "linien": [{"y": 0.5, "label": "50 %"}], "cursor": true, "cursor_start": 1}`. Kurven sind Ausdrücke in `x` mit der Syntax des Taschenrechners (`ln`, `exp`, `sqrt`, `^`, `pi`, Zahlen wie `5E11`). Beschriftungen symbolisch halten, dann braucht es keine Übersetzung.
- Für alle Arten: optional `tipp` (Hinweis, einblendbar). „Lösung zeigen“ ist immer vorhanden.

## Fluenz: immer Mittelfluenz

$F$ und $F_\mathrm{th}$ sind in der App Mittelfluenzen, $F=E_\mathrm{p}/(\pi w_0^2)$ ([ADR 0010](adr/0010-mittelfluenz.md)). Jeder Block mit einer Fluenz nennt die Definition im Text oder trägt das Feld `fluenz`:

- `"fluenz": "mittel"`: Die App blendet den Hinweis auf die Definition ein (einmal je Seite).
- `"fluenz": "keine"`: J/cm² ohne Laserfluenz, z. B. eine Ausspracheübung.

Literaturwerte sind meist Spitzenfluenzen ($F_0=2F$): halbieren und beide Definitionen nennen.

## Faktenregel (wichtig)

Jede quantitative Aussage braucht `"quelle"` oder `"verifiziert": false`. Der Validator prüft das für `text`, `merke` und `karte`. `verifiziert: false` zeigt das Badge „ungeprüft". Für Rechnungen aus Definitionen reicht `"verifiziert": true` mit `"quelle": "Herleitung"`. Im Zweifel `false` setzen, nie Zahlen raten. Wenn Literatur eine Aussage bestätigt: Quelle in `content/quellen.json` eintragen, im Block `"quelle": "<id>"` setzen und `verifiziert` entfernen oder auf `true` stellen.

## Quellen

`content/quellen.json`, je Quelle `id`, `kurz`, `autoren`, `jahr`, `titel`, `ort`, dazu `doi` oder `url`. `kurz` hat die Form `Franz et al. 2023`, `Ben-Yakar & Byer 2004` oder `Marburger 1975`, ein Zusatz steht in Klammern: `Franz et al. 2023 (UV, Top-Hat)`.

- **Im Text nur den Namen schreiben:** „Franz et al. (2023)“, „(Yang et al. 2023 und 2024)“ oder „Ben-Yakar und Byer 2004“ wird von selbst zum Link auf die Quelle (`src/core/citations.js`). Der Test `tests/citations.test.js` schlägt fehl, wenn ein genanntes „et al.“ keinen Eintrag hat.
- **`weiterlesen`** im Kapitel ist die Empfehlung, also höchstens etwa zehn Arbeiten. Alle weiteren Quellen, die im Kapitel vorkommen, stehen dort automatisch unter „Außerdem zitiert“.
- **Keine Karteileichen:** Jede Quelle muss in mindestens einem Kapitel vorkommen, auch das prüft der Test.
- Die Gesamtliste liegt in der App unter Glossar → „Literatur“.

## Abbildungen

Eigene Zeichnungen sind Python-Funktionen in `tools/figures/` (`grundlagen`, `physik`, `werkstoff`, `packaging`, `labor`), Hintergrund in [ADR 0011](adr/0011-abbildungen-aus-code.md):

```python
@figure("schwelle", "deutscher Alternativtext", "English alt text")
def schwelle(f):
    f.h = 160                                             # Höhe; die Breite ist immer 340 (etwa Handybreite in Pixeln)
    f.rect(20, 60, 300, 60, "glass edge", r=4)            # Farben nur über Klassen aus src/styles/figures.css
    f.text(30, 40, L("Schwelle F_th", "threshold F_th"))  # L(deutsch, englisch), Indizes mit _ oder _{…}
    with f.step(2): ...                                   # ab Schritt 2 sichtbar (Feld schritte)
    with f.part("kern"): ...                              # antippbar (Feld teile)
    with f.anim("flow"): ...                              # Bewegung; das Standbild muss für sich verständlich sein
```

```bash
python tools/gen_figures.py schwelle   # schreibt assets/figures/schwelle.svg und schwelle.en.svg
```

Das Skript meldet Beschriftungen, die sich überlappen oder aus dem Bild ragen. Danach den Block `{"typ": "bild", "figur": "schwelle", "unterschrift": "…"}` einfügen und das Ergebnis hell und dunkel ansehen. Alternativtexte stehen in der Zeichnung, nicht im Block. Werkstoffe haben feste Klassen (`si`, `cu`, `glass`, `poly`, `core`, `solder`, `mold`, `lowk`, `cer`, `tape`). Fotos oder Fremdgrafiken nur mit klarer Lizenz und Quellenangabe.

## Labor, Simulationen und Spiele

Neue Simulation:

1. Modul `src/sims/<id>.js` mit `meta` (`titel`, `kurz`), `formel` (Text oder Liste von Zeilen), `aufgaben` und `mount(root)`; eine vorhandene Simulation als Vorlage nehmen. Der Baukasten `src/sims/kit.js` bündelt `kit/canvas.js` (Zeichenfläche, Animation, Farbkarten), `kit/plot.js` (Achsen, Kurven, Beschriftung) und `kit/controls.js` (Regler, Umschalter, Kennwerte).
2. Jede Aufgabe hat die Form `Frage? (Antwort.)`. Die App zeigt erst die Frage, die Antwort auf Tippen.
3. Rechenfunktionen exportieren und in `tests/sims.test.js` gegen bekannte Werte prüfen.
4. Eintrag in `content/labor.json` (`id`, `kapitel`, `stufe`, `icon`, `gruppe`: `strahl`, `material`, `abtrag`, `anlage` oder `packaging`), englische Texte in `src/i18n/en.js`.
5. In einer Lektion als `{"typ": "sim", "modell": "<id>"}` einbinden.

Parameter sind frei wählbar, es dürfen keine Materialdaten ohne Quelle hinein.

Normen, Konstanten und Faustformeln stehen in `content/referenz.json`.

## Glossar

`content/glossar.json`, je Begriff `id` (nur `a-z`, `0-9`, `-`), `begriff`, `englisch`, `kurz`, `definition`, `siehe[]`, `verifiziert`, `quelle`. Optional: `mehr` (ausführlichere, anschauliche Erklärung, erscheint als „Genauer erklärt“ im Nachschlagefenster, im Glossar und auf den Vokabelkarten) und `beispiel` (englischer Beispielsatz). `content/en/glossar.json` übersetzt `kurz`, `definition` und `mehr`.

## Privates Inhaltspaket

Eigene, unveröffentlichte Messwerte gehören **nicht** ins Repo (es ist öffentlich). Dafür gibt es das private Inhaltspaket ([ADR 0009](adr/0009-private-inhaltspakete.md)): eine JSON-Datei außerhalb des Repos, die unter Profil → „Privates Inhaltspaket“ importiert wird und nur im Speicher des Geräts liegt.

```json
{
  "format": "UKP-Basics-Paket", "titel": "…", "stand": "2026-12-10",
  "stufe": { "id": "P", "titel": "Dein Labor (privat)", "beschreibung": "…" },
  "kapitel": [ { "id": "p01", "titel": "…", "kurz": "…", "bezug": "…", "voraussetzungen": [], "einleitung": "…", "ziele": ["…"],
                 "lektionen": [ { "id": "p01.l01", "titel": "…", "minuten": 10, "blocks": [ { "id": "p01.q01", "typ": "quiz", … } ] } ] } ],
  "en": { "stufe": { "titel": "…", "beschreibung": "…" },
          "kapitel": { "p01": { "titel": "…", "kurz": "…", "bezug": "…", "einleitung": "…", "ziele": ["…"], "lektionen": { "p01.l01": "…" }, "blocks": { "p01.q01": { "frage": "…" } } } } }
}
```

Regeln: eine Etappe mit einem Buchstaben, den die öffentlichen Inhalte nicht nutzen; Kapitel-IDs `p01`, `p02`, …; Lektionen und Blöcke tragen das Kapitelpräfix. Blöcke, Glossar-Links und Quellen wie in den öffentlichen Kapiteln; als `quelle` eignet sich die Versuchs-ID. Prüfen und neue IDs registrieren (Register `<paket>.ids.json` neben der Datei):

```bash
python tools/validate_content.py --paket <pfad/zum/paket.json> --update
```
