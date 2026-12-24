# UKP-Basics

**App öffnen:** https://additiv3.github.io/UKP-Basics/

Persönliche App zum Nachschlagen und Lernen rund um die **Laserablation mit ultrakurzen Pulsen (UKP)**, mit Schwerpunkt Quarzglas und Halbleiter-Packaging. Sie läuft im Browser, lässt sich wie eine App installieren und funktioniert danach offline. Keine Konten, kein Tracking, kein Server.

## Was drin ist

- **Suche über alles:** Themen, Begriffe, Formeln, Animationen, Bilder, Textstellen, Normen und Quellen. Am PC geht sie überall mit `/` oder Strg+K auf.
- **39 Themen, je eine Seite:** kurze Erklärung, wie du es nutzt, Formel, Bild und Animation. Mit dem Stern legst du fest, welche auf der Startseite stehen.
- **31 Animationen** zum Einstellen und Ausprobieren, dazu alle 107 Abbildungen als Galerie, viele davon Schritt für Schritt oder zum Antippen.
- **25 Kapitel als roter Faden** in acht Etappen, alle offen. Jede Lektion ist ein Text zum Durchlesen. „Mit Fragen“ zeigt sie Seite für Seite mit Fragen dazwischen.
- **Üben, wenn du willst:** über 1000 Fragen und Karten mit wachsenden Abständen (SM-2), Schwachstellen, Vokabeln Deutsch und Englisch, acht Spiele rund um die Arbeit am Laser.
- **Nachschlagen:** Formelsammlung, Glossar mit 190 Begriffen, Konstanten, Normen, 104 Quellen, Taschenrechner.
- **Deutsch und Englisch** für alles, umschaltbar mit DE/EN oben auf der Seite.

Fluenz heißt überall **Mittelfluenz** $F=E_\mathrm{p}/(\pi w_0^2)$ mit dem 1/e²-Radius $w_0$ ([ADR 0010](docs/adr/0010-mittelfluenz.md)). Aussagen ohne belegte Quelle tragen das Zeichen „ungeprüft“ ([Stand der Prüfung](docs/offene-punkte.md)).

## Installieren

| Gerät | So geht es |
|---|---|
| **iPhone, iPad** | In Safari öffnen, Teilen-Symbol, „Zum Home-Bildschirm“ |
| **Android** | In Chrome öffnen, Menü (drei Punkte), „App installieren“ oder „Zum Startbildschirm hinzufügen“ |
| **PC** | In Chrome oder Edge öffnen, Installieren-Symbol rechts in der Adresszeile |

Neue Versionen meldet die App beim Öffnen mit „Aktualisieren“. Von Hand geht es unter Einstellungen (Zahnrad auf der Startseite) → „Nach Update suchen“.

**Lernstand:** Er liegt nur auf dem Gerät. Unter Einstellungen → „Backup exportieren“ sicherst du ihn oder nimmst ihn auf ein anderes Gerät mit.

## Entwickeln

Reines HTML, CSS und JavaScript ohne Build-Schritt. Die Inhalte sind JSON-Dateien in `content/`.

```bash
python -m http.server 8080     # dann http://localhost:8080/?nosw=1 öffnen (ohne Service Worker)
```

```bash
node --test                          # Logik, Animationen, Übersetzung, Quellen
python tools/validate_content.py     # Inhalte, Verweise, Fluenz-Definition, Zeichnungen
python tools/release.py --check      # Version und Offline-Liste passen zu den Dateien
```

**Neue Version:** `python tools/release.py --bump patch` zählt die Version hoch und schreibt die Offline-Liste in `sw.js`. Ohne diesen Schritt bleibt die installierte App beim alten Stand. GitHub Pages liefert den Branch `main` aus.

## Dokumentation

- [Inhalte schreiben](docs/inhalte-schreiben.md): alle Formate für Kapitel, Themen, Fragen, Abbildungen und Animationen
- [Lernpfad](docs/lernpfad.md): Etappen, Didaktik, Übungslogik
- [Roadmap](docs/roadmap.md): Versionen und was als Nächstes kommt
- [Offene Punkte](docs/offene-punkte.md): Stand der Faktenprüfung
- [Architekturentscheidungen](docs/adr/)

Formeln setzt [KaTeX](https://katex.org) (MIT-Lizenz, lokal eingebunden). Alle Abbildungen sind selbst gezeichnet.
