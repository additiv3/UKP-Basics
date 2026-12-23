"""K00 to K02: numbers and units, pulse quantities, beam optics."""
import math

from .kit import L, W, dec, figure, gauss


@figure("praefixe", "Leiter der SI-Vorsätze von Tera bis Femto mit je einem Beispiel aus dem Laserlabor", "Ladder of SI prefixes from tera to femto with one example each from the laser lab")
def praefixe(f):
    rows = [
        ("T", L("Tera", "tera"), 12, L("Intensität im Fokus: TW/cm^2", "intensity in the focus: TW/cm^2"), "laser"),
        ("G", L("Giga", "giga"), 9, L("Pulse im Burst: GHz", "pulses in a burst: GHz"), "laser"),
        ("M", L("Mega", "mega"), 6, L("Spitzenleistung: MW", "peak power: MW"), "laser"),
        ("k", L("Kilo", "kilo"), 3, L("Repetitionsrate: kHz", "repetition rate: kHz"), "laser"),
        ("", L("eins", "one"), 0, L("mittlere Leistung: W", "average power: W"), "line"),
        ("m", L("Milli", "milli"), -3, L("Brennweite: mm", "focal length: mm"), "accent"),
        ("µ", L("Mikro", "micro"), -6, L("Pulsenergie: µJ, Fokus: µm", "pulse energy: µJ, focus: µm"), "accent"),
        ("n", L("Nano", "nano"), -9, L("Wellenlänge: nm", "wavelength: nm"), "accent"),
        ("p", L("Piko", "pico"), -12, L("Zeit bis zum Gitter: ps", "time to heat the lattice: ps"), "accent"),
        ("f", L("Femto", "femto"), -15, L("Pulsdauer: fs", "pulse duration: fs"), "accent"),
    ]
    y0, dy = 22, 27
    f.h = y0 + dy * len(rows) - 6
    f.arrow(20, y0 + dy * (len(rows) - 1) + 8, 20, 6, "axis", 5)
    for i, (sym, name, exp, ex, c) in enumerate(rows):
        y = y0 + dy * i
        f.circle(20, y, 4.5, f"f-{c}")
        if sym:
            f.text(34, y + 5, sym, b=True, c=c)
        f.text(52, y + 4.5, name, "s")
        f.text(94, y + 4.5, f"10^{{{str(exp).replace('-', '−')}}}", b=True)
        f.text(136, y + 4.5, ex, "s")
        if i:
            f.line(34, y - dy / 2, W - 10, y - dy / 2, "soft thin", o=0.45)


@figure("einheiten-flaeche", "Ein Quadratzentimeter besteht aus zehn mal zehn Quadratmillimetern, jeder davon aus zehn hoch sechs Quadratmikrometern", "One square centimetre consists of ten by ten square millimetres, each of them of ten to the six square micrometres")
def einheiten_flaeche(f):
    f.h = 172
    x, y, a = 54, 30, 110
    f.rect(x, y, a, a, "f-fill edge")
    for k in range(1, 10):
        f.line(x + a * k / 10, y, x + a * k / 10, y + a, "soft thin", o=0.7)
        f.line(x, y + a * k / 10, x + a, y + a * k / 10, "soft thin", o=0.7)
    f.rect(x + a - a / 10, y, a / 10, a / 10, "f-laser")
    f.dim(x, x + a, y - 7, "1 cm = 10 mm", tcls="s", b=True)
    f.dimv(x - 9, y, y + a, "10 mm", right=False, tcls="x")
    f.leader(x + a - 5, y + 6, 186, 44, L("ein Kästchen: 1 mm^2", "one box: 1 mm^2"), "s", b=True, c="laser")
    f.text(186, 62, "= 1000 µm · 1000 µm", "s")
    f.text(186, 79, "= 10^6 µm^2", "s")
    f.text(186, 106, L("100 Kästchen:", "100 boxes:"), "s", b=True)
    f.text(186, 126, "1 cm^2 = 10^8 µm^2", b=True, c="accent")
    f.note(164, L("Beim Quadrieren wird auch der Umrechnungsfaktor quadriert.", "Squaring the unit squares the conversion factor, too."))


@figure("log-skala", "Dieselben vier Werte 1, 10, 100 und 1000 auf einer linearen und einer logarithmischen Achse", "The same four values 1, 10, 100 and 1000 on a linear and a logarithmic axis")
def log_skala(f):
    f.h = 176
    x0, x1 = 24, 316
    vals = [1, 10, 100, 1000]
    for y, title, log in ((58, L("linear: gleiche Strecke = gleiche Differenz", "linear: equal distance = equal difference"), False), (138, L("logarithmisch: gleiche Strecke = gleicher Faktor", "logarithmic: equal distance = equal factor"), True)):
        f.text(12, y - 34, title, "s", b=True)
        f.arrow(x0 - 8, y, x1 + 12, y, "axis", 5)
        for i, v in enumerate(vals):
            x = x0 + (x1 - x0) * (math.log10(v) / 3 if log else v / 1000)
            f.circle(x, y, 5, "f-accent" if log else "f-laser")
            if log or v >= 1000:
                f.text(x, y + 20, str(v), "s", "middle")
        if log:
            for i in range(3):
                xa = x0 + (x1 - x0) * i / 3
                xb = x0 + (x1 - x0) * (i + 1) / 3
                f.path(f"M{xa + 6:.1f} {y - 8}Q{(xa + xb) / 2:.1f} {y - 22} {xb - 6:.1f} {y - 8}", "soft")
                f.text((xa + xb) / 2, y - 19, "× 10", "x", "middle", halo=True)
        else:
            f.text(x0 - 6, y + 20, L("1, 10 und 100 kleben am Anfang", "1, 10 and 100 crowd at the start"), "s")


@figure("zeitleiter", "Zeitleiter von einer Femtosekunde bis zu einer Sekunde, darunter der Weg, den Licht in dieser Zeit zurücklegt; Ultrakurzpulse liegen zwischen 100 Femtosekunden und 10 Pikosekunden", "Time ladder from one femtosecond to one second with the distance light travels in that time; ultrashort pulses lie between 100 femtoseconds and 10 picoseconds")
def zeitleiter(f):
    x0, per = 28, 19

    def X(e):
        return x0 + per * (e + 15)

    base = 104
    f.h = 196
    for a, b, name, c in ((-13, -11, L("UKP", "USP"), "laser"), (-9, -7, "ns", "soft")):
        f.rect(X(a), 34, X(b) - X(a), base - 34, f"area-{c}", r=5)
        f.text(X((a + b) / 2), 27, name, "t", "middle", b=True, c="laser" if c == "laser" else None)
    f.path(f"M{X(-14.47):.1f} {base}V64", "leader")
    f.circle(X(-14.47), base, 4, "f-accent")
    f.lines(8, 44, [L("Licht-", "light"), L("schwingung", "cycle")], "x", dy=13)
    f.path(f"M{X(-6):.1f} {base}V76", "leader")
    f.circle(X(-6), base, 4, "f-accent")
    f.lines(X(-6) - 14, 54, [L("nächster Puls", "next pulse"), L("bei 1 MHz", "at 1 MHz")], "x", dy=13)
    f.arrow(x0 - 10, base, X(0) + 18, base, "axis", 5)
    for e in range(-15, 1):
        f.line(X(e), base - (7 if e % 3 == 0 else 3), X(e), base, "soft")
    way = {-15: "0.3 µm", -12: "0.3 mm", -9: "30 cm", -6: "300 m", -3: "300 km", 0: "300 000"}
    for e, name in ((-15, "1 fs"), (-12, "1 ps"), (-9, "1 ns"), (-6, "1 µs"), (-3, "1 ms"), (0, "1 s")):
        f.text(X(e), base + 18, name, "s", "middle", b=True)
        f.text(X(e) - (6 if e == 0 else 0), base + 54, dec(way[e]), "x", "middle", b=False)
    f.text(X(0) - 6, base + 67, "km", "x", "middle")
    f.text(8, base + 38, L("So weit kommt Licht in dieser Zeit:", "How far light travels in this time:"), "x", b=True, c="accent")
    f.note(190, L("Jeder Teilstrich ist ein Faktor 10.", "Each tick is a factor of 10."), "start")


@figure("pulszug", "Pulszug: schmale hohe Pulse im Abstand 1/f; die Pulsfläche ist so groß wie das Rechteck aus mittlerer Leistung und Pulsabstand", "Pulse train: narrow high pulses with period 1/f; the pulse area equals the rectangle of average power and pulse period")
def pulszug(f):
    f.h = 206
    base, peak, sig = 160, 36, 7
    xs = [52, 184, 316]
    avg = 20

    def y(x, c):
        return base - (base - peak) * gauss((x - c) / sig)

    f.rect(xs[1], base - avg, xs[2] - xs[1], avg, "area-heat")
    f.axes(18, base, 334, 20, L("Zeit", "time"), L("Leistung", "power"))
    f.line(18, base - avg, 330, base - avg, "heat dash")
    with f.anim("pulse", t=2.6):
        f.curve(lambda x: (x, y(x, xs[1])), xs[1] - 26, xs[1] + 26, "area-laser")
    for c in xs:
        f.curve(lambda x, c=c: (x, y(x, c)), c - 28, min(c + 28, 334), "laser")
    f.dim(xs[0], xs[1], 116, L("Abstand 1/f", "period 1/f"), tcls="s")
    f.text(xs[0] + 14, 50, "P_{peak} ≈ E_p / τ", b=True)
    f.path(f"M{xs[1] + 2} 74L{xs[1] + 24} 62", "leader")
    f.lines(xs[1] + 28, 58, [L("Fläche unter", "area under"), L("dem Puls = E_p", "the pulse = E_p")], "s", b=True, c="laser")
    f.path(f"M{xs[1] + 22} {base - 10}V108", "leader")
    f.lines(xs[1] + 28, 114, [L("gleich große", "area of"), L("Fläche", "equal size")], "s", b=True, c="heat")
    f.text(86, base - avg - 6, "P_{avg} = E_p · f", "s", b=True, c="heat")
    f.note(198, L("nicht maßstäblich: echte Pulse sind viel schmaler und höher", "not to scale: real pulses are far narrower and higher"))


@figure("gauss-profil", "Gauß-Profil der lokalen Fluenz mit Spitze 2F über der flachen Scheibe mit gleicher Energie, Mittelfluenz F und Radius w0; abgetragen wird, wo das Profil über der lokalen Schwelle liegt", "Gaussian profile of the local fluence with peak 2F over the flat disc of equal energy with mean fluence F and radius w0; material is removed where the profile exceeds the local threshold")
def gauss_profil(f):
    f.h = 214
    cx, base, w, u = 150, 186, 58, 72  # u = height of the mean fluence F
    thr = 1.34

    def y(x):
        return base - 2 * u * math.exp(-2 * ((x - cx) / w) ** 2)

    r = w * math.sqrt(math.log(2 / thr) / 2)
    ty = base - u * thr
    f.rect(cx - w, base - u, 2 * w, u, "area-accent")
    f.path(f"M{cx - w} {base}V{base - u}H{cx + w}V{base}", "accent dash")
    f.poly([(cx - r + k * 2 * r / 30, y(cx - r + k * 2 * r / 30)) for k in range(31)], "area-heat", close=True)
    f.axes(18, base, 328, 18, "r", L("lokale Fluenz", "local fluence"))
    f.line(20, ty, 326, ty, "heat dash")
    f.curve(lambda x: (x, y(x)), 24, 276, "laser", n=130)
    f.circle(cx, base - 2 * u, 4, "f-laser")
    f.text(cx + 11, base - 2 * u + 3, L("2F in der Strahlmitte", "2F at the beam centre"), "s", b=True, c="laser")
    f.text(326, ty - 6, L("Schwelle 2F_{th}", "threshold 2F_{th}"), "s", "end", b=True, c="heat")
    f.text(cx, ty - 9, L("Abtrag", "removed"), "x", "middle", b=True)
    f.leader(cx + w, base - u + 14, cx + w + 16, base - u + 24, L("F = Mittelfluenz", "F = mean fluence"), "s", b=True, c="accent", dot=False)
    e2 = base - 2 * u * math.exp(-2)
    f.circle(cx + w, e2, 3.2, "f-laser")
    f.text(cx + w + 9, e2 + 1, "2F/e^2", "x")
    f.arrow(cx, base - 12, cx + w, base - 12, "line", 5)
    f.text(cx + w / 2, base - 18, "w_0", "t", "middle", b=True)
    for x, s in ((cx - w, "−w_0"), (cx, "0"), (cx + w, "w_0")):
        f.text(x, base + 17, s, "s", "middle")


@figure("kaustik", "Strahlkaustik: engste Stelle mit Radius w0, im Abstand der Rayleighlänge ist der Radius Wurzel 2 mal größer, weit weg wächst er linear mit dem Winkel theta", "Beam caustic: narrowest point with radius w0, one Rayleigh length away the radius is larger by the square root of 2, far away it grows linearly with the angle theta")
def kaustik(f):
    f.h = 214
    cx, cy, w0, zr = 158, 92, 19, 56

    def w(z):
        return w0 * math.sqrt(1 + (z / zr) ** 2)

    zs = [-146 + 292 * k / 80 for k in range(81)]
    f.poly([(cx + z, cy - w(z)) for z in zs] + [(cx + z, cy + w(z)) for z in reversed(zs)], "beam", close=True)
    f.line(8, cy, 330, cy, "soft dots")
    f.text(330, cy - 6, "z", "s", "end")
    for s in (1, -1):
        f.line(cx, cy, cx + 146, cy - s * w0 * 146 / zr, "soft dash")
        f.poly([(cx + z, cy - s * w(z)) for z in zs], "laser")
    f.arrow(cx, cy, cx, cy - w0, "line", 5)
    f.text(cx - 5, cy - 6, "w_0", b=True, a="end", halo=True)
    for s in (-1, 1):
        f.line(cx + s * zr, cy - w(zr), cx + s * zr, cy + 72, "soft dots")
    f.arrow(cx + zr, cy, cx + zr, cy - w(zr), "line", 5)
    f.text(cx + zr - 2, cy - w(zr) - 9, "√2 · w_0", "s", "end", b=True)
    f.dim(cx, cx + zr, cy + 62, "z_R", b=True)
    f.dim(cx - zr, cx + zr, cy + 88, L("Schärfentiefe ≈ 2 z_R", "depth of focus ≈ 2 z_R"), tcls="s", b=True, halo=True)
    ang, ra = math.atan(w0 / zr), 118
    f.path(f"M{cx + ra} {cy}A{ra} {ra} 0 0 0 {cx + ra * math.cos(ang):.1f} {cy - ra * math.sin(ang):.1f}", "line")
    f.text(cx + ra + 6, cy - 13, "θ", b=True)
    f.text(10, 18, L("Laserstrahl um den Fokus", "laser beam around the focus"), "s")
    f.note(206, L("gestrichelt: so läuft der Strahl weit weg vom Fokus", "dashed: the beam far away from the focus"))


@figure("m2-vergleich", "Zwei Strahlen mit gleichem Öffnungswinkel: Der ideale Strahl erreicht einen kleinen Fokus, der Strahl mit M² gleich 2 einen doppelt so großen", "Two beams with the same opening angle: the ideal beam reaches a small focus, the beam with M² equal to 2 one twice as large")
def m2_vergleich(f):
    f.h = 200
    for cx, m2, title, c in ((88, 1, L("M^2 = 1 (ideal)", "M^2 = 1 (ideal)"), "ok"), (252, 2, "M^2 = 2", "laser")):
        yf, w0 = 118, 7 * m2
        slope = 0.52

        def w(z, w0=w0):
            return math.sqrt(w0 ** 2 + (slope * z) ** 2)

        zs = [-86 + 150 * k / 60 for k in range(61)]
        f.poly([(cx + w(z), yf + z) for z in zs] + [(cx - w(z), yf + z) for z in reversed(zs)], "beam", close=True)
        for s in (1, -1):
            f.poly([(cx + s * w(z), yf + z) for z in zs], "laser")
        f.text(cx, 20, title, "t", "middle", b=True, c=c)
        f.arrow(cx - w0, yf, cx + w0, yf, "line", 4, both=True)
        f.text(cx + w(4) + 10, yf + 4, "2 w_0" if m2 == 1 else L("doppelt", "doubled"), "s", b=True)
    f.note(194, L("gleiche Linse, gleicher Strahldurchmesser an der Linse", "same lens, same beam diameter at the lens"))


@figure("polarisation", "Drei Polarisationszustände von vorn gesehen: linear schwingt das Feld auf einer Geraden, zirkular läuft seine Spitze auf einem Kreis, elliptisch auf einer Ellipse", "Three polarization states seen from the front: linear oscillates along a line, for circular the tip moves on a circle, for elliptical on an ellipse")
def polarisation(f):
    f.h = 186
    r, cy = 42, 82
    items = [(60, L("linear", "linear"), "lin"), (170, L("zirkular", "circular"), "circ"), (280, L("elliptisch", "elliptical"), "ell")]
    for cx, name, kind in items:
        f.line(cx - 50, cy, cx + 50, cy, "soft dots")
        f.line(cx, cy - 50, cx, cy + 50, "soft dots")
        if kind == "lin":
            f.line(cx, cy - r, cx, cy + r, "soft dash")
            with f.anim("stretch", t=2.4, cx=cx, cy=cy):
                f.arrow(cx, cy, cx, cy - r, "laser", 8)
        elif kind == "circ":
            f.circle(cx, cy, r, "soft dash")
            with f.anim("spin", t=3, cx=cx, cy=cy):
                f.arrow(cx, cy, cx, cy - r, "laser", 8)
        else:
            f.ellipse(cx, cy, r, r * 0.45, "soft dash")
            with f.group(f'transform="translate(0 {cy * (1 - 0.45):.1f}) scale(1 .45)"'):
                with f.anim("spin", t=3, cx=cx, cy=cy):
                    f.line(cx, cy, cx + r, cy, "laser")
                    f.circle(cx + r, cy, 5, "f-laser")
        f.circle(cx, cy, 2.6, "f-line")
        f.text(cx, 152, name, "t", "middle", b=True)
    f.text(60, 16, "E", b=True, a="middle", c="laser")
    f.note(178, L("Blick entlang des Strahls; Pfeil = elektrisches Feld E", "view along the beam; arrow = electric field E"))


@figure("photonenergie", "Wellenlänge und Photonenenergie: 1030 Nanometer tragen 1,20 Elektronenvolt, 515 Nanometer 2,41 und 343 Nanometer 3,61 Elektronenvolt je Photon", "Wavelength and photon energy: 1030 nanometres carry 1.20 electronvolts, 515 nanometres 2.41 and 343 nanometres 3.61 electronvolts per photon")
def photonenergie(f):
    f.h = 184
    f.text(12, 16, L("Wellenlänge", "wavelength"), "s", b=True)
    f.text(206, 16, L("Energie je Photon", "energy per photon"), "s", b=True)
    for i, (lam, name, e, c) in enumerate(((1030, L("infrarot", "infrared"), 1.20, "crack"), (515, L("grün", "green"), 2.41, "ok"), (343, "UV", 3.61, "violet"))):
        y = 46 + 44 * i
        per = lam * 0.05
        f.curve(lambda x, y=y, per=per: (x, y - 9 * math.sin(2 * math.pi * (x - 84) / per)), 84, 188, c, n=160)
        f.text(12, y, f"{lam} nm", "t", b=True)
        f.text(12, y + 14, name, "x")
        f.rect(206, y - 9, 22 * e, 18, f"f-{c}", r=4)
        f.text(206 + 22 * e + 6, y + 4, dec(f"{e:.2f} eV"), "s", b=True)
    f.note(176, L("halbe Wellenlänge = doppelte Energie: hν = hc/λ", "half the wavelength = twice the energy: hν = hc/λ"))


@figure("gauss-anteile", "Gauß-Strahl von oben mit drei Kreisen: In der Halbwertsbreite stecken 50 Prozent der Energie, im 1/e²-Kreis 86,5 Prozent, im Kreis mit 1,5 w0 fast 99 Prozent", "Gaussian beam from above with three circles: the full width at half maximum contains 50 percent of the energy, the 1/e² circle 86.5 percent, the circle with 1.5 w0 almost 99 percent")
def gauss_anteile(f):
    f.h = 186
    cx, cy, w = 84, 88, 42
    for k in range(24, 0, -1):
        r = w * 1.7 * k / 24
        f.circle(cx, cy, r, "f-laser", o=f"{0.115 * gauss(2 * r / w) ** 0.5 + 0.004:.3f}")
    rows = [(math.sqrt(math.log(2) / 2), "accent", L("Halbwertsbreite (FWHM)", "half maximum (FWHM)"), 50, "50 %"), (1.0, "line", L("1/e^2-Kreis, Radius w_0", "1/e^2 circle, radius w_0"), 86.5, "86.5 %"), (1.5, "ok", L("Kreis mit 1,5 · w_0", "circle with 1.5 · w_0"), 98.9, "98.9 %")]
    f.text(cx, 174, L("Strahl von oben", "beam from above"), "x", "middle")
    f.text(180, 16, L("So viel Energie liegt darin:", "energy inside:"), "s")
    for i, (k, c, name, share, s) in enumerate(rows):
        f.circle(cx, cy, w * k, c)
        y = 42 + 46 * i
        f.text(180, y, name, "x", b=True, c=c)
        f.rect(180, y + 6, 108, 12, "f-grid", r=4)
        f.rect(180, y + 6, 1.08 * share, 12, f"f-{c}", r=4)
        f.text(293, y + 16, dec(s), "s", b=True)
    f.line(cx, cy, cx + w, cy, "line thin")
    f.text(cx + 16, cy - 5, "w_0", "s", b=True, halo=True)


@figure("schaetzen", "Überschlag der Spitzenleistung in drei Schritten: runden, Exponenten verrechnen, mit dem Taschenrechner vergleichen. Auf der logarithmischen Achse liegt das richtige Ergebnis neben der Schätzung, der falsche Vorsatz tausendfach daneben", "Estimating the peak power in three steps: round, combine the exponents, compare with the calculator. On the logarithmic axis the right result lies next to the estimate, the wrong prefix is a factor of a thousand off")
def schaetzen(f):
    f.h = 188
    cards = [(8, 138, L("1  Runden", "1  Round"), dec("5.3 µJ → 5 · 10^{-6} J"), "480 fs → 5 · 10^{-13} s"), (158, 84, L("2  Teilen", "2  Divide"), "10^{-6} / 10^{-13}", "= 10^7 W"), (254, 78, L("3  Prüfen", "3  Check"), L("Rechner:", "calculator:"), "11 MW")]
    for i, (x, w, head, a, b) in enumerate(cards):
        f.rect(x, 8, w, 62, "area-accent" if i < 2 else "area-ok", r=9)
        f.text(x + 10, 25, head, "s", b=True, c="accent" if i < 2 else "ok")
        f.text(x + 10, 43, a, "s")
        f.text(x + 10, 60, b, "s", b=i > 0)
        if i:
            f.arrow(x - 11, 39, x - 2, 39, "line", 5)
    x0, per, y = 26, 48, 142
    X = lambda e: x0 + per * (e - 3)
    f.rect(X(6.5), y - 34, per, 34, "area-ok", r=4)
    f.arrow(14, y, 332, y, "axis", 5)
    for e in range(3, 10):
        f.line(X(e), y - 4, X(e), y + 4, "soft")
    for e, s in ((3, "1 kW"), (6, "1 MW"), (9, "1 GW")):
        f.text(X(e), y + 19, s, "x", "middle")
    f.circle(X(7.04), y, 5, "f-ok")
    f.text(X(7), y - 41, L("nah an der Schätzung", "close to the estimate"), "s", "middle", b=True, c="ok")
    f.circle(X(4.04), y, 5, "f-crack")
    f.text(X(4.04), y - 26, "11 kW", "s", "middle", b=True, c="crack")
    f.text(X(4.04), y - 12, L("ps statt fs getippt", "typed ps, not fs"), "x", "middle")
    f.text(332, y + 36, L("Spitzenleistung, logarithmisch", "peak power, logarithmic"), "x", "end")
