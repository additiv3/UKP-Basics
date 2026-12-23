# ADR 0010 · Fluenz heißt immer Mittelfluenz

**Status:** angenommen (Version 0.10)

**Kontext:** Für einen Gauß-Strahl stehen in der Literatur zwei Definitionen nebeneinander: die Spitzenfluenz $F_0=2E_\mathrm{p}/(\pi w_0^2)$ in der Strahlmitte und die Mittelfluenz $F=E_\mathrm{p}/(\pi w_0^2)$ über den Kreis mit dem $1/e^2$-Radius. Bis Version 0.9 rechnete die App mit der Spitzenfluenz, die AG alp veröffentlicht dagegen mit der Mittelfluenz (z. B. Franz et al. 2022). Wer beides mischt, liegt um den Faktor 2 daneben.

**Entscheidung:**

- $F$ und $F_\mathrm{th}$ sind in der ganzen App **Mittelfluenzen**. $w_0$ ist der $1/e^2$-Radius, $d=2w_0$ der $1/e^2$-Durchmesser.
- Die Spitzenfluenz heißt immer $F_0=2F$ und kommt nur vor, wo Literaturwerte umgerechnet werden. Dann stehen Definition und umgerechneter Wert dabei.
- Lokal gilt $F(r)=2F\,e^{-2r^2/w_0^2}$, abgetragen wird über der **lokalen Schwelle** $2F_\mathrm{th}$. Die beiden Zweien kürzen sich, deshalb bleiben $D^2=2w_0^2\ln(F/F_\mathrm{th})$, $z=\delta\ln(F/F_\mathrm{th})$ und das Optimum bei $e^2F_\mathrm{th}$ unverändert. Die Spitzenintensität ist $I_0\approx2F/\tau$.
- **Notation am Ort:** Ein Block, der eine Fluenz nennt, sagt „Mittelfluenz“ im Text oder trägt das Feld `"fluenz": "mittel"`. Dann zeigt die App den Hinweis „$F$, $F_\mathrm{th}$ in dieser App: Mittelfluenz $E_\mathrm{p}/(\pi w_0^2)$“, höchstens einmal je Seite. `"fluenz": "keine"` steht für J/cm² ohne Laserfluenz (z. B. Ausspracheübungen).
- `tools/validate_content.py` lehnt Blöcke ab, die eine Fluenz ohne Definition nennen.

**Alternativen:** Spitzenfluenz beibehalten (in der Literatur verbreitet, aber nicht in der eigenen Gruppe); beide Werte überall nebeneinander (doppelt so viele Zahlen, die eigentliche Verwechslungsgefahr bleibt).

**Folgen:** Die Zahlenantworten einiger Rechenfragen haben sich mit Version 0.10 halbiert oder verdoppelt; ihre IDs und Lernstände bleiben erhalten (Liste in `docs/offene-punkte.md`). Simulationen, Spiele, Formelsammlung und Glossar nutzen dieselbe Definition.
