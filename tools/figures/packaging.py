"""K15 to K21: chip, package, substrate, singulation, reliability, learning path."""
import math

from .kit import L, W, dec, figure, gauss, noise


def _balls(f, xs, y, r, cls="solder edge"):
    for x in xs:
        f.circle(x, y, r, cls)


@figure("package-aufgaben", "Ein Package im Schnitt mit seinen fünf Aufgaben: elektrisch verbinden, Raster aufweiten, Wärme abführen, schützen, handhabbar machen", "A package in cross-section with its five tasks: connect electrically, widen the pitch, remove heat, protect, make it easy to handle")
def package_aufgaben(f):
    f.h = 206
    f.rect(20, 186, 300, 12, "core edge", r=2)
    with f.part("raster"):
        f.rect(60, 142, 220, 26, "poly edge", r=2)
        for k in range(9):
            xa, xb = 122 + 12 * k, 76 + 23.5 * k
            f.path(f"M{xa} 142V148L{xb} 160V168", "heat thin")
    with f.part("verbinden"):
        _balls(f, [76 + 23.5 * k for k in range(9)], 177, 8)
        _balls(f, [122 + 12 * k for k in range(9)], 137, 4.6)
    with f.part("schuetzen"):
        f.path("M64 142V78Q64 70 72 70H268Q276 70 276 78V142H262V88H78V142Z", "mold edge")
    f.rect(112, 104, 116, 28, "si edge", r=2)
    f.text(170, 122, L("Chip", "chip"), "s", "middle", b=True)
    with f.part("waerme"):
        f.rect(112, 88, 116, 16, "cu edge", r=2)
        for k in range(4):
            with f.anim("move", t=2.4, y=-14, d=0.3 * k):
                x = 128 + 28 * k
                f.path(f"M{x} 62q-5 -7 0 -13t0 -13", "heat")
        f.path("M128 62q-5 -7 0 -13t0 -13M156 62q-5 -7 0 -13t0 -13M184 62q-5 -7 0 -13t0 -13M212 62q-5 -7 0 -13t0 -13", "heat thin", o=0.35)
    with f.part("handhabung"):
        f.path("M40 128V96Q40 86 50 86M300 128V96Q300 86 290 86", "violet")
        f.path("M40 128l-5 -8m5 8l5 -8M300 128l-5 -8m5 8l5 -8", "violet")


@figure("chip-schnitt", "Schnitt durch zwei Chips und den Ritzgraben dazwischen: Silizium mit Transistoren, darüber Metallebenen, Pads und Passivierung, am Rand der Sealring, im Graben Teststrukturen", "Cross-section of two dies and the street between them: silicon with transistors, metal layers above, pads and passivation, the seal ring at the edge, test structures in the street")
def chip_schnitt(f):
    f.h = 212
    si, be = 128, 52  # tops of silicon and of the metal stack
    with f.part("silizium"):
        f.rect(8, si, 324, 66, "si edge")
        f.text(60, si + 46, L("Silizium", "silicon"), "s", "middle", b=True)
    f.rect(8, be, 324, si - be, "lowk edge")
    with f.part("transistoren"):
        for x0 in (22, 232):
            for k in range(7):
                x = x0 + 13 * k
                f.rect(x, si - 1, 8, 5, "f-accent", r=1)
    with f.part("beol"):
        for x0 in (20, 230):
            for r, (y, n, w, h) in enumerate(((si - 12, 9, 5, 4), (si - 23, 9, 5, 4), (si - 36, 5, 11, 6), (si - 52, 3, 22, 9))):
                for k in range(n):
                    f.rect(x0 + 90 * k / n, y, w, h, "cu", r=1)
    with f.part("sealring"):
        for x in (122, 212):
            f.rect(x, be + 8, 7, si - be - 8, "cu edge")
    with f.part("pads"):
        for x in (44, 262):
            f.rect(x, be - 8, 40, 9, "cu edge", r=1)
    with f.part("passivierung"):
        for a, b, p in ((8, 129, 44), (212, 332, 262)):
            f.rect(a, be - 7, p - a + 4, 7, "poly edge")
            f.rect(p + 36, be - 7, b - p - 36, 7, "poly edge")
    with f.part("teg"):
        for y in (si - 14, si - 30, si - 48):
            f.rect(150, y, 40, 7, "cu edge", r=1)
    with f.part("graben"):
        f.dim(131, 210, 26, L("Ritzgraben", "street"), tcls="s", b=True)
        f.line(131, 30, 131, si + 60, "crack dash")
        f.line(210, 30, 210, si + 60, "crack dash")
    f.text(66, 20, L("Chip A", "die A"), "s", "middle", b=True)
    f.text(272, 20, L("Chip B", "die B"), "s", "middle", b=True)
    f.note(207, L("schematisch, nicht maßstäblich", "schematic, not to scale"))


@figure("backend-kette", "Prozesskette im Back-End in acht Schritten: testen, dünnen, auf Folie kleben, vereinzeln, aufsetzen, verbinden, vergießen, Kugeln setzen", "Back-end process chain in eight steps: test, thin, mount on tape, singulate, place, connect, mold, attach balls")
def backend_kette(f):
    f.h = 148
    wx, wy, ww = 60, 60, 220

    def wafer(h, cuts=False, spread=0, bad=False, y=wy):
        n = 6
        w = ww / n
        for k in range(n):
            x = wx + k * w + spread * (k - 2.5)
            gap = 3 if cuts else 0
            f.rect(x + gap / 2, y + 26 - h, w - gap, h, "si edge")
            f.rect(x + gap / 2, y + 22 - h, w - gap, 4, "lowk edge")
            if bad and k == 3:
                f.path(f"M{x + w / 2 - 5} {y + 32 - h}l10 10m0 -10l-10 10", "crack")
        return w

    with f.step(1, 1):
        w = wafer(26, bad=True)
        for k in range(6):
            x = wx + (k + 0.5) * w
            f.path(f"M{x - 5} 44L{x - 2} 58M{x + 5} 44L{x + 2} 58", "accent thin")
        f.text(W / 2, 120, L("Nadeln prüfen jeden Chip, defekte werden markiert", "needles test every die, bad ones are marked"), "x", "middle")
    with f.step(2, 2):
        wafer(12)
        f.rect(wx + 30, wy + 28, 160, 12, "card edge", r=3)
        f.path(f"M{wx + 52} {wy + 48}h40l-6 -4m6 4l-6 4M{wx + 168} {wy + 48}h-40l6 -4m-6 4l6 4", "line thin")
        f.text(W / 2, 124, L("Schleifscheibe trägt die Rückseite ab", "grinding wheel removes the back side"), "x", "middle")
    with f.step(3, 3):
        wafer(12)
        f.rect(26, wy + 26, 288, 5, "tape edge")
        for x in (20, 306):
            f.rect(x, wy + 16, 14, 15, "si edge", r=2)
        f.text(W / 2, 120, L("Dehnbare Folie im Rahmen hält alle Chips fest", "stretchable tape in a frame holds all dies"), "x", "middle")
    with f.step(4, 4):
        wafer(12, cuts=True)
        f.rect(26, wy + 26, 288, 5, "tape edge")
        for x in (20, 306):
            f.rect(x, wy + 16, 14, 15, "si edge", r=2)
        cx = wx + ww / 6 * 4
        with f.anim("sweep", t=2.4, x=0):
            f.focus(cx, 14, wy + 25, 12)
        f.text(W / 2, 120, L("Säge, Laser oder Plasma trennt die Straßen", "saw, laser or plasma cuts the streets"), "x", "middle")

    def sub(y=wy + 34):
        f.rect(70, y, 200, 13, "core edge", r=2)

    def die(y):
        f.rect(120, y, 100, 14, "si edge", r=1)
        f.rect(120, y, 100, 3.5, "lowk edge")

    with f.step(5, 5):
        sub()
        die(wy + 12)
        f.rect(156, 24, 28, 30, "card edge", r=4)
        f.path(f"M170 {wy - 4}v12l-4 -5m4 5l4 -5", "line thin")
        f.text(W / 2, 124, L("Sauggreifer setzt gute Chips auf das Substrat", "vacuum tool places good dies on the substrate"), "x", "middle")
    with f.step(6):
        sub()
        die(wy + 20)
        for s in (-1, 1):
            for k in range(3):
                xa, xb = 170 + s * (44 - 8 * k), 170 + s * (66 + 11 * k)
                f.path(f"M{xa} {wy + 20}C{xa} {wy - 6 - 5 * k} {xb} {wy - 4 - 5 * k} {xb} {wy + 34}", "heat thin")
    with f.step(6, 6):
        f.text(W / 2, 124, L("Drähte oder Lothöcker stellen den Kontakt her", "wires or bumps make the contact"), "x", "middle")
    with f.step(7):
        f.rect(74, wy - 12, 192, 46, "mold edge", r=5, fill_opacity=0.72)
    with f.step(7, 7):
        f.text(W / 2, 124, L("Moldmasse schützt Chip und Drähte", "mould compound protects die and wires"), "x", "middle")
    with f.step(8, 8):
        _balls(f, [86 + 24 * k for k in range(8)], wy + 54, 6.5)
        f.text(W / 2, 140, L("Kugeln setzen, trennen, Endtest", "attach balls, separate, final test"), "x", "middle")


@figure("drahtbond-flipchip", "Links Drahtbond: Chip mit der aktiven Seite nach oben, Drähte vom Rand; rechts Flip-Chip: Chip umgedreht, Lothöcker auf der ganzen Fläche", "Left wire bonding: die with the active side up, wires from the edge; right flip chip: die turned over, bumps across the whole area")
def drahtbond_flipchip(f):
    f.h = 178
    w = 154
    for x, name in ((8, L("Drahtbond", "wire bond")), (178, L("Flip-Chip", "flip chip"))):
        f.text(x + w / 2, 18, name, "t", "middle", b=True)
        f.rect(x, 112, w, 18, "core edge", r=2)
    cx = 85
    f.rect(cx - 38, 92, 76, 20, "si edge", r=1)
    f.rect(cx - 38, 92, 76, 5, "lowk edge")
    for s in (-1, 1):
        f.path(f"M{cx + s * 32} 92C{cx + s * 32} 60 {cx + s * 58} 62 {cx + s * 60} 112", "heat")
        f.rect(cx + s * 60 - 6, 109, 12, 4, "cu edge")
    f.leader(cx - 47, 68, cx - 24, 44, L("Draht nur am Rand", "wire only at the edge"), "x", dot=False)
    cx = 255
    _balls(f, [cx - 35 + 10 * k for k in range(8)], 107, 4.6)
    f.rect(cx - 40, 102, 80, 11, "poly", o=0.55)
    f.rect(cx - 40, 82, 80, 20, "si edge", r=1)
    f.rect(cx - 40, 97, 80, 5, "lowk edge")
    f.text(cx, 44, L("Kontakte auf der ganzen Fläche", "contacts across the full area"), "x", "middle")
    f.arrow(cx, 74, cx, 54, "heat", 5)
    f.text(cx + 8, 68, L("Wärme", "heat"), "x")
    f.text(85, 150, L("günstig, robust", "cheap, robust"), "x", "middle", b=True)
    f.text(85, 165, L("Anschlüsse ~ Umfang", "contacts ~ perimeter"), "x", "middle")
    f.text(255, 150, L("kurze Wege, viele Anschlüsse", "short paths, many contacts"), "x", "middle", b=True)
    f.text(255, 165, L("Anschlüsse ~ Fläche", "contacts ~ area"), "x", "middle")


@figure("package-querschnitt", "Schnitt durch ein Flip-Chip-BGA: Chip mit Bumps und Underfill auf einem Substrat aus Kern und Aufbaulagen mit Microvias, darunter Lotkugeln auf der Leiterplatte", "Cross-section of a flip-chip BGA: chip with bumps and underfill on a substrate of core and build-up layers with microvias, below it solder balls on the circuit board")
def package_querschnitt(f):
    f.h = 232
    xl, xr = 14, 226
    with f.part("chip"):
        f.rect(56, 14, 128, 34, "si edge", r=2)
        f.rect(56, 43, 128, 5, "lowk edge")
    with f.part("bumps"):
        f.poly([(46, 62), (56, 48), (184, 48), (194, 62)], "poly edge", close=True)
        _balls(f, [64 + 14 * k for k in range(9)], 55, 5)
    cols = [40, 88, 136, 184]
    for y0, down in ((62, True), (134, False)):
        with f.part("aufbau"):
            f.rect(xl, y0, xr - xl, 34, "poly edge")
            f.line(xl, y0 + 17, xr, y0 + 17, "soft thin")
            for x in cols:
                xa, xb = (x, x + 15) if down else (x + 15, x)
                for xx, ya in ((xa, y0), (xb, y0 + 17)):
                    wa, wb = (5, 3) if down else (3, 5)
                    f.poly([(xx - wa, ya + 1.5), (xx + wa, ya + 1.5), (xx + wb, ya + 16), (xx - wb, ya + 16)], "cu", close=True)
                for xa_, xb_, y in ((xa - 8, xa + 8, y0), (min(xa, xb) - 7, max(xa, xb) + 7, y0 + 17), (xb - 8, xb + 8, y0 + 34)):
                    f.line(xa_, y, xb_, y, "cu-l")
    with f.part("kern"):
        f.rect(xl, 96, xr - xl, 38, "core edge")
        for x in cols:
            f.rect(x + 11, 96, 8, 38, "cu")
    with f.part("kugeln"):
        _balls(f, [36 + 34 * k for k in range(6)], 180, 11)
    with f.part("board"):
        f.rect(6, 191, 228, 18, "core edge", r=2)
    for x, y, ty, s in ((184, 30, 34, L("Chip (Silizium)", "chip (silicon)")), (188, 56, 58, L("Bumps, Underfill", "bumps, underfill")), (226, 76, 82, L("Aufbaulagen", "build-up layers")), (226, 115, 119, L("Kern", "core")), (226, 150, 154, L("Aufbaulagen", "build-up layers")), (217, 180, 184, L("Lotkugeln", "solder balls")), (234, 200, 205, L("Leiterplatte", "circuit board"))):
        f.leader(x, y, 244, ty, s, "s", dot=False)
    f.text(244, 97, L("mit Microvias", "with microvias"), "x")
    f.note(227, L("Raster wird nach unten gröber: Bumps, Microvias, Kugeln", "the pitch gets coarser downwards: bumps, microvias, balls"))


@figure("fan-in-out", "Links Fan-in: alle Kugeln unter der Chipfläche; rechts Fan-out: Moldmasse vergrößert die Fläche, die Umverdrahtung reicht über den Chiprand hinaus", "Left fan-in: all balls below the die area; right fan-out: mold compound enlarges the area, the redistribution layer extends beyond the die edge")
def fan_in_out(f):
    f.h = 172
    for cx, half, name, fan in ((76, 34, L("Fan-in", "fan-in"), False), (240, 76, L("Fan-out", "fan-out"), True)):
        f.text(cx, 18, name, "t", "middle", b=True)
        if fan:
            f.rect(cx - half, 44, 2 * half, 48, "mold edge", r=3)
        f.rect(cx - 34, 58 if fan else 50, 68, 34 if fan else 42, "si edge", r=1)
        f.rect(cx - half, 92, 2 * half, 13, "poly edge")
        n = 3 if not fan else 7
        for k in range(n):
            xb = cx + (k - (n - 1) / 2) * 22
            xa = cx + (k - (n - 1) / 2) * (22 if not fan else 9)
            f.path(f"M{xa} 92V96L{xb} 101V105", "heat thin")
            f.circle(xb, 113, 8, "solder edge")
        f.text(cx, 80, L("Chip", "die"), "s", "middle", b=True)
    f.line(cx + 60, 60, cx + 52, 41, "leader")
    f.text(cx + 88, 37, L("Moldmasse", "mould"), "x", "end")
    f.leader(110, 98, 128, 78, "RDL", "x", dot=False)
    f.text(76, 144, L("so klein wie der Chip,", "as small as the die,"), "x", "middle")
    f.text(76, 158, L("wenige Kugeln", "few balls"), "x", "middle", b=True)
    f.text(240, 144, L("Fläche größer als der Chip,", "area larger than the die,"), "x", "middle")
    f.text(240, 158, L("mehr Kugeln", "more balls"), "x", "middle", b=True)


@figure("integration-25d-3d", "Drei Arten der Integration: ein großer Chip, mehrere Chiplets nebeneinander auf einem Interposer (2.5D), Chips übereinander gestapelt (3D)", "Three kinds of integration: one large die, several chiplets side by side on an interposer (2.5D), dies stacked on top of each other (3D)")
def integration(f):
    f.h = 188
    w = 100
    names = [(L("ein Chip", "one die"), L("ein Fehler: alles", "one defect: all"), L("ist Ausschuss", "is scrap")), ("2.5D", L("Chiplets auf einem", "chiplets on an"), L("Interposer", "interposer")), ("3D", L("gestapelt, TSV führt", "stacked, TSVs run"), L("durch das Silizium", "through the silicon"))]
    for i, (t, a, b) in enumerate(names):
        x = 9 + i * (w + 11)
        cx = x + w / 2
        f.text(cx, 18, t, "t", "middle", b=True)
        f.rect(x, 120, w, 14, "core edge", r=2)
        _balls(f, [x + 14 + 18 * k for k in range(5)], 140, 5.5)
        if i == 0:
            _balls(f, [x + 14 + 9 * k for k in range(9)], 116, 3.6)
            f.rect(x + 8, 88, 84, 24, "si edge", r=1)
            f.path(f"M{x + 60} 96l8 8m0 -8l-8 8", "crack")
        elif i == 1:
            _balls(f, [x + 12 + 11 * k for k in range(8)], 116, 3.6)
            f.rect(x + 4, 98, 92, 14, "glass edge", r=1)
            for k in range(9):
                f.line(x + 12 + 9.5 * k, 98, x + 12 + 9.5 * k, 112, "heat thin")
            for k, (dx, ww, c) in enumerate(((8, 38, "si"), (50, 20, "si"), (73, 20, "si"))):
                f.rect(x + dx, 74, ww, 20, f"{c} edge", r=1)
                _balls(f, [x + dx + 4 + 6 * j for j in range(int(ww / 6))], 96, 2)
        else:
            _balls(f, [x + 14 + 9 * k for k in range(9)], 116, 3.6)
            for k in range(4):
                y = 97 - 18 * k
                f.rect(x + 18, y, 64, 14, "si edge", r=1)
                if k < 3:
                    for j in range(5):
                        f.line(x + 28 + 11 * j, y, x + 28 + 11 * j, y + 14, "heat")
                if k:
                    _balls(f, [x + 28 + 11 * j for j in range(5)], y + 16, 2)
        f.text(cx, 166, a, "x", "middle")
        f.text(cx, 180, b, "x", "middle")


@figure("verzug", "Verzug in drei Schritten: bei Löttemperatur ist alles eben, beim Abkühlen schrumpft das Substrat stärker als der Chip und das Paket wölbt sich, Temperaturwechsel ermüden die äußeren Lötstellen", "Warpage in three steps: at soldering temperature everything is flat, on cooling the substrate shrinks more than the die and the package bows, temperature cycles fatigue the outer joints")
def verzug(f):
    f.h = 180
    cx = 170

    def plate(y0, half, t, sag, cls):
        n = 30
        up = [(cx - half + 2 * half * k / n, y0 + sag * ((k / n * 2 - 1) ** 2)) for k in range(n + 1)]
        f.poly(up + [(x, y + t) for x, y in reversed(up)], cls, close=True)

    def joints(half, sag, ytop, r=6.5, n=7, shear=0.0):
        for k in range(n):
            u = -1 + 2 * k / (n - 1)
            x = cx + u * half
            y = ytop + sag * (x - cx) ** 2 / 130 ** 2
            f.poly([(x - 6, y), (x + 6, y), (x + 6 - shear * u, y + 13), (x - 6 - shear * u, y + 13)], "solder edge", close=True)

    with f.step(1, 1):
        plate(60, 84, 24, 0, "si edge")
        joints(72, 0, 84)
        plate(97, 132, 20, 0, "core edge")
        f.text(cx, 34, L("Löten bei hoher Temperatur: alles eben", "soldering at high temperature: all flat"), "s", "middle", b=True, c="heat")
        f.text(cx, 77, L("Chip: dehnt sich wenig", "die: expands little"), "x", "middle")
        f.text(cx, 111, L("Substrat: dehnt sich viel", "substrate: expands a lot"), "x", "middle")
        f.text(cx, 160, L("Hier gibt es noch keine Spannung.", "No stress yet at this point."), "x", "middle")
    with f.step(2, 2):
        plate(50, 84, 24, 10, "si edge")
        joints(72, 24, 74)
        plate(87, 128, 20, 24, "core edge")
        for s in (-1, 1):
            f.arrow(cx + s * 126, 140, cx + s * 84, 140, "accent", 6)
        f.text(cx, 26, L("Abkühlen: Substrat schrumpft stärker", "cooling: the substrate shrinks more"), "s", "middle", b=True, c="accent")
        f.text(cx, 144, L("schrumpft", "shrinks"), "s", "middle", b=True, c="accent")
        f.text(cx, 166, L("Das Paket wölbt sich: Verzug (warpage)", "The package bows: warpage"), "x", "middle")
    with f.step(3, 3):
        plate(60, 84, 24, 0, "si edge")
        joints(72, 0, 84, shear=9)
        plate(97, 132, 20, 0, "core edge")
        for s in (-1, 1):
            f.crack(cx + s * 72 - 7, 86, 14, 10, 1)
            f.arrow(cx + s * 96, 52, cx + s * 122, 52, "heat", 5, both=True)
            f.circle(cx + s * 72, 90, 15, "crack dash thin")
        f.text(cx, 26, L("Heiß, kalt, heiß, kalt …", "hot, cold, hot, cold …"), "s", "middle", b=True, c="heat")
        f.text(cx, 140, L("Außen ist der Versatz am größten:", "The offset is largest at the edge:"), "s", "middle")
        f.text(cx, 156, L("Diese Lötstellen reißen zuerst.", "these joints crack first."), "s", "middle", b=True, c="crack")


@figure("biegeversuch", "Dreipunkt-Biegeversuch: Die Unterseite steht unter Zug, der Bruch startet am größten Kantenfehler", "Three-point bending test: the lower side is in tension, fracture starts at the largest edge flaw")
def biegeversuch(f):
    f.h = 178
    cx, y0 = 170, 72

    def yy(x):
        return y0 + 15 * (1 - ((x - cx) / 140) ** 2)

    xs = [30 + 280 * k / 50 for k in range(51)]
    f.poly([(x, yy(x)) for x in xs] + [(x, yy(x) + 20) for x in reversed(xs)], "si edge", close=True)
    f.arrow(cx, 16, cx, y0 + 4, "line", 8)
    f.circle(cx, y0 + 8, 7, "card edge")
    f.text(cx + 12, 30, L("Kraft F", "force F"), "s", b=True)
    for x in (62, 278):
        f.poly([(x, yy(x) + 21), (x + 11, yy(x) + 40), (x - 11, yy(x) + 40)], "card edge", close=True)
    for s in (-1, 1):
        f.arrow(cx + s * 20, y0 + 44, cx + s * 74, y0 + 40, "crack", 7)
    f.text(cx, y0 + 62, L("Zug an der Unterseite", "tension at the lower side"), "s", "middle", b=True, c="crack")
    for x, l in ((128, 4), (151, 6), (188, 11), (214, 5)):
        f.crack(x, yy(x) + 20, l, 270, 1)
    f.leader(188, yy(188) + 12, 226, 48, L("größter Fehler:", "largest flaw:"), "x", dot=False)
    f.text(226, 61, L("hier bricht es", "fracture starts here"), "x", b=True)
    f.note(170, L("Kantenfehler vom Trennen bestimmen die Festigkeit.", "Edge flaws from singulation set the strength."))


@figure("schichtverbund", "Vier Grundmuster, wenn der Laser einen Schichtverbund trifft: Stopp am Kupfer, stehende Fasern, Wärme im Polymer, Ablösung an der Grenzfläche", "Four basic patterns when the laser hits a layer stack: stop at the copper, protruding fibres, heat in the polymer, delamination at the interface")
def schichtverbund(f):
    f.h = 218
    w, h = 156, 72
    items = [("stopp", L("Stopp am Kupfer", "stop at the copper")), ("fasern", L("Fasern bleiben stehen", "fibres remain")), ("waerme", L("Wärme im Polymer", "heat in the polymer")), ("grenze", L("Grenzfläche löst sich", "interface delaminates"))]
    for i, (pid, name) in enumerate(items):
        x, y = 9 + (i % 2) * (w + 10), 10 + (i // 2) * (h + 38)
        cx = x + w / 2
        with f.part(pid):
            f.rect(x, y, w, h - 12, "poly edge")
            f.rect(x, y + h - 12, w, 12, "cu edge")
            if pid == "stopp":
                f.poly([(cx - 26, y - 1), (cx + 26, y - 1), (cx + 19, y + h - 12), (cx - 19, y + h - 12)], "hole edge", close=True)
            if pid == "fasern":
                for r in (18, 36):
                    for k in range(13):
                        f.circle(x + 7 + 12 * k, y + r, 3.4, "glass edge")
                f.poly([(cx - 26, y - 1), (cx + 26, y - 1), (cx + 19, y + h - 12), (cx - 19, y + h - 12)], "hole edge", close=True)
                for r in (18, 36):
                    for s in (-1, 1):
                        f.rect(cx + s * 18 - 9, y + r - 3, 18, 6, "glass edge", r=2)
            if pid == "waerme":
                f.poly([(cx - 46, y), (cx + 46, y), (cx + 36, y + h - 12), (cx - 36, y + h - 12)], "area-heat", close=True)
                f.poly([(cx - 24, y - 1), (cx + 24, y - 1), (cx + 17, y + h - 12), (cx - 17, y + h - 12)], "hole edge", close=True)
                for dx, dy, r in ((-32, 18, 4), (31, 14, 3), (-27, 40, 3), (28, 38, 4.5), (36, 26, 2.5)):
                    f.circle(cx + dx, y + dy, r, "hole edge")
                f.path(f"M{cx - 24} {y}L{cx - 17} {y + h - 12}M{cx + 24} {y}L{cx + 17} {y + h - 12}", "line thick")
            if pid == "grenze":
                f.poly([(cx - 26, y - 1), (cx + 26, y - 1), (cx + 19, y + h - 12), (cx - 19, y + h - 12)], "hole edge", close=True)
                for s in (-1, 1):
                    f.path(f"M{cx + s * 19} {y + h - 12}Q{cx + s * 40} {y + h - 22} {cx + s * 62} {y + h - 12}Z", "hole edge")
            f.text(cx, y + h + 17, name, "s", "middle", b=True)


@figure("sap-ablauf", "Eine Aufbaulage in sechs Schritten: Folie auflaminieren, Microvias bohren, reinigen, Keimschicht, Kupfer galvanisch aufbauen, Lack und Keimschicht entfernen", "One build-up layer in six steps: laminate the film, drill microvias, clean, seed layer, electroplate copper, remove resist and seed layer")
def sap_ablauf(f):
    f.h = 156
    x0, w, top, bot = 24, 292, 64, 112
    pads = (92, 228)
    f.rect(x0, bot + 8, w, 22, "core edge")
    for p in pads:
        f.rect(p - 34, bot, 68, 9, "cu edge", r=1)

    def film(holes, dirty=False):
        if not holes:
            f.rect(x0, top, w, bot - top, "poly edge")
            return
        xs = [x0]
        for p in pads:
            xs += [p - 17, p - 11, p + 11, p + 17]
        f.poly([(x0, top), (pads[0] - 17, top), (pads[0] - 11, bot), (x0, bot)], "poly edge", close=True)
        f.poly([(pads[0] + 17, top), (pads[1] - 17, top), (pads[1] - 11, bot), (pads[0] + 11, bot)], "poly edge", close=True)
        f.poly([(pads[1] + 17, top), (x0 + w, top), (x0 + w, bot), (pads[1] + 11, bot)], "poly edge", close=True)
        if dirty:
            for p in pads:
                f.path(f"M{p - 10} {bot - 1}q5 -5 10 0t10 0", "crack")

    def seed():
        d = f"M{x0} {top}H{pads[0] - 17}L{pads[0] - 11} {bot}H{pads[0] + 11}L{pads[0] + 17} {top}H{pads[1] - 17}L{pads[1] - 11} {bot}H{pads[1] + 11}L{pads[1] + 17} {top}H{x0 + w}"
        f.path(d, "cu-l")

    def copper():
        for p in pads:
            f.poly([(p - 32, top - 12), (p + 32, top - 12), (p + 32, top), (p + 17, top), (p + 11, bot), (p - 11, bot), (p - 17, top), (p - 32, top)], "cu edge", close=True)

    with f.step(1, 1):
        with f.anim("shuttle", t=1.8, y=-5):
            film(False)
    with f.step(2, 2):
        film(True, True)
        for p in pads:
            f.focus(p, 14, bot, 30, waist=9)
    with f.step(3, 3):
        film(True)
        for p in pads:
            f.path(f"M{p - 6} {top - 26}v14l-3 -4m3 4l3 -4M{p + 6} {top - 26}v14l-3 -4m3 4l3 -4", "ok thin")
    with f.step(4, 4):
        film(True)
        seed()
    with f.step(5, 5):
        film(True)
        seed()
        copper()
        for a, b in ((x0, pads[0] - 32), (pads[0] + 32, pads[1] - 32), (pads[1] + 32, x0 + w)):
            f.rect(a, top - 18, b - a, 18, "lowk edge")
        f.text(W / 2 - 10, top - 26, L("Fotolack gibt die Form vor", "photoresist defines the shape"), "x", "middle")
    with f.step(6, 6):
        film(True)
        copper()
        f.text(W / 2 - 10, top - 26, L("Leiterbahn und Via aus einem Guss", "trace and via in one piece"), "x", "middle", b=True)
    f.text(W / 2, bot + 24, L("Lage darunter", "layer below"), "x", "middle")


@figure("microvia", "Schnitt durch eine Microvia: konische Bohrung durch das gefüllte Dielektrikum bis zum Kupferpad, mit oberem und unterem Durchmesser und Tiefe", "Cross-section of a microvia: tapered hole through the filled dielectric down to the copper pad, with top and bottom diameter and depth")
def microvia(f):
    f.h = 208
    xl, xr, top, bot, cx = 10, 226, 70, 138, 118
    a, b = 27, 17
    f.focus(cx, 6, bot, 46, waist=b - 2)
    f.poly([(xl, top), (cx - a, top), (cx - b, bot), (xl, bot)], "poly edge", close=True)
    f.poly([(cx + a, top), (xr, top), (xr, bot), (cx + b, bot)], "poly edge", close=True)
    rnd = noise(7)
    for _ in range(95):
        x, y, r = xl + 5 + next(rnd) * (xr - xl - 10), top + 5 + next(rnd) * (bot - top - 10), 1.3 + next(rnd) * 2
        half = a + (b - a) * (y - top) / (bot - top)
        if abs(x - cx) > half + r + 1.5:
            f.circle(x, y, r, "glass edge")
    f.rect(cx - 52, bot, 104, 11, "cu edge", r=1)
    f.rect(xl, bot + 11, xr - xl, 20, "core edge")
    f.dim(cx - a, cx + a, top - 9, "d_{top}", ticks=4, b=True, halo=True)
    f.dim(cx - b, cx + b, bot - 9, "d_{bot}", tcls="s", b=True)
    f.dimv(xl + 14, top, bot, "h", b=True, halo=True)
    f.text(238, 32, L("UKP-Pulse", "USP pulses"), "s", b=True, c="laser")
    f.leader(xr - 8, top + 16, 238, top + 14, L("Harz mit", "resin with"), "s", dot=False)
    f.text(238, top + 29, L("Füllstoff", "filler"), "s")
    f.leader(cx + 48, bot + 6, 238, bot + 4, L("Kupferpad", "copper pad"), "s", b=True, dot=False)
    f.text(238, bot + 26, L("Lage darunter", "layer below"), "x")
    f.text(12, 186, L("Taper: d_{bot} / d_{top}, 100 % = senkrechte Wand", "taper: d_{bot} / d_{top}, 100 % = vertical wall"), "s")
    f.text(12, 202, L("manche Paper meinen stattdessen den Wandwinkel", "some papers mean the wall angle instead"), "x")


@figure("drei-laser", "Drei Laser für Microvias: CO2 stoppt am Kupfer, braucht aber große Löcher; UV-Nanosekundenpulse tragen auch Kupfer ab; Ultrakurzpulse erlauben kleine Löcher und stoppen über den Schwellenunterschied", "Three lasers for microvias: CO2 stops at the copper but needs large holes; UV nanosecond pulses also remove copper; ultrashort pulses allow small holes and stop thanks to the threshold difference")
def drei_laser(f):
    f.h = 196
    w, top, bot = 102, 58, 108
    for x, name, a, b, l1, l2, c in ((8, "CO_2", 32, 26, L("groß, Harzreste,", "large, residue,"), L("stoppt am Kupfer", "stops at the copper"), "heat"), (119, "UV-ns", 19, 13, L("kleiner, trägt auch", "smaller, also"), L("das Kupfer ab", "removes copper"), "violet"), (230, L("UKP", "USP"), 14, 11, L("klein, sauber, stoppt", "small, clean, stops"), L("über die Schwelle", "by threshold"), "laser")):
        cx = x + w / 2
        f.text(cx, 18, name, "t", "middle", b=True, c=c)
        f.poly([(cx - a - 5, 26), (cx + a + 5, 26), (cx + b, bot), (cx - b, bot)], f"area-{c}", close=True)
        f.poly([(x, top), (cx - a, top), (cx - b, bot), (x, bot)], "poly edge", close=True)
        f.poly([(cx + a, top), (x + w, top), (x + w, bot), (cx + b, bot)], "poly edge", close=True)
        f.rect(x + 8, bot, w - 16, 12, "cu edge", r=1)
        f.rect(x, bot + 12, w, 16, "core edge")
        if name == "CO_2":
            f.path(f"M{cx - b + 2} {bot - 1}q6 -6 12 0t12 0t12 0t12 0", "crack")
            f.poly([(cx - a - 8, top), (cx - a, top), (cx - b, bot), (cx - b - 7, bot)], "area-heat", close=True)
            f.poly([(cx + a + 8, top), (cx + a, top), (cx + b, bot), (cx + b + 7, bot)], "area-heat", close=True)
        if "UV" in name:
            f.path(f"M{cx - b} {bot}Q{cx} {bot + 15} {cx + b} {bot}Z", "hole edge")
        f.text(cx, 156, l1, "x", "middle")
        f.text(cx, 170, l2, "x", "middle", b=True)
    f.note(190, L("schematisch; das Kupferpad liegt unter dem Harz", "schematic; the copper pad lies below the resin"))


@figure("gauss-tophat", "Gauß-Strahl und Top-Hat im Vergleich: Beim Gauß fällt die Fluenz zum Rand langsam unter die Schwelle, die Lochwand wird schräg; beim Top-Hat bleibt sie bis zum Rand hoch, die Wand wird steil", "Gaussian beam and top-hat compared: with the Gaussian the fluence slowly falls below the threshold towards the edge, the wall is inclined; with the top-hat it stays high up to the edge, the wall is steep")
def gauss_tophat(f):
    f.h = 214
    base, thr = 104, 74
    for cx, name, kind in ((86, L("Gauß-Strahl", "Gaussian beam"), "g"), (254, L("Top-Hat", "top-hat"), "t")):
        f.text(cx, 18, name, "t", "middle", b=True)

        def y(x, cx=cx, kind=kind):
            u = (x - cx) / 34
            return base - (74 * math.exp(-1.35 * u * u) if kind == "g" else 50 / (1 + abs(u) ** 16))

        xs = [cx - 72 + 144 * k / 144 for k in range(145)]
        inside = [x for x in xs if y(x) < thr]
        f.poly([(inside[0], thr)] + [(x, y(x)) for x in inside] + [(inside[-1], thr)], "area-laser", close=True)
        f.line(cx - 74, base, cx + 74, base, "axis")
        f.line(cx - 74, thr, cx + 74, thr, "heat dash")
        f.poly([(x, y(x)) for x in xs], "laser")
        top = 126
        f.rect(cx - 74, top, 148, 46, "poly edge")
        f.rect(cx - 74, top + 46, 148, 9, "cu edge")
        a, b = (inside[-1] - cx, 9) if kind == "g" else (inside[-1] - cx, 29)
        f.poly([(cx - a, top - 1), (cx + a, top - 1), (cx + b, top + 46), (cx - b, top + 46)], "hole edge", close=True)
        for s in (-1, 1):
            f.line(cx + s * a, thr, cx + s * a, top - 2, "soft dots")
    f.text(170, thr - 6, L("Schwelle", "threshold"), "x", "middle", b=True, c="heat", halo=True)
    f.text(86, 198, L("schräge Wand", "inclined wall"), "s", "middle", b=True)
    f.text(254, 198, L("steile Wand", "steep wall"), "s", "middle", b=True, c="ok")
    f.text(86, 211, L("am Rand kaum Abtrag", "little removal at the edge"), "x", "middle")
    f.text(254, 211, L("überall gleich viel Abtrag", "equal removal everywhere"), "x", "middle")


@figure("tgv-wege", "Zwei Laserwege zur Durchkontaktierung in Glas: links modifiziert ein Puls das Glas und das Ätzbad öffnet das Loch, rechts bohren viele Pulse direkt", "Two laser routes to a through-glass via: on the left one pulse modifies the glass and the etchant opens the hole, on the right many pulses drill directly")
def tgv_wege(f):
    f.h = 206
    top, h, w = 58, 90, 154
    xs = (8, 178)
    cl, cr = xs[0] + w / 2, xs[1] + w / 2
    f.text(cl, 18, L("Laser + Ätzen (LIDE)", "laser + etching (LIDE)"), "s", "middle", b=True, c="ok")
    f.text(cr, 18, L("direkt bohren", "direct drilling"), "s", "middle", b=True, c="laser")
    with f.step(2, 2):
        f.rect(xs[0] - 4, top - 14, w + 8, h + 28, "area-ok", r=10)
    for x in xs:
        f.rect(x, top, w, h, "glass edge", r=2)
    with f.step(1, 1):
        for k, cx in enumerate((cl - 44, cl, cl + 44)):
            f.line(cx, top, cx, top + h, "heat" if k < 2 else "heat")
        f.focus(cl + 44, 26, top + h / 2, 8, y1=top + h, waist=2)
        f.text(cl, 172, L("ein Puls je Loch,", "one pulse per hole,"), "x", "middle")
        f.text(cl, 186, L("Glas nur verändert", "glass only modified"), "x", "middle")
        f.crater(cr, top, 40, 26)
        f.focus(cr, 26, top + 24, 18, waist=3)
        f.text(cr, 172, L("viele Pulse tragen", "many pulses remove"), "x", "middle")
        f.text(cr, 186, L("Schicht um Schicht ab", "layer after layer"), "x", "middle")
    with f.step(2, 2):
        for cx in (cl - 44, cl, cl + 44):
            f.poly([(cx - 8, top - 1), (cx + 8, top - 1), (cx + 1.5, top + 34), (cx - 1.5, top + 34)], "hole edge", close=True)
            f.poly([(cx - 8, top + h + 1), (cx + 8, top + h + 1), (cx + 1.5, top + h - 34), (cx - 1.5, top + h - 34)], "hole edge", close=True)
            f.line(cx, top + 34, cx, top + h - 34, "heat")
        f.text(cl, 178, L("Ätzbad frisst sich", "the etchant eats its way"), "x", "middle")
        f.text(cl, 192, L("von beiden Seiten durch", "through from both sides"), "x", "middle")
        f.poly([(cr - 22, top - 1), (cr + 22, top - 1), (cr + 7, top + 66), (cr - 7, top + 66)], "hole edge", close=True)
        f.focus(cr, 26, top + 64, 22, waist=5)
        f.text(cr, 178, L("Loch wird tiefer,", "the hole gets deeper,"), "x", "middle")
        f.text(cr, 192, L("Wand leicht schräg", "wall slightly inclined"), "x", "middle")
    with f.step(3, 3):
        for cx in (cl - 44, cl, cl + 44):
            f.poly([(cx - 10, top - 1), (cx + 10, top - 1), (cx + 6, top + h / 2), (cx + 10, top + h + 1), (cx - 10, top + h + 1), (cx - 6, top + h / 2)], "hole", close=True)
            f.path(f"M{cx - 10} {top}L{cx - 6} {top + h / 2}L{cx - 10} {top + h}M{cx + 10} {top}L{cx + 6} {top + h / 2}L{cx + 10} {top + h}", "line thin")
        f.text(cl, 172, L("glatt, viele Löcher schnell", "smooth, many holes fast"), "x", "middle", b=True, c="ok")
        f.text(cl, 186, L("aber: Ätzbad nötig", "but: needs an etchant"), "x", "middle")
        f.poly([(cr - 24, top - 1), (cr + 24, top - 1), (cr + 14, top + h + 1), (cr - 14, top + h + 1)], "hole", close=True)
        f.path(f"M{cr - 24} {top}L{cr - 14} {top + h}M{cr + 24} {top}L{cr + 14} {top + h}", "line thin")
        f.crack(cr + 15, top + h - 6, 22, 335, 1)
        f.crack(cr - 15, top + h - 8, 20, 205, 2)
        f.text(cr, 172, L("ohne Chemie", "without chemistry"), "x", "middle", b=True, c="ok")
        f.text(cr, 186, L("aber: Risse an der Rückseite", "but: cracks at the back side"), "x", "middle")


@figure("bohren-ghz", "Bohren in Glas mit Einzelpulsen und mit GHz-Bursts: Einzelpulse ergeben ein spitz zulaufendes Loch, im GHz-Burst trägt die heiße Wolke im Loch die Wand mit ab und das Loch wird fast zylindrisch, bis die Wolke unten entweicht", "Drilling glass with single pulses and with GHz bursts: single pulses give a pointed hole; in the GHz burst the hot plume inside the hole also removes the wall and the hole becomes nearly cylindrical until the plume escapes at the bottom")
def bohren_ghz(f):
    f.h = 206
    top, h, w = 62, 92, 154
    xs = (8, 178)
    cl, cr = xs[0] + w / 2, xs[1] + w / 2
    f.text(cl, 18, L("Einzelpulse", "single pulses"), "s", "middle", b=True)
    f.text(cr, 18, L("GHz-Burst", "GHz burst"), "s", "middle", b=True, c="heat")
    for x in xs:
        f.rect(x, top, w, h, "glass edge", r=2)

    def plume(x, y, r):
        """Glowing cloud above (x, y)."""
        for dx, dy, k in ((0, -0.8, 1), (-0.75, -0.35, 0.68), (0.75, -0.35, 0.68)):
            f.circle(x + dx * r, y + dy * r, r * k, "area-heat")

    with f.step(1, 1):
        for x in (cl, cr):
            f.crater(x, top, 34, 20)
            f.focus(x, 26, top + 18, 11)
        with f.anim("pulse", t=1.8):
            plume(cl, top - 4, 10)
            plume(cr, top - 4, 10)
        f.lines(cl, 172, (L("Die Wolke entweicht", "The plume escapes"), L("nach oben.", "upwards.")), "x", "middle", 14)
        f.lines(cr, 172, (L("Die Wolke entweicht", "The plume escapes"), L("nach oben.", "upwards.")), "x", "middle", 14)
    with f.step(2, 2):
        cone = f"{top}L{cl - 2} {top + 66}H{cl + 2}L{cl + 17} {top}"
        tube = f"{top}V{top + 60}Q{cr - 17} {top + 66} {cr - 11} {top + 66}H{cr + 11}Q{cr + 17} {top + 66} {cr + 17} {top + 60}V{top}"
        for x, shape in ((cl, cone), (cr, tube)):
            f.rect(x - 16, top - 1, 32, 2, "hole")
            f.path(f"M{x - 17} {shape}", "hole")
            f.path(f"M{x - 17} {shape}", "line thin")
            f.focus(x, 26, top + 64, 14)
        with f.anim("pulse", t=1.8):
            f.rect(cr - 16, top + 18, 32, 47, "area-heat", r=5)
            for y in (top + 32, top + 50):
                f.arrow(cr - 5, y, cr - 15, y, "heat", 5)
                f.arrow(cr + 5, y, cr + 15, y, "heat", 5)
        f.lines(cl, 172, (L("Nur die Spitze bekommt", "Only the tip gets"), L("genug Fluenz: konisch.", "enough fluence: tapered.")), "x", "middle", 14)
        f.lines(cr, 172, (L("Die gefangene, heiße Wolke", "The trapped hot plume"), L("trägt die Wand mit ab.", "also removes the wall.")), "x", "middle", 14)
    with f.step(3, 3):
        f.poly([(cl - 18, top - 1), (cl + 18, top - 1), (cl + 3, top + h + 1), (cl - 3, top + h + 1)], "hole", close=True)
        f.path(f"M{cl - 18} {top}L{cl - 3} {top + h}M{cl + 18} {top}L{cl + 3} {top + h}", "line thin")
        f.path(f"M{cr - 17} {top - 1}V{top + h - 16}L{cr - 8} {top + h + 1}H{cr + 8}L{cr + 17} {top + h - 16}V{top - 1}Z", "hole")
        f.path(f"M{cr - 17} {top}V{top + h - 16}L{cr - 8} {top + h}M{cr + 17} {top}V{top + h - 16}L{cr + 8} {top + h}", "line thin")
        with f.anim("move", y=9, t=2):
            for dx in (-5, 0, 5):
                f.arrow(cr + dx, top + h - 4, cr + dx * 2.2, top + h + 9, "heat", 5)
        f.lines(cl, 180, (L("Das Loch bleibt konisch.", "The hole stays tapered."),), "x", "middle", 14)
        f.lines(cr, 180, (L("Wolke weg: Bohren endet,", "Plume gone: drilling ends,"), L("der Austritt bleibt enger.", "the exit stays narrower.")), "x", "middle", 14)


@figure("bohren-tsl", "Bohren mit zwei Laserpulsen: Ein langer Puls läuft durch das Glas, ein kurzer Puls erzeugt einen Kanal aus freien Elektronen, nur dieser Kanal absorbiert den langen Puls und verdampft", "Drilling with two laser pulses: a long pulse passes through the glass, a short pulse creates a channel of free electrons, only this channel absorbs the long pulse and evaporates")
def bohren_tsl(f):
    f.h = 232
    gx, gw, top, h = 44, 126, 40, 112
    cx, bot = gx + gw / 2, top + h
    tx = gx + gw + 16
    f.rect(gx, top, gw, h, "glass edge", r=2)
    f.arrow(gx - 9, top, gx - 9, bot, "line thin", 5, both=True)
    f.text(gx - 13, top + h / 2 + 4, "1 mm", "x", "end")
    # time axis: 0 to 35 µs
    x0, x1, ty = 34, 322, 212
    at = lambda us: x0 + (x1 - x0) * us / 35
    f.arrow(x0, ty, x1, ty, "axis", 5)
    f.rect(at(0), ty - 22, at(30) - at(0), 10, "area-laser", r=2)
    f.text(at(22), ty - 27, L("langer Puls", "long pulse"), "x", "middle", c="laser", b=True)
    f.text(at(10), ty - 34, L("kurzer Puls", "short pulse"), "x", "middle", c="violet", b=True)
    f.line(at(10), ty - 30, at(10), ty - 2, "violet")
    f.text(at(10), ty + 14, "10 µs", "x", "middle")
    f.text(x1, ty + 14, L("Zeit", "time"), "x", "end")
    with f.step(1, 1):
        f.rect(cx - 4, 16, 8, bot - 16 + 14, "beam")
        with f.anim("flow", t=1.6):
            f.line(cx, 18, cx, bot + 10, "laser")
        f.lines(tx, top + 14, (L("Langer Puls,", "A long pulse"), L("Mikrosekunden:", "(microseconds):"), L("Glas ist für ihn", "glass is"), L("durchsichtig, er", "transparent, it"), L("geht hindurch.", "passes through.")), "s", dy=16)
        f.circle(at(5), ty - 17, 5, "f-laser")
    with f.step(2, 2):
        f.rect(cx - 4, 16, 8, bot - 16 + 14, "beam")
        f.rect(cx - 5, top, 10, h, "area-violet")
        f.line(cx, 16, cx, bot, "violet")
        rnd = noise(5)
        with f.anim("pulse", t=1.4):
            for k in range(17):
                f.circle(cx + (next(rnd) - 0.5) * 15, top + 5 + k * (h - 10) / 16, 2, "f-accent")
        f.lines(tx, top + 14, (L("Kurzer Puls, 5 ps:", "A short pulse, 5 ps:"), L("ein Kanal voller", "a channel full of"), L("freier Elektronen", "free electrons"), L("durch die ganze", "through the whole"), L("Dicke.", "thickness.")), "s", dy=16)
        f.circle(at(10), ty - 17, 5, "f-violet")
    with f.step(3, 3):
        f.rect(cx - 4, 16, 8, top - 16, "beam")
        f.rect(cx - 5, top - 1, 10, h + 2, "hole")
        f.path(f"M{cx - 5} {top}V{bot}M{cx + 5} {top}V{bot}", "line thin")
        f.rect(cx - 4, top, 8, h, "area-heat")
        with f.anim("move", y=-8, t=1.8):
            for dx in (-7, 0, 7):
                f.arrow(cx + dx * 0.4, top + 2, cx + dx, top - 12, "heat", 5)
        with f.anim("move", y=8, t=1.8):
            for dx in (-7, 0, 7):
                f.arrow(cx + dx * 0.4, bot - 2, cx + dx, bot + 12, "heat", 5)
        f.lines(tx, top + 14, (L("Nur der Kanal", "Only the channel"), L("absorbiert jetzt den", "now absorbs the"), L("langen Puls und", "long pulse and"), L("verdampft: Loch", "evaporates: a hole"), L("in rund 20 µs.", "in about 20 µs.")), "s", dy=16)
        f.circle(at(20), ty - 17, 5, "f-heat")


@figure("tgv-fuellen", "Vom Loch zum leitenden Durchgang in vier Schritten, links wie es sein soll, rechts der typische Fehler: Riss, Lücke in der Keimschicht, Hohlraum im Kupfer, Überstand mit Riss im Glas", "From the hole to a conducting via in four steps, on the left as intended, on the right the typical defect: crack, gap in the seed layer, void in the copper, protrusion with a crack in the glass")
def tgv_fuellen(f):
    f.h = 212
    top, h, w, r = 56, 104, 154, 21
    xs = (8, 178)
    cl, cr = xs[0] + w / 2, xs[1] + w / 2
    bot = top + h
    f.text(cl, 18, L("so soll es sein", "as intended"), "s", "middle", b=True, c="ok")
    f.text(cr, 18, L("typischer Fehler", "typical defect"), "s", "middle", b=True, c="crack")
    for x, c in ((xs[0], cl), (xs[1], cr)):
        f.rect(x, top, w, h, "glass edge", r=2)
        f.rect(c - r, top - 1, 2 * r, h + 2, "hole")
    walls = lambda c: f.path(f"M{c - r} {top}V{bot}M{c + r} {top}V{bot}", "line thin")
    below = lambda c, *rows: f.lines(c, 182, rows, "x", "middle", 14)
    with f.step(1, 1):
        walls(cl)
        zig = "".join(f"l{3 if k % 2 == 0 else -3} {h / 12}" for k in range(12))
        f.path(f"M{cr - r} {top}{zig}M{cr + r} {top}{zig}", "line thin")
        f.crack(cr + r + 1, bot - 12, 30, 340, 1)
        f.crack(cr - r, bot - 16, 27, 200, 2)
        f.crack(cr + r + 1, top + 14, 18, 20, 3)
        below(cl, L("Glattes Loch ohne Risse", "smooth hole without cracks"))
        below(cr, L("Risse und raue Wand", "cracks and a rough wall"))
    with f.step(2, 2):
        for c in (cl, cr):
            walls(c)
        f.line(cl - r + 2, top - 2, cl - r + 2, bot + 1, "cu-l")
        f.line(cl + r - 2, top - 2, cl + r - 2, bot + 1, "cu-l")
        f.line(xs[0] + 14, top - 2, cl - r + 2, top - 2, "cu-l")
        f.line(cl + r - 2, top - 2, xs[0] + w - 14, top - 2, "cu-l")
        f.line(xs[1] + 14, top - 2, cr - r + 2, top - 2, "cu-l")
        f.line(cr + r - 2, top - 2, xs[1] + w - 14, top - 2, "cu-l")
        for s in (-1, 1):
            x = cr + s * (r - 2)
            f.line(x, top - 2, x, top + 34, "cu-l")
            f.line(x, bot - 22, x, bot + 1, "cu-l")
        f.ellipse(cr, top + 58, r + 12, 25, "crack dash")
        below(cl, L("Dünne, geschlossene", "A thin, closed"), L("Keimschicht an der Wand", "seed layer on the wall"))
        below(cr, L("Lücke in der Tiefe: Dort", "Gap deep inside: copper"), L("wächst später kein Kupfer", "will not grow there"))
    with f.step(3, 3):
        for x, c in ((xs[0], cl), (xs[1], cr)):
            f.rect(x + 14, top - 9, w - 28, 9, "cu edge")
            f.rect(c - r, top - 2, 2 * r, h + 3, "cu")
            walls(c)
        f.path(f"M{cr} {top + 16}C{cr + 9} {top + 36} {cr + 8} {top + 70} {cr} {bot - 14}C{cr - 8} {top + 70} {cr - 9} {top + 36} {cr} {top + 16}Z", "hole edge")
        below(cl, L("Kupfer füllt das Loch", "Copper fills the hole"), L("ohne Hohlraum", "without a void"))
        below(cr, L("Öffnung wächst zu früh zu:", "The opening closes too early:"), L("Hohlraum im Inneren", "a void remains inside"))
    with f.step(4, 4):
        f.rect(cl - r, top, 2 * r, h, "cu")
        walls(cl)
        f.rect(cr - r, top - 5, 2 * r, h + 10, "cu", r=3)
        walls(cr)
        f.crack(cr + r + 1, top + 5, 36, 25, 1)
        f.crack(cr - r - 1, bot - 5, 34, 205, 2)
        below(cl, L("Oben und unten eben", "Top and bottom flat"), L("poliert", "after polishing"))
        below(cr, L("Kupfer dehnt sich stärker:", "Copper expands more:"), L("Überstand, Riss im Glas", "protrusion, crack in the glass"))


def _street(f, x, top, w, gap, si=52):
    """Two dies with low-k stack and a street in between; returns the street's edges."""
    a, b = x + w / 2 - gap / 2, x + w / 2 + gap / 2
    f.rect(x, top + 12, w, si, "si edge")
    f.rect(x, top, a - x, 12, "lowk edge")
    f.rect(b, top, x + w - b, 12, "lowk edge")
    return a, b


@figure("wafersaege", "Wafersäge im Schnitt: Das Diamantblatt schneidet durch die Straße, an den Kanten brechen Splitter aus, Risse laufen in den Chip, die Low-k-Schicht löst sich", "Blade dicing in cross-section: the diamond blade cuts through the street, chips break out at the edges, cracks run into the die, the low-k layer delaminates")
def wafersaege(f):
    f.h = 184
    x, top, w = 20, 76, 300
    cx = x + w / 2
    f.rect(x, top + 12, w, 62, "si edge")
    f.rect(x, top, w, 12, "lowk edge")
    f.rect(x, top + 74, w, 6, "tape edge")
    f.poly([(cx - 15, top - 1), (cx - 26, top + 7), (cx - 13, top + 14), (cx - 13, top + 66), (cx - 24, top + 74), (cx + 24, top + 74), (cx + 13, top + 66), (cx + 13, top + 14), (cx + 27, top + 6), (cx + 15, top - 1)], "hole edge", close=True)
    f.rect(cx - 11, 14, 22, top + 62, "f-soft", r=3)
    rnd = noise(4)
    for _ in range(26):
        f.circle(cx + (-9 if next(rnd) < 0.5 else 9) + (next(rnd) - 0.5) * 3, 22 + next(rnd) * (top + 46), 1.3, "f-line")
    f.crack(cx - 14, top + 40, 26, 160, 1)
    f.crack(cx + 14, top + 50, 24, 20, 2)
    f.path(f"M{cx + 27} {top + 12}Q{cx + 60} {top + 4} {cx + 86} {top + 12}Z", "hole edge")
    f.text(cx + 18, 26, L("Blatt mit Diamantkorn", "blade with diamond grit"), "x", b=True)
    f.leader(cx + 62, top + 9, cx + 70, 60, L("Low-k löst sich", "low-k lifts off"), "x", dot=False)
    f.leader(cx - 25, top + 6, cx - 40, 60, L("Ausbruch", "chipping"), "x", "end", dot=False)
    f.text(cx - 46, top + 44, L("Mikrorisse", "microcracks"), "x", "end")
    f.text(cx + 48, top + 62, L("Mikrorisse", "microcracks"), "x")
    f.dim(cx - 13, cx + 13, top + 92, "", ticks=4)
    f.text(cx + 22, top + 97, L("Schnittfuge (kerf)", "kerf"), "x", b=True)


@figure("grooving", "Laser-Grooving in zwei Schritten: Der Laser öffnet die empfindlichen Schichten mit zwei Rillen, danach sägt ein schmaleres Blatt nur noch Silizium", "Laser grooving in two steps: the laser opens the sensitive layers with two grooves, then a narrower blade only cuts silicon")
def grooving(f):
    f.h = 170
    x, top, w = 20, 66, 300
    cx = x + w / 2
    f.rect(x, top + 12, w, 58, "si edge")
    f.rect(x, top, w, 12, "lowk edge")
    f.rect(x, top + 70, w, 6, "tape edge")
    with f.step(1):
        for s in (-1, 1):
            f.poly([(cx + s * 34, top - 1), (cx + s * 18, top - 1), (cx + s * 20, top + 19), (cx + s * 32, top + 19)], "hole edge", close=True)
        f.rect(cx - 19, top - 1, 38, 16, "hole")
    with f.step(1, 1):
        for s in (-1, 1):
            f.focus(cx + s * 26, 8, top + 18, 13)
        f.text(cx + 48, 26, L("UKP-Laser", "USP laser"), "s", b=True, c="laser")
        f.text(cx + 48, 41, L("öffnet Low-k und Metall", "opens low-k and metal"), "x")
        f.dim(cx - 34, cx + 34, top + 90, "", ticks=4)
        f.text(cx + 42, top + 94, L("breiter als das Blatt", "wider than the blade"), "x", b=True)
    with f.step(2, 2):
        f.rect(cx - 13, top + 14, 26, 56, "hole edge")
        f.rect(cx - 11, 8, 22, top + 60, "f-soft", r=3)
        f.text(cx + 22, 26, L("Blatt berührt", "the blade no longer"), "s")
        f.text(cx + 22, 41, L("kein Low-k mehr", "touches the low-k"), "s", b=True, c="ok")
        f.dim(cx - 13, cx + 13, top + 90, "", ticks=4)
        f.text(cx + 22, top + 94, L("Schnittfuge", "kerf"), "x", b=True)


@figure("stealth-ablauf", "Stealth Dicing in drei Schritten: Der Laser schreibt im Inneren eine veränderte Schicht, weitere Schichten folgen in anderen Tiefen, dann wird die Folie gedehnt und die Chips trennen sich", "Stealth dicing in three steps: the laser writes a modified layer inside the wafer, more layers follow at other depths, then the tape is expanded and the dies separate")
def stealth_ablauf(f):
    f.h = 178
    x, top, w, h = 20, 58, 300, 74
    cuts = [x + 75, x + 150, x + 225]

    def layer(cx, y):
        f.ellipse(cx, y, 4, 7, "f-heat")
        f.crack(cx, y - 7, 9, 270, 1, "crack thin")
        f.crack(cx, y + 7, 9, 90, 1, "crack thin")

    with f.step(1, 2):
        f.rect(x, top, w, h, "si edge")
        f.rect(x - 8, top + h, w + 16, 6, "tape edge")
    with f.step(1, 1):
        for c in cuts[:2]:
            layer(c, top + 54)
        f.focus(cuts[1], 8, top + 54, 24, waist=2)
        f.text(cuts[1] + 32, 22, L("IR-Laser: Silizium", "IR laser: silicon"), "s", b=True, c="laser")
        f.text(cuts[1] + 32, 36, L("lässt ihn durch, erst der", "lets it through, only the"), "x")
        f.text(cuts[1] + 32, 49, L("heiße Fokus absorbiert", "hot focus absorbs"), "x")
        f.text(W / 2, 162, L("Oberfläche bleibt unverletzt", "the surface stays intact"), "s", "middle", b=True)
    with f.step(2, 2):
        for c in cuts:
            for y in (top + 54, top + 36, top + 18):
                layer(c, y)
        f.focus(cuts[2], 8, top + 18, 18, waist=2)
        f.text(W / 2, 162, L("mehrere Schichten übereinander in jeder Straße", "several layers above each other in every street"), "s", "middle", b=True)
    with f.step(3, 3):
        f.rect(x - 14, top + h, w + 28, 6, "tape edge")
        for k in range(4):
            xx = x - 10 + k * 82
            f.rect(xx, top, 72, h, "si edge")
        for k in range(3):
            xx = x - 10 + k * 82 + 72
            for dx in (0, 10):
                for y in (18, 36, 54):
                    f.ellipse(xx + dx, top + y, 2.4, 6, "f-heat")
        f.arrow(60, 36, 14, 36, "accent", 7)
        f.arrow(280, 36, 326, 36, "accent", 7)
        f.text(W / 2, 40, L("Folie dehnen: Risse laufen durch", "expand the tape: cracks run through"), "s", "middle", b=True, c="accent")
        f.text(W / 2, 162, L("trocken, ohne Splitter, kaum Schnittfuge", "dry, no debris, hardly any kerf"), "s", "middle", b=True)


@figure("plasma-parallel", "Säge und Laser fahren jede Straße einzeln ab, Plasma ätzt alle Straßen gleichzeitig durch eine Maske", "Saw and laser follow every street one by one, plasma etches all streets at the same time through a mask")
def plasma_parallel(f):
    f.h = 196
    r = 58
    for cx, name, kind in ((86, L("Säge, Laser", "saw, laser"), 0), (254, L("Plasma", "plasma"), 1)):
        cy = 86
        f.text(cx, 18, name, "t", "middle", b=True)
        f.circle(cx, cy, r, "si edge")
        pts = []
        for i, k in enumerate(range(-2, 3)):
            u = 20 * k
            h = math.sqrt(r * r - u * u)
            if kind == 0:
                done = i < 3
                f.line(cx - h, cy + u, cx + h, cy + u, "laser" if done else "soft dash")
                pts.append(((cx - h, cy + u), (cx + h, cy + u)) if i % 2 == 0 else ((cx + h, cy + u), (cx - h, cy + u)))
                if i == 3:
                    f.line(cx + h, cy + u, cx + 6, cy + u, "laser")
                    f.circle(cx + 6, cy + u, 5, "f-laser")
            else:
                with f.anim("pulse", t=2):
                    f.line(cx - h, cy + u, cx + h, cy + u, "violet")
                    f.line(cx + u, cy - h, cx + u, cy + h, "violet")
    f.text(86, 164, L("nacheinander:", "one after the other:"), "s", "middle", b=True)
    f.text(86, 179, L("Zeit ~ Länge der Straßen", "time ~ length of the streets"), "x", "middle")
    f.text(254, 164, L("alle gleichzeitig:", "all at once:"), "s", "middle", b=True)
    f.text(254, 179, L("Zeit ~ Ätztiefe", "time ~ etch depth"), "x", "middle")


@figure("laser-debonding", "Laser-Debonding: UV-Licht geht durch den Glasträger, die dünne Trennschicht absorbiert und zersetzt sich, der Träger lässt sich abheben", "Laser debonding: UV light passes through the glass carrier, the thin release layer absorbs it and decomposes, the carrier can be lifted off")
def laser_debonding(f):
    f.h = 178
    x, w = 24, 214
    with f.step(1, 1):
        f.rect(x, 52, w, 36, "glass edge", r=2)
        f.rect(x, 88, w, 6, "f-violet")
        for k in range(4):
            f.rect(x + 40 * k, 88, 40, 6, "f-soft")
        f.poly([(x + 128, 8), (x + 160, 8), (x + 160, 88), (x + 128, 88)], "area-violet", close=True)
        with f.anim("sweep", t=3, x=44):
            f.rect(x + 134, 86, 20, 10, "f-laser", r=2)
        f.text(x + 168, 24, L("UV-Laser", "UV laser"), "s", b=True, c="violet")
        f.text(250, 96, L("Trennschicht", "release layer"), "s", b=True)
        f.text(250, 110, L("absorbiert", "absorbs"), "x")
    with f.step(2, 2):
        with f.anim("shuttle", t=2, y=-6):
            f.rect(x, 26, w, 36, "glass edge", r=2)
        f.arrow(x + w / 2, 24, x + w / 2, 6, "ok", 7)
        f.text(250, 40, L("hebt sich mit", "lifts off with"), "s")
        f.text(250, 55, L("wenig Kraft ab", "little force"), "s", b=True, c="ok")
    f.rect(x, 94, w, 8, "poly edge")
    f.rect(x, 102, w, 11, "si edge")
    f.rect(x, 113, w, 8, "tape edge")
    f.text(x + w / 2, 146, L("dünner Wafer bleibt auf der Folie", "the thin wafer stays on the tape"), "s", "middle", b=True)
    with f.step(1, 1):
        f.text(x + 60, 75, L("Glasträger", "glass carrier"), "s", "middle", b=True)
    f.note(170, L("Unter einer Schwelle löst sich nichts.", "Below a threshold nothing is released."))


@figure("defekte-via", "Wo Fehler an einer Microvia sitzen: Harzrest am Boden, Hohlraum in der Wand, Ablösung an der Grenzfläche, beschädigtes Kupferpad, zu starke Konizität", "Where defects sit in a microvia: resin residue at the bottom, void in the wall, delamination at the interface, damaged copper pad, too much taper")
def defekte_via(f):
    f.h = 166
    xl, xr, top, bot, cx = 14, 326, 40, 118, 170
    f.poly([(xl, top), (cx - 46, top), (cx - 22, bot), (xl, bot)], "poly edge", close=True)
    f.poly([(cx + 46, top), (xr, top), (xr, bot), (cx + 22, bot)], "poly edge", close=True)
    f.rect(cx - 92, bot, 184, 16, "cu edge", r=1)
    f.rect(xl, bot + 16, xr - xl, 22, "core edge")
    with f.part("taper"):
        f.path(f"M{cx - 46} {top}L{cx - 22} {bot}", "accent")
        f.path(f"M{cx - 46} {top}V{bot - 2}", "accent dash thin")
        f.text(cx - 50, 30, L("1 schräge Wand", "1 inclined wall"), "x", "end", b=True, c="accent")
    with f.part("rest"):
        f.path(f"M{cx - 20} {bot}q6 -11 13 -5t13 1t13 4Z", "f-heat")
        f.leader(cx + 4, bot - 6, cx, 24, L("2 Harzrest", "2 residue"), "x", "middle", dot=False, b=True, c="heat")
    with f.part("hohlraum"):
        f.ellipse(cx + 62, 78, 11, 7, "hole edge")
        f.text(cx + 80, 82, L("3 Hohlraum", "3 void"), "x", b=True)
    with f.part("abloesung"):
        f.path(f"M{cx + 24} {bot}Q{cx + 66} {bot - 13} {cx + 112} {bot}Z", "hole edge")
        f.text(cx + 82, bot - 12, L("4 Ablösung", "4 delamination"), "x", b=True)
    with f.part("pad"):
        f.path(f"M{cx - 9} {bot}Q{cx} {bot + 11} {cx + 9} {bot}Z", "hole edge")
        f.line(cx, bot + 11, cx, bot + 21, "leader")
        f.text(cx, bot + 31, L("5 Pad angebohrt", "5 pad damaged"), "x", "middle", b=True)


@figure("spaetfolgen", "Drei Spätfolgen von Laserschäden: ein Riss wächst bei jedem Temperaturwechsel, eine Via reißt vom Pad ab, eingeschlossene Feuchte verdampft beim Löten schlagartig", "Three late failures from laser damage: a crack grows with every temperature cycle, a via tears off its pad, trapped moisture evaporates abruptly during soldering")
def spaetfolgen(f):
    f.h = 178
    w, top, h = 102, 32, 86
    names = [(L("Riss wächst", "crack grows"), L("mit jedem", "with every"), L("Temperaturwechsel", "temperature cycle")), (L("Via reißt ab", "via tears off"), L("Harzrest schwächt", "residue weakens"), L("die Haftung", "the bond")), (L("Popcorn", "popcorn"), L("Feuchte verdampft", "moisture evaporates"), L("beim Löten", "during soldering"))]
    for i, (t, a, b) in enumerate(names):
        x = 8 + i * 111
        cx = x + w / 2
        f.text(cx, 18, t, "s", "middle", b=True)
        if i == 0:
            f.rect(x, top, w, h, "glass edge", r=2)
            f.rect(cx - 13, top - 1, 26, h + 2, "hole edge")
            f.crack(cx + 13, top + h - 16, 14, 15, 1)
            with f.anim("pulse", t=2.2):
                f.crack(cx + 26, top + h - 12, 22, 5, 2)
        elif i == 1:
            f.rect(x, top, w, 54, "poly edge")
            f.rect(x + 8, top + 58, w - 16, 12, "cu edge")
            f.rect(x, top + 70, w, 16, "core edge")
            f.rect(x, top + 54, w, 4, "poly")
            f.poly([(cx - 26, top - 8), (cx + 26, top - 8), (cx + 26, top), (cx + 16, top), (cx + 11, top + 50), (cx - 11, top + 50), (cx - 16, top), (cx - 26, top)], "cu edge", close=True)
            f.path(f"M{cx - 13} {top + 54}l6 3l7 -3l7 3l6 -3", "crack")
        else:
            f.rect(x, top + 52, w, 34, "core edge")
            f.path(f"M{x} {top + 52}V{top + 22}H{x + 14}Q{cx} {top - 8} {x + w - 14} {top + 22}H{x + w}V{top + 52}Q{cx} {top + 14} {x} {top + 52}Z", "mold edge")
            f.path(f"M{x} {top + 52}Q{cx} {top + 14} {x + w} {top + 52}Z", "area-accent")
            for k in range(3):
                f.path(f"M{cx - 18 + 18 * k} {top + 47}q-4 -5 0 -9", "accent thin")
        f.text(cx, 142, a, "x", "middle")
        f.text(cx, 156, b, "x", "middle")


@figure("mehrstrahl", "Ein Strahlteiler macht aus einem starken Strahl viele gleiche: Statt eines Lochs entstehen pro Position neun", "A beam splitter turns one strong beam into many equal ones: nine holes per position instead of one")
def mehrstrahl(f):
    f.h = 182
    for cx, n, name in ((78, 1, L("ein Strahl", "one beam")), (252, 5, L("Strahlteiler (DOE)", "beam splitter (DOE)"))):
        f.text(cx, 18, name, "t", "middle", b=True)
        f.line(cx, 28, cx, 60, "laser thick")
        if n > 1:
            f.rect(cx - 24, 58, 48, 8, "glass edge", r=2)
            for k in range(9):
                f.line(cx - 20 + 5 * k, 59, cx - 20 + 5 * k, 65, "line thin")
        f.rect(cx - 72, 122, 144, 22, "poly edge")
        f.rect(cx - 72, 144, 144, 7, "cu edge")
        for k in range(n):
            x = cx + (k - (n - 1) / 2) * 28
            f.line(cx + (k - (n - 1) / 2) * 5 if n > 1 else cx, 66 if n > 1 else 60, x, 122, "laser")
            f.poly([(x - 7, 121), (x + 7, 121), (x + 4.5, 144), (x - 4.5, 144)], "hole edge", close=True)
    f.text(78, 171, L("viel Leistung bleibt ungenutzt", "much power stays unused"), "x", "middle")
    f.text(252, 171, L("mehr Löcher je Sekunde", "more holes per second"), "x", "middle", b=True, c="ok")


@figure("lernpfad", "Lernpfad in sieben Etappen: Orientierung, Laser-Fundament, UKP-Physik, Abtrag und Werkstoffe, Laser im Packaging, Labor, Forschung; Englisch läuft nebenher", "Learning path in seven stages: orientation, laser foundation, ultrafast physics, ablation and materials, lasers in packaging, lab, research; English runs alongside")
def lernpfad(f):
    f.h = 214
    pts = [(48, 30), (170, 30), (292, 30), (292, 96), (170, 96), (48, 96), (48, 162)]
    f.path("M48 30H292Q318 30 318 63T292 96H48Q22 96 22 129T48 162H120", "axis thick", stroke_dasharray="1 7")
    names = [L("Wofür?", "what for?"), L("Laser", "laser"), L("UKP-Physik", "USP physics"), L("Abtrag", "ablation"), L("Packaging", "packaging"), L("Labor", "lab"), L("Forschung", "research")]
    ks = ["K21, K15, K16", "K00–K03", "K04–K06", "K07, K08, K17", "K18, K19, K10", L("K09, K14, K11, K22–24", "K09, K14, K11, K22–24"), "K20, K12"]
    cols = ["heat", "accent", "violet", "laser", "accent", "ok", "line"]
    for i, ((x, y), n, k, c) in enumerate(zip(pts, names, ks, cols)):
        f.circle(x, y, 13, f"f-{c}")
        f.raw(f'<text class="fg-t fg-b" x="{x}" y="{y + 4.5}" text-anchor="middle" style="fill:var(--surface)">{i + 1}</text>')
        if i == 6:
            f.text(x + 20, y - 1, n, "s", b=True, halo=True)
            f.text(x + 20, y + 13, k, "x", halo=True)
        else:
            f.text(x, y + 28, n, "s", "middle", b=True, halo=True)
            f.text(max(x, 66) if i == 5 else x, y + 41, k, "x", "middle", halo=True)
    f.pill(180, 166, L("Englisch läuft mit (K13)", "English too (K13)"), "violet")
    f.note(206, L("Reihenfolge ist eine Empfehlung, gesperrt ist nichts.", "The order is a suggestion, nothing is locked."))


@figure("thema-kette", "Vom Thema zur Forschungsfrage: Anwendung, Prozessschritt, Problem, Werkstoff, Zielgröße, Stellgrößen, Lücke; jede Stufe wird konkreter", "From topic to research question: application, process step, problem, material, target value, parameters, gap; every stage gets more concrete")
def thema_kette(f):
    rows = [(L("Anwendung", "application"), L("Glaskern-Substrat", "glass core substrate")), (L("Prozessschritt", "process step"), L("Löcher direkt bohren", "drill holes directly")), (L("Problem", "problem"), L("Ausbrüche am Austritt", "break-outs at the exit")), (L("Werkstoff", "material"), L("ein Borosilikatglas", "a borosilicate glass")), (L("Zielgröße", "target value"), L("Breite der Ausbruchzone", "width of the break-out zone")), (L("Stellgrößen", "parameters"), L("Pulsdauer, Burst", "pulse duration, burst")), (L("Lücke", "gap"), L("Was fehlt in der Literatur?", "what is missing in papers?"))]
    dy = 26
    f.h = 12 + dy * len(rows) + 6
    for i, (a, b) in enumerate(rows):
        y = 10 + dy * i
        ind = 9 * i
        f.rect(10 + ind, y, 320 - 2 * ind, 21, "area-accent" if i < 6 else "area-crack", r=7)
        f.text(18 + ind, y + 15, a, "x", b=True, c="accent" if i < 6 else "crack")
        f.text(322 - ind, y + 15, b, "x", "end")


@figure("prozessfenster", "Prozessfenster zwischen zwei Schwellen: Unter der Polymerschwelle passiert nichts, zwischen Polymer- und Kupferschwelle verschwindet nur das Polymer, darüber nimmt auch das Kupfer Schaden", "Process window between two thresholds: below the polymer threshold nothing happens, between the polymer and the copper threshold only the polymer is removed, above it the copper is damaged as well")
def prozessfenster(f):
    f.h = 212
    x0, zones = 30, ((14, 70, "crack", L("Kupfer nimmt Schaden", "copper is damaged")), (70, 132, "ok", L("Fenster: nur Polymer weg", "window: only polymer goes")), (132, 184, "soft", L("nichts passiert", "nothing happens")))
    for i, (ya, yb, c, name) in enumerate(zones):
        f.rect(x0, ya, 304, yb - ya, f"area-{c}")
        f.text(x0 + 10, (ya + yb) / 2 + 4, name, "s", b=True, c=None if c == "soft" else c)
        x, y, w, h = 206, (ya + yb) / 2 - 21, 116, 26
        cx = x + w / 2
        f.rect(x, y, w, h, "poly edge")
        f.rect(x, y + h, w, 14, "cu edge")
        if i < 2:
            f.poly([(cx - 21, y - 1), (cx + 21, y - 1), (cx + 14, y + h), (cx - 14, y + h)], "hole edge", close=True)
        if i == 0:
            f.path(f"M{cx - 14} {y + h}Q{cx} {y + h + 17} {cx + 14} {y + h}Z", "hole edge")
    f.arrow(x0, 184, x0, 6, "axis", 6)
    f.line(x0, 70, 334, 70, "crack dash")
    f.line(x0, 132, 334, 132, "heat dash")
    f.text(x0 + 10, 66, L("Schwelle Kupfer", "threshold copper"), "x")
    f.text(x0 + 10, 128, L("Schwelle Polymer", "threshold polymer"), "x")
    f.raw(f'<g transform="rotate(-90 18 100)"><text class="fg-s fg-b" x="18" y="100" text-anchor="middle">{L("Mittelfluenz F", "mean fluence F")}</text></g>')
    f.note(203, L("Mit mehr Pulsen sinken beide Schwellen: Das Fenster wandert.", "With more pulses both thresholds drop: the window moves."))


@figure("thema-drei-schritte", "Schnitt durch ein Gehäuse mit Glaskern in drei Schritten: erst der fertige Aufbau, dann die Stellen, an denen Löcher und Trennschnitte gebraucht werden, dann der Ultrakurzpulslaser, der ein Loch durch das Polymer bis aufs Kupfer bohrt", "Section through a package with a glass core in three steps: first the finished stack, then the places where holes and cuts are needed, then the ultrashort pulse laser drilling a hole through the polymer down to the copper")
def thema_drei_schritte(f):
    f.h = 208
    x0, x1, top = 22, 300, 92
    core, bot, end = top + 22, top + 74, top + 92
    vias, tgv = (74, 118, 206, 250), (52, 162, 272)
    f.rect(x0, top, x1 - x0, core - top, "poly edge")
    f.rect(x0, core, x1 - x0, bot - core, "glass edge")
    f.rect(x0, bot, x1 - x0, end - bot, "poly edge")
    f.text(306, top + 15, L("Harz", "resin"), "x")
    f.text(306, core + 30, L("Glas", "glass"), "x")
    for x in vias:  # copper pads on the core
        f.rect(x - 13, core - 5, 26, 5, "cu")
    with f.step(1, 1):
        for x in vias:
            f.path(f"M{x - 7} {top}L{x - 4.5} {core - 5}H{x + 4.5}L{x + 7} {top}Z", "cu")
            f.rect(x - 11, top - 4, 22, 4, "cu")
        for x in tgv:
            f.rect(x - 5, core, 10, bot - core, "cu")
        for a, b in ((44, 148), (176, 280)):
            f.rect(a, top - 46, b - a, 28, "si edge", r=2)
            f.text((a + b) / 2, top - 28, "Chiplet", "s", "middle", b=True)
        for x in vias:
            f.circle(x, top - 11, 7, "solder")
        for x in range(42, 300, 34):
            f.circle(x, end + 8, 8, "solder")
        f.text(22, 26, L("Chips verbinden, versorgen, schützen", "Connect, supply and protect the chips"), "t", b=True)
    with f.step(2):
        for x in vias:
            f.path(f"M{x - 7} {top - 1}L{x - 4.5} {core - 5}H{x + 4.5}L{x + 7} {top - 1}Z", "hole")
            f.path(f"M{x - 7} {top}L{x - 4.5} {core - 5}H{x + 4.5}L{x + 7} {top}", "line")
        for x in tgv:
            f.rect(x - 5, core, 10, bot - core, "hole edge")
    with f.step(2, 2):
        for x in vias:
            f.circle(x, top + 9, 14, "laser")
        for x in tgv:
            f.rect(x - 11, core + 4, 22, bot - core - 8, "laser", r=11)
        f.line(x1, top - 24, x1, end + 14, "laser dash")
        f.text(96, 40, L("Löcher durchs Harz", "Holes through resin"), "s", "middle", b=True, c="laser")
        f.text(96, 55, L("bis aufs Kupfer", "down to the copper"), "s", "middle", c="laser")
        f.path("M96 61L78 77M96 61L114 77", "leader")
        f.text(304, 40, L("Trennen", "Cutting"), "s", "end", b=True, c="laser")
        f.text(162, 204, L("Löcher durchs Glas", "Holes through glass"), "s", "middle", b=True, c="laser")
        f.path(f"M162 192V{bot - 2}", "leader")
    with f.step(3):
        x = vias[2]
        f.focus(x, 6, core - 5, 26, waist=4)
        f.circle(x, core - 6, 4.5, "f-heat")
        for i, (dx, dy) in enumerate(((-26, -28), (24, -24), (-14, -40), (15, -42))):
            with f.anim("move", x=dx, y=dy, t=1.6, d=-0.4 * i):
                f.circle(x + dx * 0.3, top - 4 + dy * 0.2, 1.8, "f-heat")
        f.text(20, 24, L("Kaum Wärme im Rest", "Hardly any heat left"), "s", b=True)
        f.text(20, 42, L("Wirkt auch in Glas", "Works in glass, too"), "s", b=True)
        f.text(20, 60, L("Hält auf dem Kupfer an", "Stops on the copper"), "s", b=True)
        f.text(244, 24, L("Femto- bis", "femto- to"), "x")
        f.text(244, 37, L("Pikosekunden", "picoseconds"), "x")
