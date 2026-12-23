"""K12 to K14 and K22 to K24: scientific practice, lab routines, first experiments, evaluation."""
import math

from .kit import L, W, dec, figure, gauss, noise, width


@figure("paper-lesen", "Trichter mit drei Lesedurchgängen: überfliegen, verstehen, prüfen; in jedem Durchgang bleiben weniger Paper übrig", "Funnel with three reading passes: skim, understand, check; fewer papers remain after every pass")
def paper_lesen(f):
    f.h = 206
    rows = [
        (L("1 Überfliegen", "1 skim"), L("5 Minuten", "5 minutes"), L("Titel, Abstract, Bilder, Schluss", "title, abstract, figures, conclusion"), L("Ist das relevant?", "Is it relevant?"), "accent", 150, 126),
        (L("2 Verstehen", "2 understand"), L("30 Minuten", "30 minutes"), L("Methoden, Ergebnisse, Achsen", "methods, results, axes"), L("Was wurde wie gemessen?", "What was measured, how?"), "violet", 124, 100),
        (L("3 Prüfen", "3 check"), L("nur die besten", "only the best"), L("Definitionen, Zahlen, Schlüsse", "definitions, numbers, conclusions"), L("Was fehlt?", "What is missing?"), "ok", 98, 80),
    ]
    cx, y, h = 80, 10, 56
    for i, (name, time, what, ask, c, wa, wb) in enumerate(rows):
        ya = y + i * (h + 8)
        f.poly([(cx - wa / 2, ya), (cx + wa / 2, ya), (cx + wb / 2, ya + h), (cx - wb / 2, ya + h)], f"area-{c}", close=True)
        f.text(cx, ya + 25, name, "s" if i else "t", "middle", b=True, c=c)
        f.text(cx, ya + 41, time, "x", "middle")
        f.text(166, ya + 24, what, "x")
        f.text(166, ya + 41, ask, "s", b=True)


@figure("forschungsfrage", "Vom Thema zur Frage in vier Bausteinen: Lücke, Frage, Methode, Nutzen", "From topic to question in four building blocks: gap, question, method, benefit")
def forschungsfrage(f):
    f.h = 142
    items = [(L("Lücke", "gap"), L("Was weiß noch", "What is still"), L("keiner?", "unknown?"), "crack"), (L("Frage", "question"), L("Was genau", "What exactly do"), L("willst du wissen?", "you want to know?"), "accent"), (L("Methode", "method"), L("Wie findest", "How will you"), L("du es heraus?", "find out?"), "violet"), (L("Nutzen", "benefit"), L("Wem hilft", "Who does it"), L("die Antwort?", "help?"), "ok")]
    bw, bh = 152, 50
    pos = [(10, 12), (178, 12), (178, 80), (10, 80)]
    for (t, a, b, c), (x, y) in zip(items, pos):
        f.rect(x, y, bw, bh, f"area-{c}", r=10)
        f.text(x + 12, y + 18, t, "t", b=True, c=c)
        f.text(x + 12, y + 33, a, "x")
        f.text(x + 12, y + 45, b, "x")
    f.arrow(163, 37, 176, 37, "line", 5)
    f.arrow(254, 64, 254, 78, "line", 5)
    f.arrow(177, 105, 164, 105, "line", 5)


@figure("kurven-englisch", "Beispielkurve mit englischen Beschreibungen: rises steeply, peaks, drops, levels off, plateau, dip", "Example curve with English descriptions: rises steeply, peaks, drops, levels off, plateau, dip")
def kurven_englisch(f):
    f.h = 200
    x0, y0 = 26, 168
    f.axes(x0, y0, 332, 16, "", "")
    pts = [(26, 158), (52, 152), (74, 120), (92, 66), (110, 42), (128, 60), (146, 92), (166, 104), (190, 106), (214, 105), (232, 116), (244, 132), (258, 112), (280, 84), (306, 60), (326, 48)]
    d = f"M{pts[0][0]} {pts[0][1]}"
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        d += f"C{p1[0] + (p2[0] - p0[0]) / 6:.1f} {p1[1] + (p2[1] - p0[1]) / 6:.1f} {p2[0] - (p3[0] - p1[0]) / 6:.1f} {p2[1] - (p3[1] - p1[1]) / 6:.1f} {p2[0]} {p2[1]}"
    f.path(d, "accent")
    f.text(33, 82, "rises", "s", b=True)
    f.text(33, 96, "steeply", "s", b=True)
    f.text(110, 30, "peaks", "s", "middle", b=True, c="laser")
    f.circle(110, 42, 4, "f-laser")
    f.text(146, 74, "drops", "s", b=True)
    f.text(190, 94, "levels off", "s", "middle", b=True)
    f.text(190, 122, "plateau", "x", "middle")
    f.circle(244, 132, 4, "f-laser")
    f.text(244, 150, "dips", "s", "middle", b=True, c="laser")
    f.text(290, 98, "recovers", "s", b=True)
    f.text(W / 2, 190, L("steigt steil · Maximum · fällt · flacht ab · Delle · erholt sich", "say what the curve does, then give the number"), "x", "middle")


@figure("labortag", "Reihenfolge eines Labortags: Sicherheit, Laser aufwärmen, Leistung und Pulsdauer prüfen, Strahlweg prüfen, Fokus suchen, Versuch fahren, messen und protokollieren", "Order of a lab day: safety, warm up the laser, check power and pulse duration, check the beam path, find the focus, run the experiment, measure and log")
def labortag(f):
    steps = [(L("Sicherheit", "safety"), L("Schutzbrille", "goggles"), "crack"), (L("Aufwärmen", "warm up"), L("bis stabil", "until stable"), "heat"), (L("Laser", "laser"), L("P und τ prüfen", "check P and τ"), "laser"), (L("Strahlweg", "beam path"), L("Justage", "alignment"), "laser"),
             (L("Fokus", "focus"), L("Fokusserie", "focus series"), "accent"), (L("Versuch", "experiment"), L("nach Plan", "as planned"), "violet"), (L("Messen", "measure"), L("LSM, REM", "LSM, SEM"), "ok"), (L("Protokoll", "log"), L("sofort", "right away"), "ok")]
    bw, bh, gx = 74, 58, 8
    f.h = 158
    for i, (t, s, c) in enumerate(steps):
        row, k = divmod(i, 4)
        k = k if row == 0 else 3 - k
        x, y = 10 + k * (bw + gx), 10 + row * (bh + 20)
        f.rect(x, y, bw, bh, f"area-{c}", r=10)
        f.text(x + 8, y + 17, str(i + 1), "s", b=True, c=c)
        f.text(x + 8, y + 33, t, "x", b=True)
        f.text(x + 8, y + 48, s, "x")
    for k in range(3):
        f.arrow(10 + bw - 10 + k * (bw + gx), 23, 10 + bw + gx + 3 + k * (bw + gx), 23, "line", 4)
        f.arrow(10 + 3 * (bw + gx) + 3 - k * (bw + gx), 101, 10 + 3 * (bw + gx) - gx - 10 - k * (bw + gx), 101, "line", 4)
    f.arrow(10 + 3 * (bw + gx) + bw / 2, 69, 10 + 3 * (bw + gx) + bw / 2, 87, "line", 5)


@figure("zwei-spiegel", "Justage mit zwei Spiegeln: Der erste Spiegel stellt den Strahl auf die nahe Blende, der zweite auf die ferne Blende; mehrmals abwechseln", "Alignment with two mirrors: the first mirror puts the beam on the near iris, the second on the far iris; alternate several times")
def zwei_spiegel(f):
    f.h = 198
    ax, ay, bx, by = 66, 150, 66, 58
    f.line(8, ay, ax, ay, "laser")
    f.line(ax, ay, bx, by, "laser")
    f.line(bx, by, 326, by, "ok dash")
    f.line(bx, by, 326, by + 26, "laser")
    f.line(ax - 14, ay - 14, ax + 14, ay + 14, "line thick")
    with f.anim("swing", t=2, a="5deg", cx=bx, cy=by):
        f.line(bx - 14, by + 14, bx + 14, by - 14, "line thick")
    f.text(ax + 22, ay + 6, L("Spiegel 1", "mirror 1"), "s", b=True)
    f.text(ax + 22, ay + 21, L("stellt die nahe Blende", "for the near iris"), "x")
    f.text(12, 26, L("Spiegel 2", "mirror 2"), "s", b=True)
    f.text(12, 40, L("stellt die ferne Blende", "for the far iris"), "x")
    for x, name in ((166, L("nahe Blende", "near iris")), (300, L("ferne Blende", "far iris"))):
        f.line(x, by - 24, x, by - 5, "line thick")
        f.line(x, by + 5, x, by + 32, "line thick")
        f.text(x, by + 50, name, "s", "middle", b=True)
    f.text(250, 24, L("grün: Sollachse", "green: target axis"), "x", "middle", b=True, c="ok")
    f.note(192, L("abwechselnd zentrieren, bis beide Blenden passen", "alternate until the beam passes both irises"))


@figure("fokusserie", "Fokusserie: Krater bei verschiedenen Höhen z; im Fokus ist der Krater am kleinsten, weit außerhalb entsteht keiner mehr", "Focus series: craters at different heights z; at the focus the crater is smallest, far outside no crater forms")
def fokusserie(f):
    f.h = 190
    cx, cy, w0, zr, thr = 170, 62, 6.6, 40, 13.0  # thr: F/F_th in the focus

    def w(z):
        return w0 * math.sqrt(1 + (z / zr) ** 2)

    def d(z):
        r = thr / (1 + (z / zr) ** 2)
        return w(z) * math.sqrt(2 * math.log(r)) if r > 1 else 0

    zs = [-150 + 300 * k / 60 for k in range(61)]
    f.poly([(cx + z, cy - w(z)) for z in zs] + [(cx + z, cy + w(z)) for z in reversed(zs)], "beam", close=True)
    f.line(cx, 14, cx, 150, "ok dash")
    f.text(cx + 6, 18, L("Fokus", "focus"), "s", b=True, c="ok")
    f.text(12, 18, L("Strahl entlang z", "beam along z"), "s")
    y = 128
    for z in range(-140, 141, 28):
        r = d(z) / 2
        f.line(cx + z, cy + w(z) + 4, cx + z, y - max(r, 2) - 3, "soft dots")
        if r > 0.5:
            f.circle(cx + z, y, r, "f-laser", o=0.85)
        else:
            f.path(f"M{cx + z - 3} {y - 3}l6 6m0 -6l-6 6", "soft")
    f.arrow(16, 156, 326, 156, "axis", 5)
    f.text(326, 171, L("Höhe z", "height z"), "s", "end")
    f.text(16, 171, L("kleinster Krater = Fokus (bei viel Energie)", "smallest crater = focus (at high energy)"), "s", b=True)
    f.note(186, L("× : zu wenig Fluenz, kein Krater", "× : fluence too low, no crater"), "start")


@figure("abschwaecher", "Abschwächer: Die Lambda-Halbe-Platte dreht die Polarisation um den doppelten Drehwinkel, der Polarisator teilt danach in durchgelassenen und ausgekoppelten Strahl", "Attenuator: the half-wave plate rotates the polarization by twice the angle, the polarizer then splits the beam into a transmitted and a rejected part")
def abschwaecher(f):
    f.h = 198
    y = 104
    f.arrow(10, y, 84, y, "laser")
    f.path(f"M108 {y}H208", "laser")
    f.arrow(250, y, 328, y, "laser")
    f.arrow(229, y - 20, 229, 34, "laser", 6)
    f.rect(90, y - 34, 11, 68, "glass edge", r=3)
    f.rect(208, y - 21, 42, 42, "glass edge", r=2)
    f.line(208, y + 21, 250, y - 21, "line")
    f.text(95, y + 52, L("λ/2-Platte,", "λ/2 plate,"), "s", "middle", b=True)
    f.text(95, y + 66, L("um θ gedreht", "rotated by θ"), "x", "middle")
    f.text(229, y + 40, L("Polarisator", "polarizer"), "s", "middle", b=True)

    def pol(cx, cy, a, c="line"):
        f.circle(cx, cy, 17, "soft thin")
        ux, uy = 14 * math.cos(a), 14 * math.sin(a)
        f.arrow(cx - ux, cy + uy, cx + ux, cy - uy, c, 5, both=True)

    pol(46, y - 40, 0)
    pol(158, y - 40, math.radians(50), "violet")
    pol(298, y - 40, 0)
    f.text(158, y - 65, L("um 2θ gedreht", "rotated by 2θ"), "s", "middle", b=True, c="violet")
    f.text(236, 44, L("Rest in die Falle", "rest to the dump"), "x")
    f.text(290, y + 20, "P = P_{max}", "s", "middle", b=True)
    f.text(290, y + 36, "· cos^2(2θ)", "s", "middle", b=True)
    f.note(192, L("Der Laser selbst bleibt unverändert.", "The laser itself stays unchanged."), "start")


@figure("bohrstrategien", "Vier Bohrstrategien von oben und im Schnitt: Einzelpuls, Perkussion auf einer Stelle, Trepanieren entlang der Kontur, Wendeln Schicht für Schicht", "Four drilling strategies from above and in cross-section: single pulse, percussion on one spot, trepanning along the contour, helical drilling layer by layer")
def bohrstrategien(f):
    f.h = 214
    w, gap = 76, 5
    names = [L("Einzelpuls", "single pulse"), L("Perkussion", "percussion"), L("Trepanieren", "trepanning"), L("Wendeln", "helical")]
    hints = [(L("ein Puls,", "one pulse,"), L("dünne Folie", "thin foil")), (L("viele Pulse,", "many pulses,"), L("konisch", "tapered")), (L("Kontur, Kern", "contour, core"), L("fällt heraus", "drops out")), (L("viele Runden,", "many turns,"), L("steile Wand", "steep wall"))]
    for i in range(4):
        x = 10 + i * (w + gap)
        cx = x + w / 2
        f.text(cx, 14, names[i], "x", "middle", b=True)
        f.rect(x, 22, w, 62, "si edge", r=5)
        r = 21
        if i < 2:
            f.circle(cx, 53, 14, "hole edge")
            with f.anim("pulse", t=2.6 if i == 0 else 0.7):
                f.circle(cx, 53, 9, "f-laser")
        elif i == 2:
            f.circle(cx, 53, r + 4, "hole edge")
            f.circle(cx, 53, r - 5, "si edge")
            with f.anim("spin", t=2.6, cx=cx, cy=53):
                f.circle(cx, 53 - r + 0.5, 5.5, "f-laser")
        else:
            f.circle(cx, 53, r + 4, "hole edge")
            f.circle(cx, 53, r - 3, "laser dash thin")
            f.circle(cx, 53, r - 11, "laser dash thin", o=0.5)
            with f.anim("spin", t=1.2, cx=cx, cy=53):
                f.circle(cx, 53 - r + 3, 5.5, "f-laser")
        top, h = 104, 54
        th = 12 if i == 0 else h
        f.rect(x, top, w, th, "si edge", r=2)
        if i == 0:
            f.poly([(cx - 10, top - 1), (cx + 10, top - 1), (cx + 8, top + th + 1), (cx - 8, top + th + 1)], "hole", close=True)
        elif i == 1:
            f.poly([(cx - 14, top - 1), (cx + 14, top - 1), (cx + 5, top + th + 1), (cx - 5, top + th + 1)], "hole", close=True)
            f.path(f"M{cx - 14} {top}L{cx - 5} {top + th}M{cx + 14} {top}L{cx + 5} {top + th}", "line thin")
        elif i == 2:
            for s in (-1, 1):
                f.poly([(cx + s * 25, top - 1), (cx + s * 16, top - 1), (cx + s * 19, top + th + 1), (cx + s * 22, top + th + 1)], "hole edge", close=True)
        else:
            f.poly([(cx - 25, top - 1), (cx + 25, top - 1), (cx + 24, top + th + 1), (cx - 24, top + th + 1)], "hole", close=True)
            f.path(f"M{cx - 25} {top}L{cx - 24} {top + th}M{cx + 25} {top}L{cx + 24} {top + th}", "line thin")
            for k in range(4):
                f.ellipse(cx, top + 10 + 12 * k, 20, 4, "laser thin", o=0.7)
        f.text(cx, 176, hints[i][0], "x", "middle")
        f.text(cx, 190, hints[i][1], "x", "middle")
    f.note(209, L("oben: Draufsicht, unten: Schnitt", "top: top view, bottom: cross-section"))


@figure("versuchsfeld", "Punktmatrix für den Schwellenversuch: Zeilen mit steigender Pulsenergie, Spalten mit 1, 10, 100 und 1000 Pulsen", "Dot matrix for the threshold experiment: rows with increasing pulse energy, columns with 1, 10, 100 and 1000 pulses")
def versuchsfeld(f):
    f.h = 214
    x0, y0, dx, dy = 104, 46, 56, 25
    f.rect(70, 28, 236, 160, "si edge", r=8)
    for j, n in enumerate((1, 10, 100, 1000)):
        f.text(x0 + dx * j, 20, f"N = {n}", "s", "middle", b=True)
    fth = [2.0, 1.45, 1.1, 0.92]
    for i in range(6):
        e = 0.85 * 1.45 ** i
        for j in range(4):
            r = math.sqrt(max(0, math.log(e / fth[j]))) * 7.4
            x, y = x0 + dx * j, y0 + dy * i
            if r > 0.6:
                f.circle(x, y, r + 1.2, "f-laser", o=0.85)
            else:
                f.circle(x, y, 1.4, "f-line", o=0.55)
    f.arrow(48, 40, 48, 180, "axis", 5)
    f.text(10, 60, L("Puls-", "pulse"), "s", b=True)
    f.text(10, 75, L("energie", "energy"), "s", b=True)
    f.text(10, 90, L("steigt", "rises"), "x")
    f.text(W / 2 + 18, 206, L("mehr Pulse: Krater schon bei weniger Energie (Inkubation)", "more pulses: craters at lower energy (incubation)"), "x", "middle")


@figure("bohrfortschritt", "Bohrtiefe über der Pulszahl: Anfangs wächst das Loch gleichmäßig, dann wird es langsamer, weil die Wand steil ist, Partikel abschirmen und Energie an der Wand bleibt", "Drilling depth versus number of pulses: at first the hole grows steadily, then more slowly because the wall is steep, particles shield and energy is lost at the wall")
def bohrfortschritt(f):
    f.h = 214
    x0, y0 = 30, 96

    def dep(u):
        return 72 * (1 - math.exp(-2.6 * u))

    f.axes(x0, y0, 332, 12, L("Pulszahl N", "number of pulses N"), L("Tiefe", "depth"))
    f.curve(lambda u: (x0 + 290 * u, y0 - dep(u)), 0, 1, "accent")
    f.line(x0, y0, x0 + 290 * 0.36, y0 - 72 * 2.6 * 0.36, "soft dash")
    top = 126
    f.rect(12, top, 316, 80, "cer edge", r=3)
    for u, nm in ((0.08, "1"), (0.32, "2"), (0.62, "3"), (0.95, "4")):
        cx = x0 + 290 * u
        hh = dep(u) * 0.98
        f.circle(cx, y0 - dep(u), 4.2, "f-laser")
        k = 13
        f.poly([(cx - k, top - 1), (cx + k, top - 1), (cx + 2, top + hh), (cx - 2, top + hh)], "hole edge", close=True)
        f.line(cx, y0 + 4, cx, top - 4, "soft dots")
    cx, hh = x0 + 290 * 0.95, dep(0.95) * 0.98
    rnd = noise(3)
    for _ in range(12):
        t = 0.2 + 0.6 * next(rnd)
        f.circle(cx + (next(rnd) - 0.5) * 16 * (1 - t), top + hh * t, 1.3, "f-crack")
    f.lines(186, 58, [L("später langsamer:", "slower later:"), L("schräge Wand, Partikel", "inclined wall, particles"), L("schirmen ab", "shield the light")], "x", dy=13)
    f.text(96, 18, L("anfangs gleichmäßig", "steady at first"), "x")


@figure("messverfahren", "Drei Messverfahren an einem tiefen Loch: Das Laser-Scanning-Mikroskop verliert an der steilen Wand das Signal, das Elektronenmikroskop zeigt Oberfläche und Rand scharf, der Querschliff zeigt das ganze Profil", "Three methods on a deep hole: the laser scanning microscope loses the signal at the steep wall, the electron microscope shows surface and rim sharply, the cross-section shows the full profile")
def messverfahren(f):
    f.h = 188
    w, top, h = 102, 66, 74
    for x, name, a, b in ((8, "LSM", L("Tiefe, Durchmesser,", "depth, diameter,"), L("Rauheit", "roughness")), (119, L("REM", "SEM"), L("Risse, Debris,", "cracks, debris,"), L("Schmelze", "melt")), (230, L("Querschliff", "cross-section"), L("Wandwinkel, Schäden", "wall angle, damage"), L("unter der Fläche", "below the surface"))):
        cx = x + w / 2
        f.text(cx, 16, name, "t", "middle", b=True)
        f.rect(x, top, w, h, "si edge", r=3)
        f.poly([(cx - 17, top - 1), (cx + 17, top - 1), (cx + 6, top + 54), (cx - 6, top + 54)], "hole edge", close=True)
        f.text(cx, 160, a, "x", "middle")
        f.text(cx, 174, b, "x", "middle")
    cx = 8 + w / 2
    f.focus(cx, 26, top + 10, 16, waist=2)
    f.path(f"M12 {top - 5}H{cx - 18}", "ok")
    f.path(f"M{cx + 18} {top - 5}H{8 + w - 4}", "ok")
    f.path(f"M{cx - 16} {top + 2}L{cx - 7} {top + 50}M{cx + 16} {top + 2}L{cx + 7} {top + 50}", "crack dash")
    f.text(cx, top + 68, L("rot: kein Signal", "red: no signal"), "x", "middle", b=True, c="crack")
    cx = 119 + w / 2
    f.line(cx, 24, cx, top - 6, "violet dash")
    f.path(f"M{cx - 17} {top - 1}H{119 + 3}M{cx + 17} {top - 1}H{119 + w - 3}", "violet")
    f.crack(cx - 24, top + 2, 20, 120, 1)
    for dx in (-38, -30, 26, 36):
        f.circle(cx + dx, top - 4, 1.8, "f-line")
    cx = 230 + w / 2
    f.path(f"M{cx - 17} {top}L{cx - 6} {top + 54}H{cx + 6}L{cx + 17} {top}", "accent")
    f.crack(cx + 9, top + 36, 26, 30, 1)
    f.dimv(cx - 27, top + 1, top + 54, "", cls="line thin")


@figure("quarz-coc", "Zwei transparente Werkstoffe im Vergleich: Quarzglas ist spröde und bekommt Ausbrüche und Risse, COC ist schmelzbar und bekommt runde Schmelzränder", "Two transparent materials compared: fused silica is brittle and gets break-outs and cracks, COC melts and gets rounded melt rims")
def quarz_coc(f):
    f.h = 196
    top, h, w = 40, 82, 152
    for x, name in ((10, L("Quarzglas", "fused silica")), (178, "COC")):
        f.text(x + w / 2, 18, name, "t", "middle", b=True)
        f.rect(x, top, w, h, "glass edge" if x < 100 else "poly edge", r=3)
    cx = 86
    f.path(f"M{cx - 46} {top - 1}l9 7l8 -2l5 12l6 26h36l6 -26l6 -10l8 3l9 -10Z", "hole edge")
    f.crack(cx - 18, top + 42, 28, 115, 1)
    f.crack(cx + 18, top + 42, 24, 60, 2)
    f.crack(cx + 34, top + 12, 20, 25, 1)
    cx = 254
    f.path(f"M{cx - 34} {top - 1}C{cx - 26} {top + 4} {cx - 26} {top + 40} {cx - 10} {top + 42}H{cx + 10}C{cx + 26} {top + 40} {cx + 26} {top + 4} {cx + 34} {top - 1}Z", "hole edge")
    for s in (-1, 1):
        f.path(f"M{cx + s * 34} {top}q{s * 3} -12 {s * 12} -9q{s * 8} 2 {s * 9} 9Z", "f-heat")
    f.path(f"M{cx - 28} {top + 14}C{cx - 25} {top + 40} {cx - 20} {top + 46} {cx} {top + 46}S{cx + 25} {top + 40} {cx + 28} {top + 14}", "heat")
    rows = [(L("Bandlücke etwa 9 eV", "band gap about 9 eV"), L("Bandlücke etwa 4 eV", "band gap about 4 eV")), (L("spröde", "brittle"), L("zäh, schmilzt", "tough, melts")), (L("Gefahr: Ausbrüche, Risse", "risk: break-outs, cracks"), L("Gefahr: Schmelze, Verfärbung", "risk: melt, discolouration"))]
    for i, (a, b) in enumerate(rows):
        f.text(86, 142 + 16 * i, a, "x", "middle", b=i == 2, c="crack" if i == 2 else None)
        f.text(254, 142 + 16 * i, b, "x", "middle", b=i == 2, c="heat" if i == 2 else None)


@figure("zwei-raender", "Fluenzprofil über einer Glasprobe mit zwei Schwellen: Über der höheren fehlt danach Material, über der niedrigeren ist das Glas nur verändert. Der Krater hat deshalb einen inneren und einen äußeren Rand", "Fluence profile above a glass sample with two thresholds: above the higher one material is missing afterwards, above the lower one the glass is only modified. The crater therefore has an inner and an outer edge")
def zwei_raender(f):
    f.h = 226
    cx, base, amp, w, top = 118, 100, 78, 62, 122
    x0, x1, xt = 14, 222, 232

    def profile(r):
        return cx + r, base - amp * math.exp(-2 * r * r / (w * w))

    def radius(share):
        return w * math.sqrt(math.log(1 / share) / 2)

    f.text(x0, 18, L("lokale Fluenz", "local fluence"), "s")
    f.curve(profile, -96, 96, "beam plain")
    f.curve(profile, -96, 96, "laser")
    f.line(x0, base, x1, base, "soft")
    f.rect(x0, top, x1 - x0, 44, "glass edge", r=2)
    def bowl(r, depth):
        """z = delta ln(F / F_th) of a Gaussian beam is a parabola."""
        return [(cx + r * k / 20, top + depth * (1 - (k / 20) ** 2)) for k in range(-20, 21)]

    ra, rm = radius(0.6), radius(0.2)
    with f.step(2):
        f.poly(bowl(rm, 27), "area-violet", close=True)
        f.poly(bowl(rm, 27), "violet thin")
    f.poly([(cx - ra, top - 1), *bowl(ra, 15), (cx + ra, top - 1)], "hole", close=True)
    f.poly(bowl(ra, 15), "line")
    for step, share, r, c, rows in (
        (1, 0.6, ra, "accent", (L("Schwelle für", "threshold for"), L("Abtrag", "ablation"))),
        (2, 0.2, rm, "violet", (L("Schwelle für", "threshold for"), L("Veränderung", "modification"))),
    ):
        y = base - amp * share
        with f.step(step):
            f.line(x0, y, x1, y, f"{c} thin dash")
            for side in (-1, 1):
                f.line(cx + side * r, y, cx + side * r, top, f"{c} thin dash")
            f.lines(xt, y - 6 if step == 1 else y + 2, rows, "s", dy=14, b=True, c=c)
    f.leader(cx + 8, top + 6, xt, top + 14, L("Material fehlt", "material missing"), "x")
    with f.step(2):
        f.leader(cx + 22, top + 16, xt, top + 34, L("nur verändert", "only modified"), "x")
    with f.step(3):
        for y, r, c, s in ((186, ra, "accent", L("Höhenprofil", "height profile")), (208, rm, "violet", L("Lichtmikroskop", "light microscope"))):
            f.arrow(cx - r, y, cx + r, y, c, 6, both=True)
            f.text(xt, y + 4, s, "s", b=True, c=c)


@figure("rueckseite", "Ein fokussierter Strahl läuft durch Glas: vorn entsteht der gewollte Krater, der größte Teil des Lichts geht hindurch und kann an der Rückseite Schaden machen", "A focused beam passes through glass: the intended crater forms at the front, most of the light passes through and can cause damage at the back side")
def rueckseite(f):
    f.h = 202
    cx, top, h = 128, 62, 78
    f.rect(16, top, 224, h, "glass edge", r=3)
    f.focus(cx, 8, top, 36, waist=6)
    f.poly([(cx - 6, top), (cx + 6, top), (cx + 20, top + h), (cx - 20, top + h)], "beam", close=True)
    f.crater(cx, top, 34, 11)
    f.poly([(cx - 20, top + h), (cx - 12, top + h - 9), (cx - 4, top + h - 5), (cx + 6, top + h - 11), (cx + 15, top + h - 4), (cx + 20, top + h)], "hole edge", close=True)
    f.crack(cx - 8, top + h - 8, 22, 250, 1)
    f.crack(cx + 8, top + h - 8, 20, 290, 2)
    f.rect(16, top + h + 14, 224, 14, "si edge", r=2)
    f.poly([(cx - 20, top + h), (cx + 20, top + h), (cx + 24, top + h + 14), (cx - 24, top + h + 14)], "beam", close=True)
    f.leader(cx + 16, top + 2, 252, 58, L("gewollter", "intended"), "s", dot=False)
    f.text(252, 73, L("Krater", "crater"), "s", b=True)
    f.leader(cx + 20, top + h - 4, 252, top + h - 12, L("Schaden an", "damage at the"), "s", dot=False)
    f.text(252, top + h + 3, L("der Rückseite", "back side"), "s", b=True, c="crack")
    f.leader(cx + 24, top + h + 20, 252, top + h + 26, L("Auflage", "support"), "s", dot=False)
    f.text(252, 94, L("das meiste Licht", "most light"), "x")
    f.text(252, 107, L("geht durch", "passes through"), "x")
    f.note(196, L("Nach jedem Versuch auch Rückseite und Auflage ansehen.", "After every run also check the back side and the support."))


@figure("schichtabtrag", "Schichtweiser Abtrag in drei Schritten: Oberfläche aufrauen, Lage für Lage mit gedrehter Schraffur abtragen, Fokus mit der Tiefe nachführen", "Layer-by-layer ablation in three steps: roughen the surface, remove layer after layer with rotated hatch, move the focus down with the depth")
def schichtabtrag(f):
    f.h = 166
    sx, sy, s = 14, 34, 118
    rx, top, rw, rh = 160, 62, 168, 90
    f.rect(sx, sy, s, s, "glass edge", r=4)
    f.rect(rx, top, rw, rh, "glass edge", r=3)
    f.text(sx + s / 2, 20, L("von oben", "from above"), "s", "middle")
    f.text(rx + rw / 2, 20, L("im Schnitt", "cross-section"), "s", "middle")
    q = 74
    qx, qy = sx + (s - q) / 2, sy + (s - q) / 2
    f.rect(qx, qy, q, q, "area-laser")

    def hatch(a):
        a = math.radians(a)
        for k in range(-7, 8):
            c = 7.2 * k
            pts = []
            for t in range(-60, 61, 2):
                x, y = c * -math.sin(a) + t * math.cos(a), c * math.cos(a) + t * math.sin(a)
                if abs(x) <= q / 2 - 2 and abs(y) <= q / 2 - 2:
                    pts.append((qx + q / 2 + x, qy + q / 2 + y))
            if len(pts) > 1:
                f.poly([pts[0], pts[-1]], "laser thin")

    px, pw = rx + 38, 92
    with f.step(1, 1):
        hatch(0)
        f.path(f"M{px} {top}" + "".join(f"l5.75 {4 if k % 2 == 0 else -4}" for k in range(16)), "laser")
        f.focus(px + 30, 30, top, 16)
        f.text(rx + rw / 2, top + 34, L("aufgeraute Fläche", "roughened surface"), "x", "middle")
        f.text(rx + rw / 2, top + 48, L("hat eine niedrigere Schwelle", "has a lower threshold"), "x", "middle")
    with f.step(2, 2):
        hatch(0)
        hatch(67)
        f.rect(px, top - 1, pw, 28, "hole")
        f.path(f"M{px} {top}V{top + 27}H{px + pw}V{top}", "line thin")
        for k in range(1, 3):
            f.line(px, top + 9 * k, px + pw, top + 9 * k, "soft dash")
        f.focus(px + 46, 30, top + 27, 20)
        f.text(rx + rw / 2, top + 48, L("Schraffur nach jeder", "rotate the hatch"), "x", "middle")
        f.text(rx + rw / 2, top + 62, L("Lage drehen", "after every layer"), "x", "middle")
    with f.step(3, 3):
        hatch(0)
        hatch(67)
        hatch(-46)
        f.poly([(px, top - 1), (px + pw, top - 1), (px + pw - 6, top + 62), (px + 6, top + 62)], "hole", close=True)
        f.path(f"M{px} {top}L{px + 6} {top + 62}H{px + pw - 6}L{px + pw} {top}", "line thin")
        f.focus(px + 56, 30, top + 62, 26)
        f.arrow(px + 16, top + 8, px + 16, top + 52, "accent", 6)
        f.text(px + 22, top + 34, "z", "s", b=True, c="accent")
        f.text(rx + rw / 2, top + 80, L("Fokus wandert mit nach unten", "the focus moves down, too"), "x", "middle")


@figure("nachfokussieren", "Tiefe Tasche in Glas: Bleibt der Fokus an der Oberfläche, wird der Strahl am Boden breit und die Fluenz sinkt; wandert der Fokus mit, bleibt sie gleich", "Deep pocket in glass: if the focus stays at the surface, the beam gets wide at the floor and the fluence drops; if the focus moves along, it stays the same")
def nachfokussieren(f):
    f.h = 214
    top, h, w, r = 62, 108, 154, 40
    xs = (8, 178)
    cl, cr = xs[0] + w / 2, xs[1] + w / 2
    f.text(cl, 18, L("Fokus bleibt oben", "focus stays on top"), "s", "middle", b=True, c="crack")
    f.text(cr, 18, L("Fokus wandert mit", "focus moves along"), "s", "middle", b=True, c="ok")
    slope = 0.25  # half width per unit of depth
    # depth in µm, in the drawing, share of the fluence at the floor for a Rayleigh length of 680 µm
    for k, (um, d) in enumerate(((100, 15), (350, 52), (600, 90)), 1):
        share = round(100 / (1 + (um / 680) ** 2))
        with f.step(k, k):
            for x, c in ((xs[0], cl), (xs[1], cr)):
                f.rect(x, top, w, h, "glass edge", r=2)
                f.rect(c - r, top - 1, 2 * r, d + 1, "hole")
                f.path(f"M{c - r} {top}V{top + d}H{c + r}V{top}", "line thin")
            f.focus(cl, 26, top, 1.6 + slope * 36, y1=top + d)
            f.line(cl - 1.6 - slope * d, top + d, cl + 1.6 + slope * d, top + d, "laser thick")
            f.focus(cr, 26, top + d, 1.6 + slope * (36 + d))
            f.line(cr - 1.6, top + d, cr + 1.6, top + d, "laser thick")
            for z in range(15, d + 1, 15):
                f.line(cr + r - 9, top + z, cr + r - 2, top + z, "ok thin")
            f.text(cl, 188, L(f"{um} µm tief", f"{um} µm deep"), "x", "middle")
            f.text(cr, 188, L(f"{um} µm tief", f"{um} µm deep"), "x", "middle")
            f.text(cl, 203, L(f"F am Boden: {share} %", f"F at the floor: {share} %"), "s", "middle", b=True, c="crack" if share < 90 else None)
            f.text(cr, 203, L("F am Boden: über 99 %", "F at the floor: over 99 %"), "s", "middle", b=True, c="ok")


@figure("fehlerbilder", "Sechs typische Bilder unter dem Mikroskop: Ausbruch, Risse, Schmelzrand, Riffel, Debris, Verfärbung", "Six typical pictures under the microscope: break-out, cracks, melt rim, ripples, debris, discolouration")
def fehlerbilder(f):
    f.h = 226
    w, h = 100, 84
    names = [("ausbruch", L("Ausbruch", "break-out")), ("riss", L("Risse", "cracks")), ("schmelze", L("Schmelzrand", "melt rim")), ("riffel", "LIPSS"), ("debris", L("Debris", "debris")), ("farbe", L("Verfärbung", "discolouration"))]
    rnd = noise(9)
    for i, (pid, name) in enumerate(names):
        x, y = 10 + (i % 3) * (w + 10), 8 + (i // 3) * (h + 26)
        cx, cy = x + w / 2, y + h / 2
        with f.part(pid):
            f.rect(x, y, w, h, "glass edge" if pid != "farbe" else "poly edge", r=8)
            if pid == "farbe":
                f.circle(cx, cy, 34, "area-heat")
            if pid == "ausbruch":
                pts = []
                for k in range(22):
                    a = 2 * math.pi * k / 22
                    r = 25 + (9 if k % 5 in (1, 2) else 0) * next(rnd) + 3 * next(rnd)
                    pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
                f.poly(pts, "hole edge", close=True)
            else:
                if pid == "schmelze":
                    f.circle(cx, cy, 29, "f-heat")
                f.circle(cx, cy, 22, "hole edge")
            if pid == "riss":
                for a, ln in ((20, 24), (100, 18), (165, 26), (250, 20), (315, 22)):
                    r = math.radians(a)
                    f.crack(cx + 22 * math.cos(r), cy + 22 * math.sin(r), ln, a, 1)
            if pid == "riffel":
                for k in range(-4, 5):
                    u = 4.6 * k
                    hh = math.sqrt(max(0, 21 * 21 - u * u))
                    f.path(f"M{cx - hh:.1f} {cy + u:.1f}q{hh / 2:.1f} -2 {hh:.1f} 0t{hh:.1f} 0", "accent thin")
            if pid == "debris":
                for _ in range(34):
                    a, r = 2 * math.pi * next(rnd), 24 + 18 * next(rnd)
                    f.circle(cx + r * math.cos(a), cy + r * math.sin(a) * 0.85, 0.9 + 1.5 * next(rnd), "f-line")
            f.text(cx, y + h + 16, name, "s", "middle", b=True)


@figure("wochenplan", "Zeitplan für sechs Wochen: einarbeiten, Strahl vermessen, Schwelle an Quarzglas, Flächenabtrag, COC, auswerten; das Protokoll läuft immer mit", "Schedule for six weeks: training, beam measurement, threshold of fused silica, area ablation, COC, evaluation; the log runs all the time")
def wochenplan(f):
    x0, per, top, dy = 118, 35.5, 30, 25
    rows = [(L("Einweisung, Anlage", "training, machine"), 0, 1.3, "crack"), (L("Strahl vermessen", "measure the beam"), 0.7, 1.8, "laser"), (L("A: Schwelle Glas", "A: threshold, glass"), 1.5, 3, "accent"), (L("B: Fläche Glas", "B: area, glass"), 2.7, 4.3, "accent"), ("C: COC", 3.9, 5.2, "violet"), (L("Auswerten", "evaluate"), 1.8, 6, "ok"), (L("Protokoll", "log"), 0, 6, "soft")]
    f.h = top + dy * len(rows) + 8
    for k in range(7):
        f.line(x0 + per * k, top - 8, x0 + per * k, f.h - 8, "soft thin", o=0.5)
        if k < 6:
            f.text(x0 + per * (k + 0.5), 16, str(k + 1), "s", "middle", b=True)
    f.text(10, 16, L("Woche", "week"), "s", b=True)
    for i, (name, a, b, c) in enumerate(rows):
        y = top + dy * i
        f.text(10, y + 12, name, "x")
        f.rect(x0 + per * a, y + 2, per * (b - a), 13, f"f-{c}", r=6.5)


@figure("fluenz-drei-wege", "Derselbe Puls, drei Zahlen: Mittelfluenz F, Spitzenfluenz 2F, und ein Viertel davon, wenn der Durchmesser als Radius eingesetzt wird", "The same pulse, three numbers: mean fluence F, peak fluence 2F, and a quarter if the diameter is used as the radius")
def fluenz_drei_wege(f):
    f.h = 186
    base = 128
    f.text(W / 2, 18, L("gleicher Puls: 10 µJ, w_0 = 15 µm", "same pulse: 10 µJ, w_0 = 15 µm"), "t", "middle", b=True)
    items = [(60, 1.41, "1.41", "E/(πw_0^2)", L("Mittelfluenz", "mean fluence"), "accent"), (170, 2.83, "2.83", "2E/(πw_0^2)", L("Spitzenfluenz", "peak fluence"), "laser"), (280, 0.354, "0.35", "E/(πd^2)", L("falsch: d statt w_0", "wrong: d for w_0"), "crack")]
    for cx, v, s, formula, name, c in items:
        hh = v * 30
        f.rect(cx - 27, base - hh, 54, hh, f"f-{c}", r=3)
        f.text(cx, base - hh - 7, dec(s), "t", "middle", b=True)
        f.text(cx, base + 18, formula, "s", "middle", b=True)
        f.text(cx, base + 34, name, "x", "middle", b=True, c=c)
    f.line(20, base, 320, base, "axis")
    f.text(10, 40, "J/cm^2", "x")
    f.note(180, L("Deshalb gehört die Definition immer an die Zahl.", "That is why the definition always belongs next to the number."))


@figure("d2-pruefen", "Vier D²-Auftragungen im Vergleich: Punkte auf einer Geraden, obere Punkte über der Geraden, steilere Gerade bei vielen Pulsen, zwei parallele Geraden für zwei Ränder", "Four D² plots compared: points on a line, upper points above the line, steeper line for many pulses, two parallel lines for two edges")
def d2_pruefen(f):
    f.h = 254
    w, h = 156, 98
    noise_px = (1.5, -2, 1.5, -1, 2, -1.5)
    cells = [("gerade", L("alle auf der Geraden", "all on the line")), ("oben", L("oben zu groß", "too large at the top")), ("steiler", L("viele Pulse: steiler", "many pulses: steeper")), ("raender", L("zwei Geraden", "two lines"))]
    for i, (pid, name) in enumerate(cells):
        x, y = 8 + (i % 2) * (w + 12), 6 + (i // 2) * (h + 26)
        ox, oy = x + 16, y + h - 17

        def series(start, slope, last, c, lift=(0,) * 6, fit=6):
            """Dots along a line that leaves the axis at start; lift moves single dots up, only the first fit dots are fitted."""
            step = last / 6.4
            f.line(ox + start, oy, ox + start + step * (fit + 0.35), oy - slope * step * (fit + 0.35), f"{c} thin")
            if fit < 6:
                f.line(ox + start + step * (fit + 0.35), oy - slope * step * (fit + 0.35), ox + start + last, oy - slope * last, f"{c} thin dash")
            for k in range(6):
                dx = step * (k + 1)
                f.circle(ox + start + dx, oy - slope * dx - lift[k] + noise_px[k], 3.6, "f-crack" if lift[k] else f"f-{c}")

        with f.part(pid):
            f.rect(x, y, w, h, "card", r=8)
            f.arrow(ox, oy, x + w - 8, oy, "axis", 4)
            f.arrow(ox, oy, ox, y + 8, "axis", 4)
            f.text(ox + 6, y + 15, "D^2", "x")
            f.text(x + w - 8, oy + 11, "ln E_p", "x", "end")
            if pid == "gerade":
                series(16, 0.6, 104, "accent")
            elif pid == "oben":
                series(16, 0.44, 104, "accent", (0, 0, 0, 0, 13, 22), fit=4)
            elif pid == "steiler":
                series(46, 0.42, 74, "accent")
                series(12, 0.66, 98, "violet")
                f.text(x + w - 8, oy - 5, "N = 1", "x", "end", b=True, c="accent")
                f.text(ox + 72, oy - 55, "N = 100", "x", "end", b=True, c="violet")
            else:
                series(46, 0.56, 76, "accent")
                series(12, 0.56, 106, "violet")
                f.text(x + w - 8, oy - 5, L("innen", "inner"), "x", "end", b=True, c="accent")
                f.text(ox + 56, oy - 54, L("außen", "outer"), "x", "end", b=True, c="violet")
            f.text(x + w / 2, y + h + 16, name, "s", "middle", b=True)


@figure("rauheit-ursachen", "Drei Ursachen für raue Böden: Spuren durch großen Hatch, feine Riffel durch Interferenz, Schmelztropfen durch Wärme", "Three causes of rough floors: tracks from a large hatch, fine ripples from interference, melt droplets from heat")
def rauheit_ursachen(f):
    f.h = 168
    w, top = 102, 36
    for x, name, scale, fix, kind in ((8, L("Spuren", "tracks"), L("Abstand = Hatch h", "spacing = hatch h"), L("Hatch verkleinern", "reduce the hatch"), 0), (119, L("Riffel (LIPSS)", "ripples (LIPSS)"), L("Abstand ≈ Wellenlänge", "spacing ≈ wavelength"), L("Polarisation, Fluenz", "polarization, fluence"), 1), (230, L("Tropfen", "droplets"), L("unregelmäßig", "irregular"), L("weniger Wärme", "less heat"), 2)):
        cx = x + w / 2
        f.text(cx, 18, name, "s", "middle", b=True)
        if kind == 0:
            pts = [(x + w * k / 80, top + 22 + 11 * abs(math.sin(math.pi * 3 * k / 80)) ** 0.7 * -1 + 11) for k in range(81)]
        elif kind == 1:
            pts = [(x + w * k / 160, top + 26 + 3 * math.sin(2 * math.pi * 13 * k / 160)) for k in range(161)]
        else:
            pts = [(x + w * k / 160, top + 28) for k in range(161)]
        f.poly([(x, top + 76)] + pts + [(x + w, top + 76)], "cer edge", close=True)
        if kind == 2:
            for dx, r in ((18, 6), (42, 9), (63, 5), (84, 7)):
                f.path(f"M{x + dx - r} {top + 28}A{r} {r * 0.95:.1f} 0 0 1 {x + dx + r} {top + 28}Z", "f-heat")
        if kind == 0:
            f.dim(x + w / 3, x + 2 * w / 3, top + 5, "h", tcls="s", b=True)
        f.text(cx, 128, scale, "x", "middle")
        f.text(cx, 146, "→ " + fix, "x", "middle", b=True, c="ok")


@figure("kontrollfelder", "Probenlayout mit Kontrollfeldern: am Anfang und am Ende steht derselbe Referenzparameter, dazwischen die Versuchsfelder in gemischter Reihenfolge mit Wiederholungen", "Sample layout with control fields: the same reference setting at the start and at the end, in between the test fields in mixed order with repetitions")
def kontrollfelder(f):
    f.h = 178
    f.rect(10, 12, 320, 116, "glass edge", r=8)
    order = ["R", "C", "A", "D", "B", "A", "D", "B", "C", "R"]
    colors = {"R": "area-ok", "A": "area-accent", "B": "area-violet", "C": "area-laser", "D": "area-heat"}
    for i, k in enumerate(order):
        row, c = divmod(i, 5)
        x, y = 24 + c * 60, 24 + row * 50
        f.rect(x, y, 46, 40, colors[k], r=5)
        f.text(x + 23, y + 25, k, "t", "middle", b=True)
        f.text(x + 4, y + 10, str(i + 1), "x", check=False)
    f.text(10, 148, L("R: Referenz, zuerst und zuletzt", "R: reference, first and last"), "s", b=True, c="ok")
    f.text(10, 166, L("A bis D: gemischt und jeweils doppelt", "A to D: mixed and each done twice"), "s")


@figure("literaturmatrix", "Literaturmatrix: eine Zeile je Paper, Spalten für Werkstoff, Laser, Strategie, Zielgröße und Ergebnis; leere und widersprüchliche Felder zeigen mögliche Lücken", "Literature matrix: one row per paper, columns for material, laser, strategy, target value and result; empty and contradictory fields point to possible gaps")
def literaturmatrix(f):
    f.h = 206
    cols = [L("Werkstoff", "material"), L("Laser", "laser"), L("Strategie", "strategy"), L("Zielgröße", "target"), L("Ergebnis", "result")]
    x0, y0, cw, rh = 62, 30, 53, 25
    for j, c in enumerate(cols):
        f.text(x0 + cw * j + cw / 2 - 2, 20, c, "x", "middle", b=True)
    grid = ["fffff", "fff-f", "ffffx", "ff-ff", "ffffx"]
    for i, row in enumerate(grid):
        y = y0 + rh * i
        f.text(12, y + 14, f"Paper {i + 1}", "x")
        for j, k in enumerate(row):
            x = x0 + cw * j
            f.rect(x, y, cw - 5, rh - 6, {"f": "area-accent", "-": "crack dash thin", "x": "area-heat"}[k], r=5)
            if k == "x":
                f.text(x + (cw - 5) / 2, y + 14, "≠", "t", "middle", b=True, c="heat")
            if k == "-":
                f.text(x + (cw - 5) / 2, y + 14, "?", "t", "middle", b=True, c="crack")
    f.text(12, 174, L("? fehlt: hat noch niemand gemessen", "? missing: nobody has measured it yet"), "s", b=True, c="crack")
    f.text(12, 192, L("≠ widerspricht sich: warum?", "≠ contradictory: why?"), "s", b=True, c="heat")
    f.text(322, 192, L("Kandidaten für deine Lücke", "candidates for your gap"), "x", "end")


@figure("abstract-bausteine", "Ein Beispiel-Abstract aus fünf Sätzen mit Farbmarken: Hintergrund, Ziel, Methode, Ergebnis, Schluss", "An example abstract of five sentences with colour marks: background, aim, method, result, conclusion")
def abstract_bausteine(f):
    rows = [(L("Hintergrund", "Background"), "soft", None, "Glass cores allow finer wiring,", "but drilling them is slow."),
            (L("Ziel", "Aim"), "accent", "Here we investigate", "how the", "pulse number affects the taper."),
            (L("Methode", "Method"), "violet", "Holes were drilled", "at 515 nm", "and measured with a microscope."),
            (L("Ergebnis", "Result"), "laser", "We observe that", "the taper", "decreases with the pulse number."),
            (L("Schluss", "Conclusion"), "ok", "This suggests that", "more pulses", "straighten the wall.")]
    dy = 40
    f.h = 16 + dy * len(rows) + 14
    f.rect(94, 6, 240, dy * len(rows) + 8, "card", r=8)
    for i, (name, col, key, a, b) in enumerate(rows):
        y = 12 + dy * i
        f.rect(6, y, 82, 32, f"area-{col}", r=8)
        f.text(47, y + 20, name, "s", "middle", b=True, c=None if col == "soft" else col)
        f.rect(98, y, 3.5, 32, f"f-{col}", r=1.7)
        x = 110
        if key:
            x += f.text(x, y + 13, key, "s", b=True, c=col) + 5
        f.text(x, y + 13, a, "s")
        f.text(110, y + 28, b, "s")
    f.note(f.h - 5, L("Beispiel zum Üben, kein echtes Ergebnis", "practice example, not a real result"))


@figure("forschungslandkarte", "Wer an UKP im Packaging arbeitet: Chiphersteller treiben den Bedarf, Substrathersteller und Montagedienstleister fertigen, Anlagenbauer liefern die Maschinen, die Forschung klärt die Physik", "Who works on ultrashort pulses in packaging: chip makers drive the demand, substrate makers and assembly services produce, machine builders supply the tools, research explains the physics")
def forschungslandkarte(f):
    f.h = 216
    w, h = 154, 62
    cards = [(8, 8, "accent", L("Chiphersteller", "Chip makers"), L("und Foundries", "and foundries"), L("treiben neue Aufbauten", "drive new packages")),
             (178, 8, "violet", L("Substrathersteller", "Substrate makers"), L("und OSATs", "and OSATs"), L("fertigen in Serie", "produce in volume")),
             (8, 146, "heat", L("Anlagenbauer", "Machine builders"), None, L("liefern die Prozesse", "supply the processes")),
             (178, 146, "ok", L("Forschung", "Research"), None, L("klärt die Physik dahinter", "explains the physics"))]
    for x, y, c, a, b, s in cards:
        cy = y + h if y < 100 else y
        f.arrow(170 + (-34 if x < 100 else 34), 108 + (-19 if y < 100 else 19), x + w / 2 + (20 if x < 100 else -20), cy + (2 if y < 100 else -2), "line thin", 5, both=True)
        f.rect(x, y, w, h, f"area-{c}", r=10)
        f.text(x + 12, y + 19, a, "t", b=True, c=c)
        if b:
            f.text(x + 12, y + 34, b, "t", b=True, c=c)
        f.text(x + 12, y + (51 if b else 36), s, "x")
    f.circle(194, 194, 3.5, "f-ok")
    f.text(203, 198, L("hier bist du", "you are here"), "x", b=True, c="ok")
    f.rect(84, 90, 172, 36, "card", r=18)
    f.text(170, 113, L("UKP im Packaging", "USP in packaging"), "t", "middle", b=True)


@figure("journal-landkarte", "Zeitschriften und Konferenzen nach Frage geordnet: Laser und Optik, Werkstoff und Oberfläche, Prozess und Fertigung", "Journals and conferences sorted by question: laser and optics, material and surface, process and manufacturing")
def journal_landkarte(f):
    rows = [("accent", L("Laser und Optik", "Laser and optics"), L("Wie forme ich Strahl und Puls?", "How do I shape beam and pulse?"), [["Optics Express", "Optics Letters", "*CLEO"]]),
            ("violet", L("Werkstoff und Oberfläche", "Material and surface"), L("Was passiert im Material?", "What happens in the material?"), [["Applied Physics A", "Applied Surface Science"], ["Physical Review B"]]),
            ("heat", L("Prozess und Fertigung", "Process and manufacturing"), L("Wie wird ein Bauteil daraus?", "How does it become a part?"), [["Optics & Laser Technology", "*LiM", "*LPM"], ["Journal of Laser Applications", "*ICALEO"]])]
    y = 8
    for c, name, ask, lines in rows:
        h = 46 + 25 * len(lines)
        f.rect(6, y, 328, h, f"area-{c}", r=10)
        f.text(18, y + 18, name, "t", b=True, c=c)
        f.text(18, y + 33, ask, "x")
        for i, chips in enumerate(lines):
            x = 16
            for s in chips:
                conf = s.startswith("*")
                s = s.lstrip("*")
                w = width(s, 11, True) + 16
                f.rect(x, y + 41 + 25 * i, w, 20, "hole line thin" if conf else "hole", r=10 if conf else 4)
                f.text(x + w / 2, y + 55 + 25 * i, s, "x", "middle", b=True)
                x += w + 6
        y += h + 8
    f.rect(16, y + 1, 26, 13, "area-soft", r=3)
    f.text(48, y + 11, L("Zeitschrift", "journal"), "x")
    f.rect(136, y + 1, 26, 13, "line thin", r=6.5)
    f.text(168, y + 11, L("Konferenz", "conference"), "x")
    f.h = y + 20


@figure("literatur-ablauf", "Vom Fund zum Zitat in vier Schritten: Paper über den DOI importieren, Eintrag in Zotero mit Zitierschlüssel und Tags, Notiz mit Parametertabelle, Zitat im eigenen Text über denselben Schlüssel", "From the find to the citation in four steps: import the paper via its DOI, entry in Zotero with citation key and tags, note with a parameter table, citation in your own text using the same key")
def literatur_ablauf(f):
    f.h = 236
    w, h = 154, 102
    pos = [(6, 8), (180, 8), (180, 126), (6, 126)]
    names = [L("1  Importieren", "1  Import"), L("2  Ablegen", "2  File"), L("3  Notieren", "3  Take notes"), L("4  Zitieren", "4  Cite")]
    key = L("autor2024kurz", "author2024short")
    for (x, y), n in zip(pos, names):
        f.rect(x, y, w, h, "card", r=10)
        f.text(x + 12, y + 19, n, "t", b=True)
    # 1: the paper
    x, y = pos[0]
    f.rect(x + 14, y + 30, 40, 54, "hole line thin", r=3)
    for i, l in enumerate((24, 28, 28, 18, 28, 22)):
        f.line(x + 20, y + 40 + 7 * i, x + 20 + l, y + 40 + 7 * i, "soft")
    f.text(x + 64, y + 46, "DOI", "s", b=True)
    f.text(x + 64, y + 61, L("oder Browser-", "or browser"), "x")
    f.text(x + 64, y + 74, L("Connector", "connector"), "x")
    # 2: the entry
    x, y = pos[1]
    f.pill(x + 12, y + 42, key, "laser")
    f.text(x + 12, y + 62, L("Tags:", "Tags:"), "x")
    f.pill(x + 42, y + 62, L("Quarzglas", "silica"), "accent")
    f.pill(x + 42, y + 83, "515 nm", "accent")
    # 3: the note
    x, y = pos[2]
    for i, (a, b) in enumerate((("λ, τ, w_0", L("Laser, Strahl", "laser, beam")), ("F_{th}", L("Mittel, Spitze?", "mean, peak?")))):
        yy = y + 30 + 20 * i
        f.rect(x + 12, yy, 130, 18, "hole", r=3)
        f.text(x + 19, yy + 13, a, "x", b=True)
        f.text(x + 72, yy + 13, b, "x")
    f.text(x + 12, y + 84, L("+ Fazit in zwei Sätzen", "+ verdict in two sentences"), "x")
    # 4: the thesis
    x, y = pos[3]
    for i, l in enumerate((128, 112)):
        f.line(x + 13, y + 34 + 9 * i, x + 13 + l, y + 34 + 9 * i, "soft")
    f.text(x + 12, y + 62, "\\parencite{", "x")
    f.pill(x + 30, y + 80, key, "laser")
    f.text(x + 30 + width(key, 11, True) + 17, y + 80, "}", "x")
    f.arrow(162, 58, 178, 58, "line", 5)
    f.arrow(257, 112, 257, 124, "line", 5)
    f.arrow(178, 178, 162, 178, "line", 5)


@figure("formel-lesen", "Formel, Einheit und Zehnerpotenz Teil für Teil auf Englisch gelesen: In der Formel heißt der Schrägstrich over, in der Einheit per", "Formula, unit and power of ten read aloud part by part: the slash is over in the formula and per in the unit")
def formel_lesen(f):
    rows = [(L("Formel", "Formula"), [("F", "F", 28), ("=", "equals", 46), ("E_p", "E p", 40), ("/", "over", 40), ("π", "pi", 34), ("w_0^2", "w zero squared", 102)]),
            (L("Einheit", "Unit"), [("2.5", "two point five", 96), ("J", "joules", 48), ("/", "per", 40), ("cm^2", "square centimetre", 122)]),
            (L("Zehnerpotenz", "Power of ten"), [("3", "three", 48), ("·", "times", 48), ("10^8", "ten to the eight", 108)])]
    y = 6
    for name, cells in rows:
        f.text(8, y + 11, name, "x", b=True)
        x = 8
        for sym, say, w in cells:
            slash = sym == "/"
            f.rect(x, y + 18, w, 30, "area-laser" if slash else "area-accent", r=7)
            f.text(x + w / 2, y + 39, sym, "l", "middle", b=True, c="laser" if slash else None)
            f.text(x + w / 2, y + 63, say, "s", "middle", b=slash, c="laser" if slash else None)
            x += w + 6
        y += 76
    f.h = y - 4


@figure("gespraech", "Beispielgespräch auf Englisch als Sprechblasen: sich vorstellen, ehrlich antworten, nachfragen", "Example conversation in speech bubbles: introduce yourself, answer honestly, ask back")
def gespraech(f):
    talk = [("What do you work on?", L("vorstellen", "introduce yourself"), ("I work on laser ablation of hard", "materials such as fused silica.")),
            ("Did you observe heat accumulation?", L("ehrlich antworten", "answer honestly"), ("I would expect it at higher rates,", "but we have not tested that yet.")),
            ("The pulse energy was fif… microjoules.", L("nachfragen", "ask back"), ("Sorry, do you mean", "fifteen or fifty?"))]
    y = 6
    for ask, tag, say in talk:
        w = width(ask, 12) + 24
        f.path(f"M14 {y}h{w - 12:.0f}a8 8 0 0 1 8 8v10a8 8 0 0 1 -8 8h-{w - 12:.0f}l-7 6 1 -8a8 8 0 0 1 -2 -6v-10a8 8 0 0 1 8 -8z", "card")
        f.text(18, y + 17, ask, "s")
        y += 36
        w = max(width(s, 12, True) for s in say) + 24
        x = 332 - w
        f.path(f"M{x + 8:.0f} {y}h{w - 16:.0f}a8 8 0 0 1 8 8v22a8 8 0 0 1 -2 6l1 8 -7 -6h-{w - 16:.0f}a8 8 0 0 1 -8 -8v-22a8 8 0 0 1 8 -8z", "area-accent")
        f.text(x + 12, y + 16, say[0], "s", b=True)
        f.text(x + 12, y + 31, say[1], "s", b=True)
        f.text(x - 8, y + 23, tag, "x", "end", b=True, c="accent")
        y += 54
    f.h = y - 4
