"""K03 to K07: absorption, pulse generation, time scales, ionization, ablation."""
import math

from .kit import L, W, dec, figure, gauss, noise


@figure("baender", "Bänderschema: Im Metall ist ein Band teilweise gefüllt, im Halbleiter reicht ein Photon über die kleine Lücke, im Dielektrikum reicht dasselbe Photon nicht", "Band diagram: in a metal one band is partly filled, in a semiconductor one photon bridges the small gap, in a dielectric the same photon is not enough")
def baender(f):
    f.h = 226
    w, hv = 78, 40
    f.arrow(14, 188, 14, 22, "axis", 5)
    f.text(8, 14, L("Energie", "energy"), "s")
    full, empty = L("voll", "full"), L("leer", "empty")
    # (x centre, name, valence top, conduction bottom, conduction top)
    for cx, name, vt, cb, ct in ((68, L("Metall", "metal"), 118, 118, 46), (172, L("Halbleiter", "semiconductor"), 146, 110, 46), (276, L("Dielektrikum", "dielectric"), 146, 58, 28)):
        f.rect(cx - w / 2, ct, w, cb - ct, "box", r=6, stroke_dasharray="5 4")
        f.rect(cx - w / 2, vt, w, 188 - vt, "area-accent", r=6)
        f.rect(cx - w / 2, vt, w, 188 - vt, "accent thin", r=6)
        f.text(cx + 14, 182, full, "s", "middle")
        f.text(cx + 14, ct + 15, empty, "s", "middle")
        x = cx - 20
        f.circle(x, vt + 9, 4.5, "f-accent")
        f.photon(x, vt + 2, vt + 2 - hv, waves=3)
        f.text(cx, 206, name, "t", "middle", b=True)
    f.text(68 + 14, 104, L("reicht", "enough"), "x", "middle", b=True, c="ok")
    f.text(172 + 14, 132, L("reicht", "enough"), "x", "middle", b=True, c="ok")
    f.text(276 + 12, 104, L("reicht nicht", "too little"), "x", "middle", b=True, c="crack")
    f.dimv(322, 58, 146, "", cls="line thin")
    f.text(319, 88, "E_g", "s", "end", b=True)
    f.note(221, L("überall dasselbe Photon", "the same photon everywhere"))


@figure("lambert-beer", "Licht trifft eine Oberfläche: Ein Teil wird reflektiert, der Rest nimmt im Material exponentiell ab; in der Tiefe delta sind noch 37 Prozent übrig", "Light hits a surface: part is reflected, the rest decays exponentially inside the material; at depth delta 37 percent is left")
def lambert_beer(f):
    f.h = 232
    x0, x1, delta = 92, 330, 58
    f.raw('<defs><linearGradient id="lb-g" x1="0" x2="1"><stop offset="0" stop-color="var(--fig-laser)" stop-opacity=".6"/>' + "".join(f'<stop offset="{k / 6:.2f}" stop-color="var(--fig-laser)" stop-opacity="{0.6 * math.exp(-(x1 - x0) * k / 6 / delta):.3f}"/>' for k in range(1, 7)) + "</linearGradient></defs>")
    f.rect(x0, 24, x1 - x0, 44, "glass edge", r=4)
    f.rect(x0, 34, x1 - x0, 24, "plain", fill="url(#lb-g)")
    f.rect(10, 34, x0 - 10, 24, "beam")
    f.arrow(16, 46, x0 - 6, 46, "laser")
    f.text(12, 28, L("Laser", "laser"), "s", b=True, c="laser")
    f.path(f"M{x0} 58L58 80", "laser dash thin")
    f.text(10, 92, L("Reflexion R", "reflection R"), "x", b=True, c="laser")
    f.text(x1 - 6, 18, "Material", "s", "end", b=True)
    base, top = 206, 104
    f.axes(x0, base, x1 + 4, 88, L("Tiefe z", "depth z"), L("Intensität im Material", "intensity inside"))
    f.rect(x0, top, delta, base - top, "area-heat")
    f.curve(lambda x: (x, base - (base - top) * math.exp(-(x - x0) / delta)), x0, x1 - 4, "laser")
    ye = base - (base - top) / math.e
    f.line(x0, ye, x0 + delta, ye, "soft dash")
    f.line(x0 + delta, ye, x0 + delta, base, "soft dash")
    f.circle(x0 + delta, ye, 4, "f-laser")
    f.text(x0 + delta + 9, ye - 3, L("noch 37 % (1/e)", "37 % left (1/e)"), "s", b=True)
    f.text(x0 - 6, top + 5, "100 %", "x", "end")
    f.text(x0, base + 17, "0", "s", "middle")
    f.text(x0 + delta, base + 17, "δ = 1/α", "s", "middle", b=True)


def _block(f, x, w, top, h, cls="cer edge"):
    f.rect(x, top, w, h, cls)


@figure("ns-vs-ukp", "Langer Puls und Ultrakurzpuls in drei Schritten: Beim langen Puls breitet sich schon während des Pulses Wärme aus, es bleiben Schmelzrand, Wärmeeinflusszone und Risse; beim Ultrakurzpuls bleibt eine scharfe Kante", "Long pulse and ultrashort pulse in three steps: with the long pulse heat spreads during the pulse and leaves a melt rim, heat-affected zone and cracks; with the ultrashort pulse a sharp edge remains")
def ns_vs_ukp(f):
    f.h = 208
    top, h, w = 84, 88, 152
    xs = (10, W - 10 - w)
    for x, name, c in ((xs[0], L("langer Puls (ns)", "long pulse (ns)"), None), (xs[1], L("Ultrakurzpuls", "ultrashort pulse"), "laser")):
        f.text(x + w / 2, 16, name, "t", "middle", b=True, c=c)
        _block(f, x, w, top, h)
    cl, cr = xs[0] + w / 2, xs[1] + w / 2
    with f.step(1, 1):
        f.poly([(cl - 20, 26), (cl + 20, 26), (cl + 14, top), (cl - 14, top)], "beam", close=True)
        f.path(f"M{cl - 46} {top}A46 40 0 0 0 {cl + 46} {top}Z", "area-heat")
        f.path(f"M{cl - 20} {top}A20 12 0 0 0 {cl + 20} {top}Z", "f-heat")
        with f.anim("grow", t=3, cx=cl, cy=top):
            f.path(f"M{cl - 46} {top}A46 40 0 0 0 {cl + 46} {top}", "heat dash")
        f.text(cl, top + 58, L("Wärme läuft schon los", "heat already spreads"), "x", "middle")
        f.rect(cr - 15, 40, 30, 7, "f-laser", r=3)
        with f.anim("move", t=1.6, y=34):
            f.rect(cr - 15, 40, 30, 7, "f-laser", r=3)
        f.rect(cr - 17, top, 34, 5, "f-heat", r=2)
        f.text(cr, top + 26, L("Energie nur in einer", "energy only in a"), "x", "middle")
        f.text(cr, top + 40, L("sehr dünnen Schicht", "very thin layer"), "x", "middle")
    with f.step(2, 2):
        f.path(f"M{cl - 58} {top}A58 56 0 0 0 {cl + 58} {top}Z", "area-heat")
        f.path(f"M{cl - 34} {top}A34 30 0 0 0 {cl + 34} {top}Z", "f-heat")
        f.text(cl, top + 76, L("Schmelzbad", "melt pool"), "x", "middle")
        for dx, dy in ((-30, -18), (-10, -30), (14, -24), (34, -14)):
            with f.anim("move", t=1.8, x=dx * 0.5, y=dy * 0.8, d=abs(dx) / 40):
                f.circle(cl + dx, top + dy + 6, 3.4, "f-heat")
        f.path(f"M{cr - 26} {top}A26 13 0 0 0 {cr + 26} {top}Z", "area-heat")
        for k in range(7):
            with f.anim("move", t=1.4, y=-30, x=(k - 3) * 5, d=0.1 * k):
                f.circle(cr + (k - 3) * 7, top - 8, 2.2, "f-laser")
        f.text(cr, top + 32, L("Schicht fliegt ab, bevor", "layer flies off before"), "x", "middle")
        f.text(cr, top + 46, L("viel Wärme abfließt", "much heat flows away"), "x", "middle")
    with f.step(3):
        f.path(f"M{cl - 60} {top}A60 60 0 0 0 {cl + 60} {top}Z", "area-heat")
        f.crater(cl, top, 66, 38)
        for s in (-1, 1):
            f.path(f"M{cl + s * 33} {top}q{s * 3} -13 {s * 12} -9q{s * 7} 3 {s * 7} 9Z", "f-heat")
        f.crack(cl - 18, top + 34, 26, 120, 1)
        f.crack(cl + 20, top + 33, 28, 62, 2)
        for dx, dy in ((-62, -5), (60, -4), (-68, -3)):
            f.circle(cl + dx, top + dy, 2.6, "f-heat")
        f.leader(cl + 46, top - 6, cl + 6, top - 24, L("Schmelzrand", "melt rim"), "x", "end")
        f.text(cl, top + 82, L("Wärmeeinflusszone, Risse", "heat-affected zone, cracks"), "x", "middle")
        f.path(f"M{cr - 38} {top}A38 40 0 0 0 {cr + 38} {top}Z", "area-heat")
        f.crater(cr, top, 60, 32, flat=0.3)
        f.leader(cr + 30, top, cr + 10, top - 24, L("scharfe Kante", "sharp edge"), "x", "end")
        f.text(cr, top + 56, L("kleine Wärme-", "small heat-"), "x", "middle")
        f.text(cr, top + 70, L("einflusszone", "affected zone"), "x", "middle")
    f.note(202, L("typische Tendenz, nicht maßstäblich", "typical tendency, not to scale"))


@figure("chirp", "Ein kurzer Puls läuft durch Glas: Rotes Licht ist schneller als blaues, danach ist der Puls länger und beginnt rot", "A short pulse travels through glass: red light is faster than blue, afterwards the pulse is longer and starts red")
def chirp(f):
    f.h = 172
    cy = 74
    f.raw('<defs><linearGradient id="ch-g" x1="0" x2="1"><stop offset="0" stop-color="#3a6bff"/><stop offset=".5" stop-color="#2fae6b"/><stop offset="1" stop-color="#e53b2c"/></linearGradient></defs>')

    def wave(cx, s, a, chirp_rate, n=160):
        pts = []
        for k in range(n + 1):
            u = -3 + 6 * k / n
            x = cx + u * s
            phase = 2 * math.pi * (u * s / 7.5) - chirp_rate * u * u
            pts.append((x, cy - a * gauss(u * 1.15) * math.cos(phase)))
        return pts

    f.poly(wave(50, 11, 40, 0), "line", style="stroke:url(#ch-g)")
    f.arrow(92, cy, 116, cy, "line")
    f.rect(122, 30, 52, 88, "glass edge", r=4)
    f.text(148, 79, L("Glas", "glass"), "s", "middle", b=True)
    f.arrow(180, cy, 200, cy, "line")
    f.poly(wave(266, 23, 24, 3.6), "line", style="stroke:url(#ch-g)")
    f.text(50, 18, L("kurz", "short"), "s", "middle", b=True)
    f.text(266, 18, L("lang (gechirpt)", "long (chirped)"), "s", "middle", b=True)
    f.text(218, 122, L("blau: hinten", "blue: behind"), "x", "middle", b=True, c="accent")
    f.text(308, 122, L("rot: vorn", "red: ahead"), "x", "middle", b=True, c="laser")
    f.arrow(214, 136, 318, 136, "axis", 5)
    f.text(266, 151, L("Laufrichtung", "direction of travel"), "x", "middle")
    f.note(167, L("gleiche Energie, niedrigere Spitze", "same energy, lower peak"), "start")


@figure("cpa-schema", "CPA in vier Schritten: Oszillator liefert kurze schwache Pulse, der Strecker macht sie lang, der Verstärker energiereich, der Kompressor wieder kurz mit sehr hoher Spitze", "CPA in four steps: the oscillator delivers short weak pulses, the stretcher makes them long, the amplifier adds energy, the compressor makes them short again with a very high peak")
def cpa_schema(f):
    f.h = 214
    names = [L("Oszillator", "oscillator"), L("Strecker", "stretcher"), L("Verstärker", "amplifier"), L("Kompressor", "compressor")]
    descr = [(L("kurz,", "short,"), L("schwach", "weak")), (L("lang,", "long,"), L("schwach", "weak")), (L("lang,", "long,"), L("viel Energie", "high energy")), (L("kurz, sehr", "short, very"), L("hohe Spitze", "high peak"))]
    shapes = [(20, 3), (8, 15), (44, 15), (112, 3)]
    bw, gap, base = 74, 9, 176
    limit = base - 62
    f.line(8, limit, W - 8, limit, "crack dash")
    f.text(10, limit - 6, L("Schadensgrenze des Verstärkers", "damage limit of the amplifier"), "x", b=True, c="crack")
    for i in range(4):
        x = 10 + i * (bw + gap)
        with f.step(i + 1):
            f.rect(x, 10, bw, 28, "box", r=9)
            f.text(x + bw / 2, 28.5, names[i], "x", "middle", b=True)
            if i:
                f.arrow(x - gap, 24, x - 1, 24, "laser", 4)
            f.line(x + 4, base, x + bw - 4, base, "soft")
            hh, sg = shapes[i]
            cx = x + bw / 2
            f.curve(lambda t, cx=cx, hh=hh, sg=sg: (cx + t, base - hh * gauss(t / sg)), -34, 34, "area-laser")
            f.curve(lambda t, cx=cx, hh=hh, sg=sg: (cx + t, base - hh * gauss(t / sg)), -34, 34, "laser")
            f.text(cx, base + 15, descr[i][0], "x", "middle")
            f.text(cx, base + 28, descr[i][1], "x", "middle")


@figure("zeitskalen-prozesse", "Logarithmische Zeitachse von einer Femtosekunde bis zehn Nanosekunden: erst Absorption, dann heiße Elektronen, dann erwärmt sich das Gitter, danach Abtrag und Wärmeleitung", "Logarithmic time axis from one femtosecond to ten nanoseconds: first absorption, then hot electrons, then the lattice heats up, then ablation and heat conduction")
def zeitskalen_prozesse(f):
    x0, per = 18, 43.5

    def X(e):
        return x0 + per * e

    rows = [
        (L("Puls wird absorbiert", "pulse is absorbed"), 1.0, 2.6, "laser"),
        (L("Elektronen stoßen sich, werden heiß", "electrons collide and get hot"), 0.2, 2.2, "accent"),
        (L("Energie geht ans Gitter", "energy moves to the lattice"), 2.4, 4.0, "heat"),
        (L("Material fliegt ab", "material flies off"), 3.3, 6.4, "violet"),
        (L("Wärme leitet ins Material", "heat conducts into the material"), 3.6, 7.0, "soft"),
    ]
    top, dy = 18, 33
    base = top + dy * len(rows) + 4
    f.h = base + 40
    for e in range(8):
        f.line(X(e), top - 8, X(e), base, "soft thin", o=0.45)
    for i, (name, a, b, c) in enumerate(rows):
        y = top + dy * i
        f.rect(X(a), y + 7, X(b) - X(a), 11, f"f-{c}", r=5.5)
        w = 6.3 * len(name)
        if X(a) + w < W - 6:
            f.text(X(a), y + 2, name, "s", b=True)
        else:
            f.text(W - 10, y + 2, name, "s", "end", b=True)
    with f.anim("sweep", t=9, x=X(7) - X(0)):
        f.line(X(0), top - 8, X(0), base, "line thin")
    f.arrow(x0 - 8, base, X(7) + 14, base, "axis", 5)
    for e, s in enumerate(("1 fs", "10 fs", "100 fs", "1 ps", "10 ps", "100 ps", "1 ns", "10 ns")):
        f.text(X(e) if e else X(0) + 2, base + 16, s, "x", "middle")
    f.note(base + 34, L("Zeit nach Pulsbeginn, logarithmisch; Größenordnungen", "time after the pulse starts, logarithmic; orders of magnitude"))


@figure("ttm-speicher", "Zwei Wasserbehälter als Bild für das Zwei-Temperatur-Modell: Der schmale Elektronenbehälter füllt sich im Puls sehr hoch, dann läuft die Energie über das Ventil G in den breiten Gitterbehälter", "Two water tanks as a picture of the two-temperature model: the narrow electron tank fills up very high during the pulse, then the energy flows through valve G into the wide lattice tank")
def ttm_speicher(f):
    f.h = 214
    base, ex, ew, lx, lw = 172, 56, 34, 158, 136
    pipe = base - 15
    levels = {1: (124, 5), 2: (58, 21), 3: (29, 29)}
    for s, (he, hl) in levels.items():
        with f.step(s, s if s < 3 else None):
            f.rect(ex, base - he, ew, he, "f-laser" if s == 1 else "f-heat", o=0.85)
            f.rect(lx, base - hl, lw, hl, "f-heat", o=0.85 if s == 3 else 0.6)
            if s == 2:
                f.rect(ex + ew, pipe - 5, lx - ex - ew, 10, "f-heat", o=0.7)
                with f.anim("flow", t=0.9):
                    f.line(ex + ew + 4, pipe, lx - 4, pipe, "laser")
    for x, w in ((ex, ew), (lx, lw)):
        f.path(f"M{x} 40V{base}H{x + w}V40", "line")
    f.rect(ex + ew - 1, pipe - 5, lx - ex - ew + 2, 10, "line thin")
    vx = (ex + ew + lx) / 2
    f.poly([(vx - 8, pipe - 10), (vx + 8, pipe + 10), (vx + 8, pipe - 10), (vx - 8, pipe + 10)], "card edge", close=True)
    f.text(vx, pipe - 17, L("Ventil G", "valve G"), "s", "middle", b=True)
    with f.step(1, 1):
        with f.anim("move", t=1.3, y=26):
            f.arrow(ex + ew / 2, 6, ex + ew / 2, 34, "laser", 8)
        f.text(ex + ew + 10, 22, L("Laserpuls", "laser pulse"), "s", b=True, c="laser")
    f.text(ex + ew / 2, base + 16, L("Elektronen", "electrons"), "s", "middle", b=True)
    f.text(lx + lw / 2, base + 16, L("Gitter", "lattice"), "s", "middle", b=True)
    f.text(ex + ew / 2, base + 30, L("schmal: C_e klein", "narrow: small C_e"), "x", "middle")
    f.text(lx + lw / 2, base + 30, L("breit: C_l groß", "wide: large C_l"), "x", "middle")
    f.arrow(30, base, 30, 44, "axis", 5)
    f.text(24, 36, "T", b=True)


@figure("waerme-bilanz", "Energiebilanz eines Pulses: Ein Teil wird reflektiert oder durchgelassen, ein Teil fliegt mit dem abgetragenen Material weg, der Rest bleibt als Restwärme im Werkstück", "Energy balance of one pulse: part is reflected or transmitted, part leaves with the removed material, the rest stays in the workpiece as residual heat")
def waerme_bilanz(f):
    f.h = 186
    y0 = 40
    # Sankey-like bands; widths only illustrate the idea
    f.rect(10, y0, 74, 78, "f-laser", o=0.85, r=3)
    f.text(47, y0 + 36, L("Puls-", "pulse"), "s", "middle", b=True, check=False)
    f.text(47, y0 + 51, L("energie", "energy"), "s", "middle", b=True, check=False)
    f.path(f"M84 {y0}C130 {y0} 130 14 176 14H196V34H176C140 34 140 {y0 + 22} 84 {y0 + 22}Z", "area-soft")
    f.path(f"M84 {y0 + 22}C140 {y0 + 22} 140 62 176 62H196V98H176C140 98 140 {y0 + 58} 84 {y0 + 58}Z", "area-laser")
    f.path(f"M84 {y0 + 58}C130 {y0 + 58} 130 128 176 128H196V148H176C126 148 126 {y0 + 78} 84 {y0 + 78}Z", "f-heat", o=0.75)
    f.lines(202, 22, [L("reflektiert oder", "reflected or"), L("durchgelassen", "transmitted")], "s")
    f.lines(202, 74, [L("fliegt mit dem", "leaves with the"), L("Abtrag davon", "removed material")], "s", b=True, c="laser")
    f.lines(202, 134, [L("Restwärme bleibt", "residual heat stays"), L("im Werkstück", "in the workpiece")], "s", b=True, c="heat")
    f.note(179, L("Breiten nur zur Anschauung, sie hängen von Material und Fluenz ab", "widths are illustrative, they depend on material and fluence"))


@figure("mpa-schema", "Ein Photon allein reicht nicht über die Bandlücke; mehrere gleichzeitig absorbierte Photonen heben das Elektron ins Leitungsband", "One photon alone cannot bridge the band gap; several photons absorbed at the same time lift the electron into the conduction band")
def mpa_schema(f):
    f.h = 214
    cb, vb = 44, 164
    f.rect(12, 12, 316, cb - 12, "box", r=6, stroke_dasharray="5 4")
    f.rect(12, vb, 316, 28, "area-accent", r=6)
    f.text(22, 32, L("Leitungsband (leer)", "conduction band (empty)"), "s")
    f.text(114, vb + 19, L("Valenzband (voll)", "valence band (full)"), "s")
    f.dimv(32, cb, vb, "E_g", b=True)
    n, hv = 5, 27
    x1, x2 = 92, 236
    f.photon(x1, vb, vb - hv, waves=2)
    f.circle(x1, vb + 9, 5, "f-accent")
    f.path(f"M{x1 - 5} {vb - hv - 14}l10 10m0 -10l-10 10", "crack")
    f.text(x1, 208, L("1 Photon: zu wenig", "1 photon: too little"), "s", "middle", b=True)
    for k in range(n):
        y = vb - k * hv
        if k:
            f.line(x2 - 16, y, x2 + 16, y, "soft dots")
        with f.anim("appear", t=4, d=0.22 * k):
            f.photon(x2, y, y - hv + 1, waves=2)
    f.circle(x2, vb + 9, 5, "f-accent", o=0.3)
    f.circle(x2, vb - n * hv - 1, 5, "f-accent")
    f.text(x2 + 24, 108, "n · hν ≥ E_g", b=True)
    f.text(x2, 208, L("n Photonen gleichzeitig", "n photons at once"), "s", "middle", b=True)


@figure("keldysh-bild", "Zwei Wege aus dem Potenzialtopf: links hebt Mehrphotonenabsorption das Elektron senkrecht heraus, rechts kippt ein starkes Feld die Barriere und das Elektron tunnelt waagerecht hindurch", "Two ways out of the potential well: on the left multiphoton absorption lifts the electron out vertically, on the right a strong field tilts the barrier and the electron tunnels through horizontally")
def keldysh_bild(f):
    f.h = 206
    for cx, tilt, c in ((86, 0.0, "laser"), (254, 0.62, "violet")):
        def pot(u, tilt=tilt):
            return 62 + 118 / (1 + (u / 13) ** 2) + tilt * u

        f.curve(lambda u, cx=cx, p=pot: (cx + u, min(p(u), 178)), -74, 74, "line", n=140)
        f.line(cx - 9, 152, cx + 9, 152, "accent")
        f.circle(cx, 147, 5, "f-accent")
    cx = 86
    for k in range(4):
        f.photon(cx, 142 - k * 24, 142 - (k + 1) * 24 + 1, waves=2)
    f.circle(cx, 40, 5, "f-accent", o=0.45)
    f.arrow(cx + 8, 40, cx + 44, 40, "accent")
    f.text(cx, 18, L("viele Photonen", "many photons"), "t", "middle", b=True, c="laser")
    f.text(cx, 199, L("γ ≫ 1: Mehrphotonen", "γ ≫ 1: multiphoton"), "s", "middle", b=True)
    cx = 254
    with f.anim("move", t=2.2, x=56):
        f.circle(cx + 9, 147, 4, "f-violet")
    f.arrow(cx + 9, 147, cx + 74, 147, "violet dash")
    f.text(cx, 18, L("starkes Feld", "strong field"), "t", "middle", b=True, c="violet")
    f.text(cx, 199, L("γ ≪ 1: Tunneln", "γ ≪ 1: tunnelling"), "s", "middle", b=True)
    f.leader(cx + 30, 92, cx + 74, 56, L("gekippte Barriere", "tilted barrier"), "x", "end", dot=False)
    f.line(W / 2, 24, W / 2, 186, "soft dots")


@figure("avalanche", "Lawinenionisation in vier Schritten: Ein freies Elektron nimmt Laserenergie auf, stößt mit einem gebundenen Elektron und setzt es frei; aus einem werden 2, 4, 8 Elektronen", "Avalanche ionization in four steps: a free electron absorbs laser energy, hits a bound electron and frees it; one becomes 2, 4, 8 electrons")
def avalanche(f):
    f.h = 206
    cb, vb = 96, 168
    f.rect(12, 14, 316, cb - 14, "box", r=6, stroke_dasharray="5 4")
    f.rect(12, vb, 316, 26, "area-accent", r=6)
    f.text(322, 30, L("Leitungsband", "conduction band"), "s", "end")
    f.text(322, vb + 18, L("Valenzband", "valence band"), "s", "end")
    f.dimv(28, cb, vb, "E_g", b=True)
    with f.step(1, 1):
        f.circle(92, cb - 7, 6, "f-accent")
        f.leader(98, cb - 10, 124, 62, L("Startelektron, z. B. aus", "seed electron, e.g. from"), "s", dot=False)
        f.text(124, 77, L("Mehrphotonenabsorption", "multiphoton absorption"), "s")
    with f.step(2, 2):
        f.circle(92, cb - 7, 6, "f-accent", o=0.3)
        f.photon(92, cb - 12, 34, waves=4)
        f.circle(92, 28, 6, "f-accent")
        f.lines(112, 58, [L("nimmt im Laserfeld", "gains energy in"), L("weiter Energie auf", "the laser field")], "s")
    with f.step(3, 3):
        f.circle(92, 28, 6, "f-accent", o=0.3)
        f.arrow(95, 36, 112, cb - 16, "line")
        f.circle(114, cb - 7, 6, "f-accent")
        f.arrow(146, vb - 2, 146, cb - 2, "accent")
        f.circle(146, vb + 9, 6, "f-accent", o=0.3)
        f.circle(146, cb - 7, 6, "f-accent")
        f.lines(162, 62, [L("Stoß setzt ein", "impact frees"), L("zweites Elektron frei", "a second electron")], "s")
    with f.step(4):
        xs = [56, 118, 194, 284]
        prev = []
        for i, x in enumerate(xs):
            c = 2 ** i
            ys = [cb - 7 - 9.5 * k for k in range(min(c, 4))]
            pts = [(x + (9.5 if k >= 4 else 0), ys[k % 4]) for k in range(c)]
            with f.anim("appear", t=5, d=0.5 * i):
                for px, py in pts:
                    f.circle(px, py, 4.2, "f-accent")
            if i:
                f.arrow(xs[i - 1] + 16, cb - 20, x - 12, cb - 20, "soft", 5)
            f.text(x + (5 if i == 3 else 0), cb + 18, str(c), "t", "middle", b=True)
            prev = pts
        f.text(170, cb + 42, L("im Idealfall verdoppelt jeder Schritt", "ideally each step doubles the number"), "s", "middle")


@figure("plasma-dichte", "Mit steigender Dichte freier Elektronen wird Glas erst absorbierend und oberhalb der kritischen Dichte spiegelnd wie ein Metall", "With increasing density of free electrons, glass first becomes absorbing and above the critical density reflective like a metal")
def plasma_dichte(f):
    f.h = 180
    w, y, h = 100, 42, 84
    cols = [(10, L("wenige", "few"), 6, "n_e ≪ n_c", L("durchlässig", "transparent")), (120, L("viele", "many"), 26, "n_e ≈ n_c", L("absorbiert stark", "absorbs strongly")), (230, L("sehr viele", "very many"), 60, "n_e > n_c", L("spiegelt", "reflects"))]
    for i, (x, amount, n, dens, effect) in enumerate(cols):
        cx = x + w / 2
        f.rect(x, y, w, h, "glass edge", r=4)
        if i == 1:
            f.rect(x, y, w, 40, "area-laser")
        rnd = noise(11 + i)
        for _ in range(n):
            px, py = x + 6 + next(rnd) * (w - 12), y + 6 + next(rnd) * (h - 12) * (1 if i < 2 else 0.4)
            f.circle(px, py, 2, "f-accent")
        if i == 0:
            f.arrow(cx, 6, cx, y + h + 16, "laser")
        elif i == 1:
            f.arrow(cx, 6, cx, y + 34, "laser")
        else:
            f.path(f"M{cx - 24} 6L{cx} {y}", "laser")
            f.arrow(cx, y, cx + 24, 8, "laser")
        f.text(cx, y + h + 32, dens, "s", "middle", b=True)
        f.text(cx, y + h + 47, effect, "x", "middle")


@figure("krater-tiefe", "Die Fluenz nimmt mit der Tiefe exponentiell ab; abgetragen wird bis zu der Tiefe, in der sie auf die Schwelle gefallen ist", "The fluence decreases exponentially with depth; material is removed down to the depth where it has fallen to the threshold")
def krater_tiefe(f):
    f.h = 214
    x0, y0, fw, depth, delta = 40, 44, 118, 142, 46
    thr = 0.3
    z = -delta * math.log(thr)
    f.rect(192, y0, 134, depth, "glass edge")
    f.rect(192, y0, 134, z, "area-laser")
    f.poly([(192, y0 + z), (326, y0 + z)], "laser dash")
    f.arrow(x0, y0, x0 + fw + 22, y0, "axis", 5)
    f.arrow(x0, y0, x0, y0 + depth + 6, "axis", 5)
    f.text(x0 + 4, y0 - 10, L("Fluenz", "fluence"), "s")
    f.text(x0 + 7, y0 + depth + 8, L("Tiefe", "depth"), "s")
    f.poly([(x0, y0)] + [(x0 + fw * math.exp(-t / delta), y0 + t) for t in [z * k / 24 for k in range(25)]] + [(x0, y0 + z)], "area-laser", close=True)
    f.curve(lambda t: (x0 + fw * math.exp(-t / delta), y0 + t), 0, depth - 4, "laser")
    xt = x0 + fw * thr
    f.line(xt, y0, xt, y0 + depth, "heat dash")
    f.text(xt + 5, y0 + depth - 4, "F_{th}", b=True, c="heat")
    f.text(x0 + fw + 2, y0 - 10, "F", b=True, a="middle", c="laser")
    f.line(x0, y0 + z, 192, y0 + z, "laser dash")
    f.circle(xt, y0 + z, 4.5, "f-laser")
    f.focus(259, 6, y0, 20, waist=16)
    f.text(259, y0 + 30, L("abgetragen", "removed"), "s", "middle", b=True, c="laser")
    f.text(259, y0 + z + 24, L("bleibt stehen", "remains"), "s", "middle")
    f.dimv(178, y0, y0 + z, "z", right=False, b=True)
    f.text(W / 2, 208, L("Doppelte Fluenz bringt nur etwas mehr Tiefe: z = δ · ln(F/F_{th})", "Twice the fluence adds only a little depth: z = δ · ln(F/F_{th})"), "x", "middle")


@figure("d2-plot", "Quadrat des Kraterdurchmessers über dem Logarithmus der Pulsenergie: Die Punkte liegen auf einer Geraden, die Steigung liefert den Strahlradius, der Schnittpunkt mit null die Schwellenenergie", "Square of the crater diameter versus the logarithm of the pulse energy: the points lie on a line, the slope gives the beam radius, the intercept at zero the threshold energy")
def d2_plot(f):
    f.h = 226
    x0, y0 = 34, 190
    f.axes(x0, y0, 332, 18, L("ln E_p", "ln E_p"), "D^2")

    def X(u):
        return 82 + u * 96

    k = 58
    pts, off = [0.35, 0.7, 1.05, 1.4, 1.75, 2.1], [3, -4, 3, -2, 4, -3]
    f.line(X(0), y0, X(2.42), y0 - k * 2.42, "accent")
    for u, n in zip(pts, off):
        f.circle(X(u), y0 - k * u + n, 4.6, "f-laser")
    f.circle(X(0), y0, 6.5, "ok")
    f.text(X(0), y0 + 19, "ln E_{th}", b=True, a="middle", c="ok")
    ua, ub = 1.0, 1.62
    f.path(f"M{X(ua):.1f} {y0 - k * ua:.1f}H{X(ub):.1f}V{y0 - k * ub:.1f}", "line thin")
    f.text(X(ub) + 7, y0 - k * (ua + ub) / 2 + 8, L("Steigung", "slope"), "s", b=True)
    f.text(X(ub) + 7, y0 - k * (ua + ub) / 2 + 24, "= 2 w_0^2", b=True, c="accent")
    f.text(x0 + 14, 46, L("jeder Punkt: ein Krater", "each dot: one crater"), "s", c="laser", b=True)
    f.text(x0 + 14, 62, L("(Beispieldaten)", "(example data)"), "x")


@figure("mechanismen", "Drei Wege, auf denen Material die Oberfläche verlässt: Spallation reißt nahe der Schwelle eine Schicht ab, Phasenexplosion zerstäubt überhitzte Schmelze, Coulomb-Explosion stößt geladene Ionen ab", "Three ways material leaves the surface: spallation tears off a layer near the threshold, phase explosion atomizes superheated melt, Coulomb explosion repels charged ions")
def mechanismen(f):
    f.h = 206
    top, cx = 112, 170
    f.rect(12, top, 316, 66, "cer edge")
    with f.step(1, 1):
        f.text(cx, 18, L("Spallation: knapp über der Schwelle", "spallation: just above the threshold"), "t", "middle", b=True, c="accent")
        f.rect(cx - 62, top, 124, 10, "area-heat")
        with f.anim("shuttle", t=1.6, y=-7):
            f.path(f"M{cx - 58} {top - 10}Q{cx} {top - 28} {cx + 58} {top - 10}L{cx + 52} {top - 5}Q{cx} {top - 21} {cx - 52} {top - 5}Z", "cer edge")
        for k in range(3):
            f.path(f"M{cx - 40 + 8 * k} {top + 22 + 13 * k}Q{cx} {top + 31 + 13 * k} {cx + 40 - 8 * k} {top + 22 + 13 * k}", "accent thin", o=1 - 0.28 * k)
        f.leader(cx + 44, top - 14, cx + 74, top - 42, L("dünne Schicht", "thin layer"), "s", dot=False)
        f.text(cx + 74, top - 27, L("reißt ab", "tears off"), "s")
        f.text(326, top + 58, L("Druck- und Zugwelle", "pressure and tensile wave"), "x", "end")
    with f.step(2, 2):
        f.text(cx, 18, L("Phasenexplosion: höhere Fluenz", "phase explosion: higher fluence"), "t", "middle", b=True, c="heat")
        f.crater(cx, top, 96, 26, flat=0.4)
        f.path(f"M{cx - 44} {top + 6}Q{cx} {top + 44} {cx + 44} {top + 6}Q{cx + 30} {top + 34} {cx} {top + 34}Q{cx - 30} {top + 34} {cx - 44} {top + 6}Z", "f-heat")
        rnd = noise(5)
        for k in range(20):
            a = math.radians(-90 + (next(rnd) - 0.5) * 100)
            r = 16 + next(rnd) * 48
            with f.anim("move", t=1.5, x=14 * math.cos(a), y=26 * math.sin(a), d=next(rnd) * 1.4):
                f.circle(cx + r * math.cos(a), top + 8 + r * math.sin(a), 1.8 + next(rnd) * 2.4, "f-heat")
        f.text(cx + 76, top - 34, L("Dampf und", "vapour and"), "s")
        f.text(cx + 76, top - 19, L("Tröpfchen", "droplets"), "s")
        f.text(cx, top + 58, L("überhitzte Schmelze", "superheated melt"), "x", "middle")
    with f.step(3, 3):
        f.text(cx, 18, L("Coulomb-Explosion: nur in Dielektrika", "Coulomb explosion: only in dielectrics"), "t", "middle", b=True, c="violet")
        for k in range(7):
            x = cx - 54 + 18 * k
            f.circle(x, top + 9, 6.5, "f-violet")
            f.path(f"M{x - 3} {top + 9}h6M{x} {top + 6}v6", "plain", style="stroke:var(--surface);stroke-width:1.6")
        for k in range(4):
            with f.anim("move", t=1.7, y=-22, x=(k - 1.5) * 6, d=0.3 * k):
                x, y = cx - 42 + 28 * k, top - 14
                f.circle(x, y, 6.5, "f-violet")
                f.path(f"M{x - 3} {y}h6M{x} {y - 3}v6", "plain", style="stroke:var(--surface);stroke-width:1.6")
        for k in range(5):
            f.circle(cx - 60 + 30 * k, top - 58 - 6 * (k % 2), 3, "f-accent")
        f.text(cx + 76, top - 52, L("Elektronen", "electrons"), "s", c="accent", b=True)
        f.text(cx + 76, top - 37, L("sind schon weg", "already gone"), "x")
        f.text(cx, top + 34, L("positive Ionen stoßen sich ab", "positive ions repel each other"), "x", "middle")


@figure("burst-schema", "Oben Einzelpulse im Abstand 1/f, unten Bursts: Dieselbe Energie ist auf mehrere Teilpulse mit sehr kurzem Abstand aufgeteilt", "Top: single pulses with period 1/f; bottom: bursts, the same energy is split into several sub-pulses with a very short spacing")
def burst_schema(f):
    f.h = 202
    xs = [44, 180, 316]

    def pulse(cx, base, h, cls="laser"):
        f.curve(lambda t: (cx + t, base - h * gauss(t / 2.6)), -9, 9, "area-laser")
        f.curve(lambda t: (cx + t, base - h * gauss(t / 2.6)), -9, 9, cls)

    f.text(10, 18, L("Einzelpulse", "single pulses"), "t", b=True)
    f.line(14, 82, 332, 82, "soft")
    for x in xs:
        pulse(x, 82, 52)
    f.dim(xs[0], xs[1], 52, L("1/f, z. B. 10 µs", "1/f, e.g. 10 µs"), tcls="s")
    f.text(10, 118, L("Burst: 4 Teilpulse mit je ¼ der Energie", "burst: 4 sub-pulses, ¼ of the energy each"), "t", b=True)
    f.line(14, 168, 332, 168, "soft")
    for x in xs:
        for k in range(4):
            if x + 11 * (k - 1.5) < 334:
                pulse(x + 11 * (k - 1.5), 168, 22)
    f.path(f"M{xs[1] - 5.5} 174v8M{xs[1] + 5.5} 174v8", "line thin")
    f.text(xs[1], 195, L("Abstand im Burst: z. B. 25 ns", "spacing in the burst: e.g. 25 ns"), "s", "middle", b=True, c="laser")
