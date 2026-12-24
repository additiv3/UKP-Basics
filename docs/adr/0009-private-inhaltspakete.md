# ADR 0009 · Private Inhaltspakete, Erklär-Karten und Schwachstellen üben

**Status:** angenommen (Version 0.9)

**Kontext:** Nach den ersten eigenen Versuchen soll die App auch mit den eigenen Messwerten üben lassen: Strahlradius, Schwellen, Effizienz der eigenen Anlage. Das Repo ist aber öffentlich (GitHub Pages), und unveröffentlichte Messwerte, Probenbezeichnungen und Laborinterna gehören nicht hinein. Außerdem prüften Karteikarten bisher nur, ob man die Rückseite „wusste“; ob man einen Zusammenhang erklären kann, blieb offen. Und wer gezielt an seinen Schwächen arbeiten wollte, musste auf den SM-2-Plan warten.

**Entscheidung:**

- **Privates Inhaltspaket** (`src/core/pack.js`): eine JSON-Datei mit `format: "UKP-Basics-Paket"`, einer eigenen Etappe (ein Großbuchstabe, den die öffentlichen Inhalte nicht nutzen) und Kapiteln `p01`, `p02`, … im Format der öffentlichen Kapitel, dazu ein englisches Overlay unter `en`. Import unter Einstellungen → „Privates Inhaltspaket“ (Dateiauswahl, kein Netz). Das Paket liegt nur im `localStorage` des Geräts, wird beim Laden mit den öffentlichen Inhalten zusammengeführt (`withPack` in `src/core/content.js`) und ist auf Kapitelseite und Lernpfad als „privat“ markiert. Fortschritt und SM-2 laufen über die normalen IDs und stecken damit im Backup; die Paketdatei selbst nicht, ihre Quelle bleibt außerhalb des Repos (beim Autor im Wissensordner).
- **Validierung** wie bei öffentlichen Inhalten: `python tools/validate_content.py --paket <datei> [--update]` prüft Blöcke, Overlay, Faktenregel und Präfixe und führt ein eigenes ID-Register `<datei>.ids.json` neben dem Paket.
- **Erklär-Karten:** Eine `karte` mit `punkte[]` fragt zuerst eine eigene Erklärung ab (Textfeld, nicht gespeichert), zeigt dann Musterantwort und Kernpunkte zum Abhaken und schlägt daraus eine SM-2-Bewertung vor (`suggestGrade`). Die Bewertung bleibt beim Lernenden.
- **Schwachstellen üben** (`/wiederholen/schwach`) und **Kapitel üben** (`/ueben/:id`): Runden aus den Fragen mit den meisten Fehlern bzw. aus allen Fragen eines Kapitels. Übungsrunden geben weniger XP (`XP.practice`) und verschieben den SM-2-Plan nur bei falschen Antworten nach vorn (`scorePractice`), damit Üben die Abstände nicht künstlich streckt.

**Alternativen:** Eigene Werte in einem privaten Fork der App (doppelte Pflege, zwei Deployments); Paket per URL laden (bräuchte Hosting mit Zugriffsschutz und widerspricht „kein Backend“); eigene Werte nur in den Notizen (keine Fragen, keine Wiederholung).

**Folgen:** Öffentliche Kapitel rechnen weiter mit frei gewählten Zahlen. Neue eigene Ergebnisse wandern als Lektionen in die Paketdatei und werden neu importiert; IDs im Paket sind wie öffentliche IDs stabil. `tests/practice.test.js` prüft Übungswertung, Bewertungsvorschlag und Schwächenliste.
