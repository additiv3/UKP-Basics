# Inhalte schreiben

Alle Inhalte sind JSON-Dateien in `content/`. Neue Kapitel, Themen, Fragen und Begriffe brauchen keinen Code. **Deutsch ist die Quelle**, **Englisch liegt als Overlay** mit denselben Dateinamen in `content/en/` ([ADR 0006](adr/0006-zweisprachigkeit.md)). Zu jedem neuen Text gehört also ein englischer.

Nach jeder Änderung:

```bash
python tools/validate_content.py --update   # prüft alles und registriert neue Frage-IDs
node --test                                  # Logik, Animationen, Übersetzung, Quellen
python tools/release.py --bump patch         # neue Cache-Version, sonst zeigt die installierte App den alten Stand
```

## So klingt ein Text

- Das Ergebnis zuerst, dann die Begründung. Ein Gedanke je Absatz, höchstens etwa vier Sätze.
- Anschaulich vor formal: erst das Bild im Kopf, dann die Formel.
- „Du“, keine Floskeln, keine Wiederholung des Vorwissens (Maschinenbau, PBF-LB/M).
- Jeder Textblock bekommt einen `titel`, der sagt, was darin steht. Aus den Titeln werden die Sprungmarken der Lektion.
- Fachbegriffe beim ersten Auftreten mit dem englischen Begriff in Klammern und als Glossar-Link.
- Englisch britisch mit -ize (*polarization*, *centimetre*), *USP* statt *UKP*, Dezimalpunkt (`0.3`, auch in Formeln ohne `{,}`).

## Kapitel und Lektionen

1. Eintrag in `content/index.json`: `id`, `datei`, `stufe`, `titel`, `kurztitel` (für die Startseite), `kurz`, `bezug` („Wofür du das brauchst“), `voraussetzungen`. Die Reihenfolge der Einträge ist der rote Faden. `titel`, `kurztitel`, `kurz` und `bezug` stehen auch in `content/en/index.json`.
2. Datei `content/chapters/NN-name.json` mit `id`, `titel`, `einleitung`, `ziele[]`, optional `weiterlesen[]` (Quellen-IDs) und `lektionen[]`.
3. Jede Lektion: `id` (`k02.l01`), `titel`, `kurz` (ein bis zwei Sätze mit dem Ergebnis, steht oben in der Lektion), `minuten`, `blocks[]`.

Jeder Block hat eine **eindeutige `id`** und einen `typ`. IDs von Fragen und Karten sind **stabil**: nie umbenennen oder löschen, sonst gehen Lernstände verloren (`content/id-registry.json`).

Neue Etappe: Eintrag in `stufen` von `content/index.json` und `content/en/index.json`, dazu in `src/styles/theme.css` die Farbe `--st-<x>` (hell und dunkel) und die Zeile `[data-stage='<X>'] { --stage: … }`.

**Englisch**, `content/en/chapters/<datei>.json`:

```json
{
  "titel": "…", "einleitung": "…", "ziele": ["…"],
  "lektionen": { "k01.l01": "Lesson title" },
  "lektionen_kurz": { "k01.l01": "Short version of the lesson." },
  "blocks": { "k01.q02": { "frage": "…", "optionen": ["…", "…"], "erklaerung": "…" } }
}
```

- Übersetzbar sind `inhalt`, `titel`, `erklaerung`, `alt`, `unterschrift`, `aufgabe`, `schritte`, `ergebnis`, `frage`, `optionen`, `paare`, `text`, `luecken`, `items`, `oben`, `unten`, `vorne`, `hinten`, `tipp`, `gegeben`, `sammlung`, `punkte`, `teile`, bei `rechenweg` auch `vorlage`, `richtig`, `ablenker`.
- Listen haben gleich viele Einträge in derselben Reihenfolge wie im Deutschen.
- `latex` wird nicht übersetzt: Die App setzt den Dezimalpunkt selbst und übersetzt Wörter in Formeln (`FORMULA_WORDS` in `src/core/richtext.js`).

## Themen

Ein Thema ist eine Seite zum Nachschlagen ([ADR 0012](adr/0012-nachschlagen-zuerst.md)). Eintrag in `content/themen.json`:

```json
{
  "id": "schwelle", "gruppe": "abtrag", "stufe": "D", "icon": "crater",
  "titel": "Ablationsschwelle", "kurz": "Ab welcher Fluenz Material weggeht und wie du das misst",
  "inhalt": ["Erklärung in wenigen Absätzen."],
  "praxis": "- So nutzt du es: zwei bis vier Punkte",
  "zeigen": ["k07.l02.b02", "k07.l02.fig1", "k07.l02.b04"],
  "lektionen": ["k07.l02"], "begriffe": ["ablationsschwelle"], "siehe": ["inkubation"],
  "suche": "weitere Suchwörter, die im Text nicht vorkommen", "quelle": "liu1982"
}
```

- `zeigen` nennt Blöcke aus den Kapiteln (Formel, Bild, Animation, Merksatz), keine Fragen. So gibt es jede Formel und jedes Bild nur einmal.
- `kurz` ist reiner Text ohne Formeln. `inhalt` und `praxis` dürfen alles aus der Textauszeichnung.
- Fluenz und Zahlen folgen denselben Regeln wie Blöcke (`fluenz`, `quelle`, `verifiziert`).
- Themen-IDs dürfen nicht wie Kapitel oder Lektionen heißen.
- `start` legt fest, welche Themen auf der Startseite stehen, solange man keine eigenen gewählt hat.
- Englisch in `content/en/themen.json`: `{ "gruppen": { "abtrag": { "titel": "…" } }, "themen": { "schwelle": { "titel", "kurz", "inhalt", "praxis" } } }`.

## Textauszeichnung

`**fett**`, `*kursiv*`, `$latex$` (KaTeX), `` `code` ``, `[[glossar-id]]` oder `[[glossar-id|Anzeigetext]]`. Leerzeile = neuer Absatz, `- ` = Liste, `1. ` = nummerierte Liste. Texte sind ein String oder eine Liste von Absätzen. Im JSON werden Backslashes verdoppelt (`"\\frac{a}{b}"`).

## Blocktypen

| typ | Felder |
|---|---|
| `text` | `inhalt`, `titel` |
| `formel` | `latex`, `erklaerung`, optional `einheit` (LaTeX); mit `titel` und `sammlung` (Kategorie) steht sie auch in der Formelsammlung. Zu breite Zeilen mit `\\begin{gathered} … \\\\ … \\end{gathered}` umbrechen |
| `bild` | `figur` = Name einer eigenen Zeichnung, optional `unterschrift`, optional **eine** Lesehilfe: `schritte[]` (ein Text je Bildschritt) oder `teile[{id, titel, text}]` (antippbar, mit Selbsttest). Fremde Bilder: `src`, `alt`, optional `src_en` |
| `merke` | `inhalt`, optional `titel` |
| `beispiel` | `aufgabe`, `schritte[]`, `ergebnis`; die Lösung erscheint auf Tippen |
| `sim` | `modell` = Dateiname in `src/sims/`, optional `titel` |
| `spiel` | `spiel` = Dateiname in `src/games/` |
| `rechner` | `modell` (`fluenz`, `photon`), optional `titel` |
| `quelle` | `refs[]` (Quellen-IDs) |
| `quiz` | `art`, `frage`, `erklaerung`, weitere Felder siehe unten |
| `karte` | `vorne`, `hinten`; mit `punkte[]` (mindestens zwei Kernpunkte) wird daraus eine **Erklär-Karte**: erst selbst erklären, dann Kernpunkte abhaken |

Fragen und Karten erscheinen nur im Modus „Mit Fragen“ und beim Üben, nicht im Lesetext. Was zum Verstehen nötig ist, gehört deshalb in einen Text- oder Merkeblock.

**Fragearten**

- `multiple-choice`: `optionen[]`, `richtig` (Index oder Liste), optional `fest: true` (nicht mischen)
- `zuordnung`: `paare[[links, rechts], …]`, rechte Werte eindeutig und ohne Formeln
- `luecke`: `text` mit `___` je Lücke, `luecken[{optionen[], richtig}]`
- `sortieren`: `items[]` in richtiger Reihenfolge, optional `oben`, `unten`
- `zahl`: `antwort`, `einheit`, `toleranz` (relativ, Standard 0,05). Eingaben wie `12,5`, `1.2e13` oder `1,2 x 10^13` gelten, bei Einheiten wie `MW` oder `µm` auch der SI-Wert
- `rechenweg`: Formel aus Kacheln bauen, optional danach rechnen. `vorlage` (`[]` = Feld, `{{ oben // unten }}` = Bruch, `$latex$` erlaubt), `richtig` (Kacheln in Feldreihenfolge), `ablenker`, `tausch` (vertauschbare Felder, z. B. `[[0,1]]`), `gegeben`, optional `antwort`, `einheit`, `toleranz`
- Für alle: optional `tipp` und `plot`

**Diagrammfrage** (`plot` an jeder Frageart):

```json
{
  "x": { "label": "z / mm", "min": -2, "max": 2, "log": false, "sym": "z" }, "y": { "…": "…" },
  "kurven": [{ "f": "15*sqrt(1+(x/0.6)^2)", "label": "w(z)", "sym": "w", "farbe": "accent", "gestrichelt": false }],
  "punkte": [{ "daten": [[0, 15], [1, 29]], "label": "Messung", "label_en": "measured" }],
  "linien": [{ "y": 0.5, "label": "50 %" }],
  "cursor": true, "cursor_start": 1
}
```

Kurven sind Ausdrücke in `x` mit der Syntax des Taschenrechners (`ln`, `exp`, `sqrt`, `^`, `pi`, `5E11`). Beschriftungen symbolisch halten, dann braucht es keine Übersetzung.

## Fakten und Quellen

**Jede Zahl braucht `"quelle"` oder `"verifiziert": false`.** Der Validator prüft das für Texte, Merksätze, Karten und Themen. `false` zeigt „ungeprüft“. Für Rechnungen aus Definitionen gilt `"verifiziert": true` mit `"quelle": "Herleitung"`. Im Zweifel `false`, nie raten. Bestätigt Literatur eine Aussage, wird `"quelle": "<id>"` gesetzt und `verifiziert` entfernt.

`content/quellen.json`, je Quelle `id`, `kurz`, `autoren`, `jahr`, `titel`, `ort`, dazu möglichst `doi` oder `url`. `kurz` hat die Form `Franz et al. 2023`, `Ben-Yakar & Byer 2004` oder `Marburger 1975`, ein Zusatz steht in Klammern: `Franz et al. 2023 (UV, Top-Hat)`.

- **Im Text nur den Namen schreiben.** „Franz et al. (2023)“, „(Yang et al. 2023 und 2024)“ oder „Ben-Yakar und Byer 2004“ wird von selbst zum Link (`src/core/citations.js`). Ein Test meldet genannte Arbeiten ohne Eintrag, auch in Themen, Glossar und Englisch.
- **`weiterlesen`** ist die Empfehlung des Kapitels, höchstens etwa zehn Arbeiten. Alle anderen zitierten stehen dort von selbst unter „Außerdem zitiert“.
- Jede Quelle kommt in mindestens einem Kapitel vor, auch das prüft der Test.
- Steht als `quelle` ein freier Text (z. B. „Herleitung“), braucht er einen Eintrag in `src/i18n/en.js`.

## Fluenz: immer Mittelfluenz

$F$ und $F_\mathrm{th}$ sind Mittelfluenzen, $F=E_\mathrm{p}/(\pi w_0^2)$ ([ADR 0010](adr/0010-mittelfluenz.md)). Jeder Block und jedes Thema mit einer Fluenz nennt die Definition im Text oder trägt das Feld `fluenz`:

- `"fluenz": "mittel"`: Die App zeigt den Hinweis auf die Definition, einmal je Seite.
- `"fluenz": "keine"`: J/cm² ohne Laserfluenz, z. B. eine Ausspracheübung.

Literaturwerte sind meist Spitzenfluenzen ($F_0=2F$): halbieren und beide Definitionen nennen.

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

Das Skript meldet Beschriftungen, die sich überlappen oder aus dem Bild ragen. Danach den Block `{"typ": "bild", "figur": "schwelle", "unterschrift": "…"}` einfügen und das Bild hell und dunkel ansehen. Werkstoffe haben feste Klassen (`si`, `cu`, `glass`, `poly`, `core`, `solder`, `mold`, `lowk`, `cer`, `tape`). In der App stehen alle Abbildungen auch unter Labor → „Bilder“. Fotos oder Fremdgrafiken nur mit klarer Lizenz und Quelle.

## Animationen und Spiele

Neue Animation:

1. Modul `src/sims/<id>.js` mit `formel` (Text oder Liste), `aufgaben` und `mount(root)`; eine vorhandene als Vorlage nehmen. Der Baukasten `src/sims/kit.js` bündelt `kit/canvas.js` (Zeichenfläche, Bewegung, Farbkarten), `kit/plot.js` (Achsen, Kurven, Beschriftung) und `kit/controls.js` (Regler, Umschalter, Kennwerte).
2. Jede Aufgabe hat die Form `Frage? (Antwort.)`. Die App zeigt erst die Frage, die Antwort auf Tippen.
3. Rechenfunktionen exportieren und in `tests/sims.test.js` gegen bekannte Werte prüfen.
4. Eintrag in `content/labor.json` (`id`, `titel`, `kurz`, `kapitel`, `stufe`, `icon`, `gruppe`: `strahl`, `material`, `abtrag`, `anlage` oder `packaging`) und in `content/en/labor.json` (`titel`, `kurz`). Texte im Modul brauchen einen Eintrag in `src/i18n/en.js`.
5. In einer Lektion als `{"typ": "sim", "modell": "<id>"}` einbinden, bei Bedarf in `zeigen` eines Themas.

Parameter sind frei wählbar. Materialwerte nur mit Quelle, keine eigenen Messwerte.

Spiele: Modul `src/games/<id>.js` mit `mount(root, ctx)`, Eintrag unter `spiele` in beiden `labor.json`, gemeinsame Bausteine in `src/games/_common.js`.

## Glossar, Normen, Konstanten

`content/glossar.json`, je Begriff `id` (nur `a-z`, `0-9`, `-`), `begriff`, `englisch`, `kurz`, `definition`, `siehe[]`, `verifiziert`, `quelle`, optional `mehr` („Genauer erklärt“) und `beispiel` (englischer Beispielsatz). `content/en/glossar.json` übersetzt `kurz`, `definition` und `mehr`. Aus jedem Begriff entstehen zwei Vokabelkarten.

Konstanten, Faustformeln und Normen stehen in `content/referenz.json` und `content/en/referenz.json`.

## Privates Inhaltspaket

Eigene, unveröffentlichte Messwerte gehören **nicht** in dieses öffentliche Repo, sondern in das private Inhaltspaket ([ADR 0009](adr/0009-private-inhaltspakete.md)): eine JSON-Datei außerhalb des Repos. Sie wird unter Einstellungen → „Privates Inhaltspaket“ importiert und liegt nur im Speicher des Geräts, also auf jedem Gerät einmal importieren.

```json
{
  "format": "UKP-Basics-Paket", "titel": "…", "stand": "2026-12-10",
  "stufe": { "id": "P", "titel": "Dein Labor (privat)", "beschreibung": "…" },
  "kapitel": [ { "id": "p01", "titel": "…", "kurztitel": "…", "kurz": "…", "bezug": "…", "voraussetzungen": [], "einleitung": "…", "ziele": ["…"],
                 "lektionen": [ { "id": "p01.l01", "titel": "…", "kurz": "…", "minuten": 10, "blocks": [ { "id": "p01.q01", "typ": "quiz" } ] } ] } ],
  "en": { "stufe": { "titel": "…", "beschreibung": "…" },
          "kapitel": { "p01": { "titel": "…", "kurz": "…", "bezug": "…", "einleitung": "…", "ziele": ["…"],
                                "lektionen": { "p01.l01": "…" }, "lektionen_kurz": { "p01.l01": "…" }, "blocks": { "p01.q01": { "frage": "…" } } } } }
}
```

Die Etappe trägt einen Buchstaben, den die öffentlichen Inhalte nicht nutzen. Kapitel heißen `p01`, `p02`, …, Lektionen und Blöcke tragen dieses Präfix. `kurztitel` und das `kurz` der Lektionen sind im Paket freiwillig. Als `quelle` eignet sich die Versuchs-ID. Prüfen und neue IDs registrieren (Register `<paket>.ids.json` neben der Datei):

```bash
python tools/validate_content.py --paket <pfad/zum/paket.json> --update
```
