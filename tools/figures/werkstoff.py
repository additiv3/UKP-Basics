"""K08 to K11: materials, machine, special processes, metrology."""
import math

from .kit import L, W, dec, figure, gauss, noise


@figure("gefuege", "Drei Gefüge: In Glas sind die Atome ungeordnet, im Einkristall regelmäßig, in Keramik gibt es viele kleine Körner mit Korngrenzen", "Three microstructures: in glass the atoms are disordered, in a single crystal regular, ceramics consist of many small grains with grain boundaries")
def gefuege(f):
    f.h = 156
    s, y = 98, 12
    xs = (10, 121, 232)
    rnd = noise(21)
    # amorphous: jittered positions
    f.rect(xs[0], y, s, s, "glass edge", r=8)
    for i in range(7):
        for j in range(7):
            f.circle(xs[0] + 9 + 13.3 * i + (next(rnd) - 0.5) * 11, y + 9 + 13.3 * j + (next(rnd) - 0.5) * 11, 3, "f-accent")
    # crystal
    f.rect(xs[1], y, s, s, "si edge", r=8)
    for i in range(7):
        for j in range(7):
            f.circle(xs[1] + 9 + 13.3 * i, y + 9 + 13.3 * j, 3, "f-accent")
    # polycrystal: grains around seed points (nearest-seed borders are drawn by hand-placed polygons)
    f.rect(xs[2], y, s, s, "cer edge", r=8)
    c = xs[2]
    grains = [[(0, 0), (40, 0), (46, 30), (22, 44), (0, 34)], [(40, 0), (98, 0), (98, 26), (70, 38), (46, 30)], [(0, 34), (22, 44), (30, 72), (0, 78)], [(22, 44), (46, 30), (70, 38), (66, 66), (30, 72)], [(70, 38), (98, 26), (98, 74), (66, 66)], [(0, 78), (30, 72), (44, 98), (0, 98)], [(30, 72), (66, 66), (98, 74), (98, 98), (44, 98)]]
    for k, g in enumerate(grains):
        gx, gy = sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)
        f.poly([(c + a, y + b) for a, b in g], "line thin", close=True)
        a = math.radians(17 + 53 * k)
        for i in (-1, 0, 1):
            f.line(c + gx - 9 * math.cos(a) - 6 * i * math.sin(a), y + gy - 9 * math.sin(a) + 6 * i * math.cos(a), c + gx + 9 * math.cos(a) - 6 * i * math.sin(a), y + gy + 9 * math.sin(a) + 6 * i * math.cos(a), "accent thin")
    for x, a, b in ((xs[0], L("Glas", "glass"), L("ungeordnet", "disordered")), (xs[1], L("Einkristall", "single crystal"), L("regelmäßig", "regular")), (xs[2], L("Keramik", "ceramic"), L("viele Körner", "many grains"))):
        f.text(x + s / 2, y + s + 19, a, "t", "middle", b=True)
        f.text(x + s / 2, y + s + 34, b, "x", "middle")


@figure("bandluecken", "Bandlücken von Silizium bis Quarzglas als Balken, dazu die Photonenenergien von 1030, 515 und 343 Nanometern", "Band gaps from silicon to fused silica as bars, with the photon energies of 1030, 515 and 343 nanometres")
def bandluecken(f):
    rows = [(L("Silizium", "silicon"), 1.12, "1.12"), ("4H-SiC", 3.23, "3.23"), (L("Galliumnitrid", "gallium nitride"), 3.39, "3.39"), ("COC", 4, L("≈ 4", "≈ 4")), (L("Aluminiumnitrid", "aluminium nitride"), 6.2, "≈ 6.2"), (L("Saphir", "sapphire"), 8.8, "8.8"), (L("Quarzglas", "fused silica"), 9, "≈ 9")]
    x0, per, top, dy = 104, 22.6, 40, 23
    base = top + dy * len(rows) + 2
    f.h = base + 36
    for e, nm in ((1.2, "1030"), (2.41, "515"), (3.61, "343")):
        x = x0 + per * e
        f.line(x, top - 6, x, base, "laser dash")
        f.text(x, top - 11, nm, "x", "middle", b=True, c="laser")
    f.text(x0 + per * 3.61 + 16, top - 11, L("nm: Energie eines Photons", "nm: energy of one photon"), "x", c="laser")
    f.text(8, 14, L("Bandlücke E_g", "band gap E_g"), "t", b=True)
    for i, (name, e, val) in enumerate(rows):
        y = top + dy * i
        f.text(x0 - 8, y + 11, name, "s", "end")
        f.rect(x0, y, per * e, 14, "f-accent", r=3)
        f.text(x0 + per * e + 6, y + 11, dec(val) + (" eV" if e < 8 else ""), "s", b=True, halo=True)
    f.arrow(x0, base, W - 6, base, "axis", 5)
    for e in (0, 2, 4, 6, 8):
        f.text(x0 + per * e, base + 15, str(e), "x", "middle")
    f.text(x0 - 8, base + 15, L("Energie in eV", "energy in eV"), "x", "end")
    f.note(base + 31, L("Balken kürzer als die Linie: ein Photon reicht aus", "bar shorter than the line: one photon is enough"))


@figure("thermospannung", "Entstehung eines Risses in drei Schritten: Die heiße Zone will sich ausdehnen und wird gedrückt, sie entspannt sich im heißen Zustand, beim Abkühlen zieht sie sich zusammen und reißt", "How a crack forms in three steps: the hot zone wants to expand and is compressed, it relaxes while hot, on cooling it contracts and cracks")
def thermospannung(f):
    f.h = 178
    top, cx = 34, 170
    f.rect(12, top, 316, 110, "cer edge", r=4)
    with f.step(1, 1):
        f.focus(cx, 4, top, 24, waist=15)
        f.path(f"M{cx - 46} {top}A46 44 0 0 0 {cx + 46} {top}Z", "f-heat", o=0.8)
        for s in (-1, 1):
            f.arrow(cx + s * 104, top + 24, cx + s * 54, top + 18, "accent", 7)
        f.arrow(cx, top + 88, cx, top + 54, "accent", 7)
        f.text(cx, top + 24, L("heiß", "hot"), "s", "middle", b=True)
        f.text(18, top + 62, L("kalte Umgebung", "cold surroundings"), "s", b=True, c="accent")
        f.text(18, top + 77, L("drückt dagegen", "push back"), "s", c="accent")
        f.text(W / 2, 168, L("Druck: spröde Werkstoffe halten das gut aus", "compression: brittle materials tolerate it well"), "s", "middle", b=True)
    with f.step(2, 2):
        f.path(f"M{cx - 46} {top}A46 44 0 0 0 {cx + 46} {top}Z", "f-heat", o=0.45)
        f.path(f"M{cx - 22} {top - 1}Q{cx} {top - 11} {cx + 22} {top - 1}Z", "f-heat", o=0.7)
        f.text(cx, top + 24, L("weich", "soft"), "s", "middle", b=True)
        f.text(18, top + 72, L("Heißes Material gibt nach,", "Hot material yields,"), "s")
        f.text(18, top + 87, L("die Spannung baut sich ab.", "the stress relaxes."), "s")
        f.text(W / 2, 168, L("Jetzt ist die Zone spannungsfrei, aber heiß", "now the zone is free of stress, but hot"), "s", "middle", b=True)
    with f.step(3, 3):
        f.path(f"M{cx - 46} {top}A46 44 0 0 0 {cx + 46} {top}Z", "area-crack")
        for s in (-1, 1):
            f.arrow(cx + s * 52, top + 16, cx + s * 104, top + 22, "crack", 7)
        f.crack(cx, top, 74, 92, 1)
        f.crack(cx + 1, top + 34, 26, 40, 2)
        f.text(18, top + 72, L("Zone schrumpft,", "zone shrinks,"), "s", b=True, c="crack")
        f.text(18, top + 87, L("wird aber festgehalten", "but is held in place"), "s", c="crack")
        f.text(W / 2, 168, L("Zug beim Abkühlen: hier entstehen die Risse", "tension on cooling: this is where cracks form"), "s", "middle", b=True)


@figure("scanraster", "Zwei Scanspuren aus überlappenden Kreisen: Pulsabstand Delta x gleich v durch f entlang der Spur, Hatch h zwischen den Spuren, Spotdurchmesser 2 w0", "Two scan lines of overlapping circles: pulse spacing delta x equals v over f along the line, hatch h between lines, spot diameter 2 w0")
def scanraster(f):
    f.h = 200
    r, d, x0 = 21, 29, 42
    ys = (62, 114)
    for j, y in enumerate(ys):
        for k in range(8):
            x = x0 + k * d
            f.circle(x, y, r, "area-laser")
            f.circle(x, y, r, "laser thin", o=0.55)
            f.circle(x, y, 2, "f-line")
    with f.anim("sweep", t=3.2, x=7 * d):
        f.circle(x0, ys[0], r, "f-laser", o=0.45)
    f.arrow(22, 20, 96, 20, "laser", 7)
    f.text(104, 24, L("Scanrichtung mit Geschwindigkeit v", "scan direction with speed v"), "s", b=True)
    yb = ys[1] + r + 24
    for x in (x0 + 2 * d, x0 + 3 * d):
        f.line(x, ys[1] + 3, x, yb + 4, "soft dash")
    f.dim(x0 + 2 * d, x0 + 3 * d, yb, "", ticks=4)
    f.text(x0 + 2.5 * d, yb + 18, "Δx = v / f", b=True, a="middle", c="accent")
    xc = x0 + 6 * d
    for x in (xc - r, xc + r):
        f.line(x, ys[1], x, yb + 4, "soft dash")
    f.dim(xc - r, xc + r, yb, "", ticks=4)
    f.text(xc, yb + 18, "2 w_0", b=True, a="middle")
    f.line(x0 + 7 * d + 4, ys[0], 296, ys[0], "soft dash")
    f.line(x0 + 7 * d + 4, ys[1], 296, ys[1], "soft dash")
    f.dimv(288, ys[0], ys[1], "h", b=True, c="accent")
    f.text(306, (ys[0] + ys[1]) / 2 + 4, L("Hatch", "hatch"), "x")
    f.note(195, L("Je kleiner Δx und h gegenüber 2w_0, desto mehr Pulse je Stelle", "the smaller Δx and h compared with 2w_0, the more pulses per spot"))


@figure("scanner", "Ein drehbarer Spiegel lenkt den Strahl um den Winkel theta ab; die F-Theta-Linse legt den Fokus auf eine Ebene, im Abstand x gleich f mal theta", "A rotating mirror deflects the beam by the angle theta; the f-theta lens puts the focus into one plane at the distance x equals f times theta")
def scanner(f):
    f.h = 230
    mx, my, ly, py = 150, 40, 104, 192
    f.poly([(10, my - 9), (mx - 6, my - 9), (mx + 8, my + 9), (10, my + 9)], "beam", close=True)
    f.arrow(16, my, 92, my, "laser")
    f.text(12, my - 16, L("Laser", "laser"), "s", b=True, c="laser")
    for k, (x, c) in enumerate(((mx, "beam"), (mx + 74, "beam"))):
        lx = mx + (x - mx) * 0.72
        f.poly([(mx - 7, my), (mx + 7, my), (lx + 9, ly), (x + 1.4, py), (x - 1.4, py), (lx - 9, ly)], c, close=True)
        f.circle(x, py, 4, "f-laser")
    with f.anim("swing", t=2.4, a="5deg", cx=mx, cy=my):
        f.line(mx - 17, my - 17, mx + 17, my + 17, "line thick")
    f.text(mx + 26, my - 6, L("drehbarer Spiegel", "rotating mirror"), "s", b=True)
    f.lens(mx + 14, ly, 176, 13)
    f.text(mx + 108, ly + 4, L("F-Theta-", "f-theta"), "s", b=True)
    f.text(mx + 108, ly + 19, L("Linse", "lens"), "s", b=True)
    f.line(mx, my + 14, mx, py, "soft dots")
    f.path(f"M{mx} {my + 46}A46 46 0 0 0 {mx + 29} {my + 36}", "line thin")
    f.text(mx + 10, my + 62, "θ", b=True)
    f.path(f"M{mx - 116} {py - 34}Q{mx + 8} {py + 36} {mx + 128} {py - 34}", "crack dash thin")
    f.text(10, py - 58, L("ohne F-Theta: Fokus", "without f-theta: focus"), "x", c="crack")
    f.text(10, py - 45, L("wandert auf einen Bogen", "moves along a curve"), "x", c="crack")
    f.line(20, py, 324, py, "line")
    f.dim(mx, mx + 74, py + 13, "", ticks=4)
    f.text(mx + 37, py + 29, "x = f · θ", b=True, a="middle", c="accent")
    f.dimv(306, ly + 28, py, "f", b=True)


@figure("strahlengang", "Strahlengang einer UKP-Anlage: Laser, Abschwächer aus Lambda-Halbe-Platte und Polarisator, Strahlaufweiter, Strahlformer, Scanner, F-Theta-Linse, Probe", "Beam path of a USP machine: laser, attenuator of half-wave plate and polarizer, beam expander, beam shaper, scanner, f-theta lens, sample")
def strahlengang(f):
    f.h = 236
    y1, y2, xr = 46, 118, 312
    with f.part("laser"):
        f.rect(8, y1 - 22, 70, 44, "box", r=8)
        f.text(43, y1 + 4, L("Laser", "laser"), "s", "middle", b=True)
    f.line(78, y1, 200, y1, "laser")
    f.path(f"M200 {y1}H{xr}V{y2}", "laser thick")
    with f.part("abschwaecher"):
        f.rect(104, y1 - 17, 7, 34, "glass edge", r=2)
        f.rect(124, y1 - 12, 24, 24, "glass edge")
        f.line(124, y1 + 12, 148, y1 - 12, "line thin")
        f.arrow(136, y1 - 2, 136, y1 - 26, "laser thin", 4)
        f.text(126, y1 + 34, L("Abschwächer", "attenuator"), "x", "middle", b=True)
    with f.part("aufweiter"):
        f.poly([(196, y1 - 7), (196, y1 + 7), (240, y1 + 17), (240, y1 - 17)], "beam", close=True)
        f.path(f"M192 {y1 - 11}Q200 {y1} 192 {y1 + 11}H200Q192 {y1} 200 {y1 - 11}Z", "glass edge")
        f.path(f"M238 {y1 - 20}Q250 {y1} 238 {y1 + 20}Q228 {y1} 238 {y1 - 20}Z", "glass edge")
        f.text(218, y1 + 34, L("Aufweiter", "expander"), "x", "middle", b=True)
    f.line(xr - 12, y1 - 12, xr + 12, y1 + 12, "line thick")
    f.line(xr - 12, y2 + 12, xr + 12, y2 - 12, "line thick")
    f.line(xr, y2, 96, y2, "laser thick")
    with f.part("formung"):
        f.rect(216, y2 - 19, 12, 38, "glass edge", r=2)
        for k in range(5):
            f.line(217, y2 - 14 + 7 * k, 227, y2 - 14 + 7 * k, "line thin")
        f.text(222, y2 + 34, L("Strahlformer", "beam shaper"), "x", "middle", b=True)
    with f.part("scanner"):
        f.rect(66, y2 - 24, 60, 48, "box", r=8)
        with f.anim("swing", t=2, a="6deg", cx=96, cy=y2):
            f.line(84, y2 + 12, 108, y2 - 12, "line thick")
        f.text(60, y2 + 4, L("Scanner", "scanner"), "x", "end", b=True)
    with f.part("linse"):
        f.poly([(90, y2 + 8), (102, y2 + 8), (110, y2 + 42), (97, y2 + 84), (95, y2 + 84), (82, y2 + 42)], "beam", close=True)
        f.lens(96, y2 + 42, 58, 8)
        f.text(132, y2 + 62, L("F-Theta-Linse", "f-theta lens"), "x", b=True)
    with f.part("probe"):
        f.rect(46, y2 + 84, 100, 12, "glass edge", r=2)
        f.rect(36, y2 + 96, 120, 10, "si edge", r=2)
        f.text(164, y2 + 98, L("Probe auf dem Tisch", "sample on the stage"), "x", b=True)


@figure("versuchsplan", "Versuchsplan als Würfel in drei Schritten: acht Ecken für die Haupteffekte, ein Mittelpunkt für Krümmung und Streuung, sechs Sternpunkte für quadratische Terme", "Experimental design as a cube in three steps: eight corners for the main effects, a centre point for curvature and scatter, six star points for quadratic terms")
def versuchsplan(f):
    f.h = 214
    ox, oy, a, dx, dy = 104, 164, 100, 44, -34

    def P(i, j, k):
        return ox + a * i + dx * k, oy - a * j + dy * k

    for p, q in [((0, 0, 0), (1, 0, 0)), ((0, 0, 0), (0, 1, 0)), ((1, 0, 0), (1, 1, 0)), ((0, 1, 0), (1, 1, 0)), ((1, 0, 0), (1, 0, 1)), ((1, 1, 0), (1, 1, 1)), ((0, 1, 0), (0, 1, 1)), ((1, 0, 1), (1, 1, 1)), ((0, 1, 1), (1, 1, 1))]:
        f.line(*P(*p), *P(*q), "line thin")
    for p, q in [((0, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 1)), ((0, 0, 1), (0, 1, 1))]:
        f.line(*P(*p), *P(*q), "soft dash")
    with f.step(1):
        for i in (0, 1):
            for j in (0, 1):
                for k in (0, 1):
                    f.circle(*P(i, j, k), 5.5, "f-accent")
    with f.step(2):
        f.circle(*P(0.5, 0.5, 0.5), 7, "f-laser")
    with f.step(3):
        for p in ((-0.34, 0.5, 0.5), (1.34, 0.5, 0.5), (0.5, -0.34, 0.5), (0.5, 1.34, 0.5), (0.5, 0.5, -0.7), (0.5, 0.5, 1.7)):
            f.line(*P(0.5, 0.5, 0.5), *P(*p), "violet dash thin")
            x, y = P(*p)
            f.poly([(x, y - 6), (x + 6, y), (x, y + 6), (x - 6, y)], "f-violet", close=True)
    f.text(ox + a / 2 - 26, oy + 34, "F/F_{th}", "s", "middle", b=True)
    f.arrow(ox - 2, oy + 16, ox + 48, oy + 16, "axis", 5)
    f.text(ox - 22, oy - 86, L("Überlapp O", "overlap O"), "s", "end", b=True)
    f.arrow(ox - 14, oy - 4, ox - 14, oy - 54, "axis", 5)
    f.text(ox + a + 42, oy + 2, L("Hatch h", "hatch h"), "s", b=True)
    f.arrow(ox + a + 12, oy - 2, ox + a + 36, oy - 20, "axis", 5)


@figure("lipss-ausrichtung", "Riffel und Polarisation von oben gesehen: Auf Metallen und Halbleitern liegen die groben Riffel senkrecht zum elektrischen Feld, auf Quarzglas parallel dazu", "Ripples and polarization seen from above: on metals and semiconductors the coarse ripples are perpendicular to the electric field, on fused silica parallel to it")
def lipss_ausrichtung(f):
    f.h = 186
    for cx, vertical, mat, name, sub in ((88, True, "si", L("Metall, Halbleiter", "metal, semiconductor"), L("Riffel senkrecht zu E", "ripples perpendicular to E")), (252, False, "glass", L("Quarzglas", "fused silica"), L("Riffel parallel zu E", "ripples parallel to E"))):
        cy, r = 80, 50
        f.circle(cx, cy, r + 12, f"{mat} edge")
        for k in range(-5, 6):
            u = 9 * k
            h = math.sqrt(max(0, r * r - u * u))
            if h < 6:
                continue
            pts = []
            for i in range(13):
                t = -h + 2 * h * i / 12
                wob = 1.3 * math.sin(t / 7 + k * 1.7)
                pts.append((cx + u + wob, cy + t) if vertical else (cx + t, cy + u + wob))
            f.poly(pts, "line")
        f.text(cx, 160, name, "s", "middle", b=True)
        f.text(cx, 175, sub, "x", "middle")
    for cx in (88, 252):
        f.arrow(cx - 24, 9, cx + 24, 9, "laser", 6, both=True)
        f.text(cx + 32, 13, "E", b=True, c="laser")
    f.dim(88 + 9, 88 + 18, 80, "", cls="accent thin")
    f.leader(88 + 14, 80, 170, 58, "Λ ≈ λ", "t", "middle", b=True, c="accent", dot=False, halo=True)


@figure("sle-ablauf", "Selektives Laserätzen in drei Schritten: Der Fokus schreibt eine Spur ins Glas, das Ätzbad löst die Spur viel schneller als das übrige Glas, zurück bleibt ein Kanal im Volumen", "Selective laser etching in three steps: the focus writes a track into the glass, the etchant dissolves the track much faster than the rest, a channel inside the volume remains")
def sle_ablauf(f):
    f.h = 190
    x, y, w, h = 30, 62, 280, 96
    track = [(x, y + 62), (x + 92, y + 62), (x + 150, y + 36), (x + 214, y + 36)]
    d = "M" + " L".join(f"{a} {b}" for a, b in track)
    with f.step(2, 2):
        f.rect(8, 34, 324, 146, "area-ok", r=12)
        f.text(20, 52, L("Ätzbad (z. B. KOH)", "etchant (e.g. KOH)"), "s", b=True, c="ok")
    f.rect(x, y, w, h, "glass edge", r=5)
    f.text(x + w - 8, y + h - 9, L("Quarzglas", "fused silica"), "s", "end")
    with f.step(1, 1):
        f.path(d, "heat dash")
        ex, ey = track[-1]
        f.focus(ex, 8, ey, 34, waist=2)
        f.circle(ex, ey, 5, "f-laser")
        f.text(ex + 42, 24, L("fs-Fokus", "fs focus"), "s", b=True, c="laser")
        f.leader(x + 46, y + 62, x + 40, y + 24, L("veränderte Spur", "modified track"), "s", "start", dot=False)
        f.text(12, 24, L("Start an der Oberfläche,", "starts at the surface,"), "x")
        f.text(12, 38, L("sonst kommt kein Ätzmittel hin", "otherwise no etchant gets in"), "x")
    with f.step(2, 2):
        f.path(d, "heat dash")
        f.path(f"M{x} {y + 56}H{x + 78}V{y + 68}H{x}Z", "hole edge")
        with f.anim("flow", t=1.2):
            f.line(x - 14, y + 62, x + 74, y + 62, "ok thin")
        f.text(x + 64, y + 86, L("ätzt der Spur nach", "etching follows the track"), "s", b=True)
    with f.step(3, 3):
        pts = [(x - 1, y + 55), (x + 90, y + 55), (x + 148, y + 29), (x + 216, y + 29), (x + 222, y + 36), (x + 216, y + 43), (x + 152, y + 43), (x + 94, y + 69), (x - 1, y + 69)]
        f.poly(pts, "hole edge", close=True)
        f.text(W / 2, 34, L("Kanal im Volumen, Oberfläche unverletzt", "channel inside the volume, surface intact"), "s", "middle", b=True)
        f.text(x + 10, y + 88, L("am Eingang etwas weiter", "slightly wider at the entrance"), "x")


@figure("bessel-axicon", "Ein Axicon knickt den Strahl kegelförmig nach innen; wo sich die Teile überlagern, entsteht eine lange schmale Fokuslinie mit Ringen", "An axicon bends the beam inwards like a cone; where the parts overlap, a long narrow focal line with rings forms")
def bessel_axicon(f):
    f.h = 206
    cx, top, r, tip, end = 104, 14, 48, 62, 186
    f.poly([(cx - r, 4), (cx + r, 4), (cx + r, 40), (cx, tip), (cx - r, 40)], "beam", close=True)
    f.poly([(cx - r, 40), (cx + 0, tip), (cx + r, 40), (cx, end)], "beam", close=True)
    f.poly([(cx - r - 8, 30), (cx + r + 8, 30), (cx + r + 8, 38), (cx, tip), (cx - r - 8, 38)], "glass edge", close=True)
    f.text(6, 24, L("Axicon", "axicon"), "s", b=True)
    for s in (-1, 1):
        f.line(cx + s * r, 40, cx, end, "laser thin")
    f.line(cx, tip + 4, cx, end - 6, "laser thick")
    f.dimv(cx - 36, tip, end, "L", right=False, b=True)
    f.path(f"M{cx} {end - 44}A44 44 0 0 1 {cx + 13.6} {end - 41.8}", "line thin")
    f.text(cx + 18, end - 46, "θ", b=True)
    f.arrow(cx, 10, cx + r, 10, "line", 5)
    f.text(cx + r + 8, 15, "w_{in}", "s", b=True)
    qx, qy = 258, 100
    for rad, o in ((9, 1), (20, 0.62), (30, 0.42), (40, 0.3), (50, 0.2)):
        f.circle(qx, qy, rad, "laser" if rad > 9 else "f-laser", o=o)
    f.path(f"M{cx + 4} 124L{qx - 56} {qy + 4}", "leader")
    f.text(qx, 32, L("Querschnitt", "cross-section"), "s", "middle", b=True)
    f.text(qx, 172, L("schmaler Kern, aber viel", "narrow core, but much"), "x", "middle")
    f.text(qx, 186, L("Energie in den Ringen", "energy in the rings"), "x", "middle")


@figure("glas-typen", "Drei Veränderungen im Glas mit steigender Intensität: glatte Indexänderung, doppelbrechende Nanogitter, Hohlräume", "Three modifications in glass with increasing intensity: smooth index change, birefringent nanogratings, voids")
def glas_typen(f):
    f.h = 184
    w, y, h = 100, 12, 92
    xs = (10, 120, 230)
    for x in xs:
        f.rect(x, y, w, h, "glass edge", r=6)
    x = xs[0]
    f.raw('<defs><radialGradient id="gt-g"><stop offset="0" stop-color="var(--fig-accent)" stop-opacity=".85"/><stop offset="1" stop-color="var(--fig-accent)" stop-opacity="0"/></radialGradient></defs>')
    f.ellipse(x + 50, y + 46, 17, 34, "plain", fill="url(#gt-g)")
    x = xs[1]
    f.ellipse(x + 50, y + 46, 20, 35, "area-violet")
    for k in range(-3, 4):
        hh = 34 * math.sqrt(1 - (k / 3.7) ** 2)
        f.line(x + 50 + 5.4 * k, y + 46 - hh, x + 50 + 5.4 * k, y + 46 + hh, "violet thin")
    x = xs[2]
    f.ellipse(x + 50, y + 46, 20, 27, "area-crack")
    f.ellipse(x + 50, y + 42, 10, 14, "hole")
    f.ellipse(x + 50, y + 42, 10, 14, "crack")
    for a in (35, 145, 215, 325):
        f.crack(x + 50 + 14 * math.cos(math.radians(a)), y + 42 + 18 * math.sin(math.radians(a)), 14, a, 1, "crack thin")
    for x, t1, t2, t3 in ((xs[0], L("Typ I", "type I"), L("Index etwas höher", "index slightly higher"), L("Wellenleiter", "waveguide")), (xs[1], L("Typ II", "type II"), L("Nanogitter", "nanograting"), L("ätzt schneller (SLE)", "etches faster (SLE)")), (xs[2], L("Typ III", "type III"), L("Hohlraum", "void"), L("Speicher, Markierung", "storage, marking"))):
        f.text(x + 50, y + h + 18, t1, "t", "middle", b=True)
        f.text(x + 50, y + h + 33, t2, "x", "middle")
        f.text(x + 50, y + h + 47, t3, "x", "middle")
    f.arrow(14, 162, 326, 162, "laser", 6)
    f.text(W / 2, 178, L("Intensität steigt", "intensity increases"), "s", "middle", b=True, c="laser")


@figure("autokorrelator", "Aufbau eines Autokorrelators: Strahlteiler, feste und verschiebbare Strecke, Linse, Kristall zur Frequenzverdopplung und Detektor", "Setup of an autocorrelator: beam splitter, fixed and movable arm, lens, frequency-doubling crystal and detector")
def autokorrelator(f):
    f.h = 218
    bx, by = 104, 104
    f.arrow(8, by, 66, by, "laser")
    f.text(8, by - 10, L("Puls", "pulse"), "s", b=True, c="laser")
    f.line(60, by, 250, by, "laser")
    f.line(bx, 36, bx, by, "laser")
    f.line(bx, by, bx, 152, "laser")
    with f.part("teiler"):
        f.line(bx - 15, by + 15, bx + 15, by - 15, "accent thick")
        f.text(bx - 14, by + 32, L("Strahlteiler", "beam splitter"), "x", "end", b=True)
    with f.part("fest"):
        f.rect(bx - 18, 26, 36, 8, "si edge")
        f.text(bx, 18, L("fester Spiegel", "fixed mirror"), "x", "middle", b=True)
    with f.part("schlitten"):
        with f.anim("shuttle", t=2.6, x=24):
            f.rect(250, by - 18, 8, 36, "si edge")
        f.arrow(238, by - 32, 290, by - 32, "line", 5, both=True)
        f.text(264, by - 40, L("Spiegel auf Schlitten", "mirror on a stage"), "x", "middle", b=True)
        f.text(292, by + 4, L("Weg Δs", "path Δs"), "x")
    with f.part("kristall"):
        f.lens(bx, 146, 40, 6)
        f.poly([(bx - 8, 146), (bx + 8, 146), (bx + 1, 168), (bx - 1, 168)], "beam", close=True)
        f.rect(bx - 16, 166, 32, 12, "lowk edge", r=2)
        f.text(bx + 26, 175, L("Kristall: verdoppelt die Frequenz", "crystal: doubles the frequency"), "x", b=True)
    with f.part("detektor"):
        f.line(bx, 178, bx, 198, "accent")
        f.path(f"M{bx - 12} 198H{bx + 12}V204A12 10 0 0 1 {bx - 12} 204Z", "card edge")
        f.text(bx + 26, 206, L("Detektor", "detector"), "x", b=True)


@figure("messunsicherheit", "Messwerte streuen glockenförmig um den Mittelwert: Zwischen minus u und plus u liegen 68 Prozent, zwischen minus 2u und plus 2u 95 Prozent", "Measured values scatter in a bell curve around the mean: 68 percent lie between minus u and plus u, 95 percent between minus 2u and plus 2u")
def messunsicherheit(f):
    f.h = 188
    cx, base, u, hh = 170, 132, 42, 104

    def y(x):
        return base - hh * gauss((x - cx) / u)

    def area(k, cls, **kw):
        xs = [cx - k * u + 2 * k * u * i / 40 for i in range(41)]
        f.poly([(cx - k * u, base)] + [(x, y(x)) for x in xs] + [(cx + k * u, base)], cls, close=True, **kw)

    area(2, "area-accent")
    area(1, "area-accent")
    f.curve(lambda x: (x, y(x)), cx - 3.6 * u, cx + 3.6 * u, "accent")
    f.arrow(16, base, 326, base, "axis", 5)
    f.line(cx, base, cx, y(cx), "line dash thin")
    f.text(cx, 18, L("Mittelwert", "mean"), "s", "middle", b=True)
    f.text(cx, base - 34, "68 %", "t", "middle", b=True, halo=True)
    f.dim(cx - u, cx + u, base + 14, "", ticks=4)
    f.text(cx + u + 8, base + 18, "± u", "s", b=True)
    f.dim(cx - 2 * u, cx + 2 * u, base + 32, "", ticks=4)
    f.text(cx + 2 * u + 8, base + 36, L("± 2u: 95 %", "± 2u: 95 %"), "s", b=True)
    f.text(14, 40, L("Häufigkeit", "frequency"), "x")
    f.note(184, L("Angabe im Paper: Wert ± U mit U = 2u (k = 2)", "in a paper: value ± U with U = 2u (k = 2)"))


@figure("rauheit", "Rauheitsprofil mit Mittellinie: Ra ist der mittlere Abstand zur Mittellinie, Rz der Abstand vom höchsten Gipfel zum tiefsten Tal eines Abschnitts", "Roughness profile with mean line: Ra is the mean distance to the mean line, Rz the distance from the highest peak to the deepest valley of a section")
def rauheit(f):
    f.h = 186
    x0, x1, m = 16, 252, 78

    def z(x):
        t = (x - x0) / (x1 - x0)
        return 17 * math.sin(23 * t) + 11 * math.sin(51 * t + 1.1) + 7 * math.sin(97 * t + 0.4)

    xs = [x0 + (x1 - x0) * k / 236 for k in range(237)]
    mean = sum(z(x) for x in xs) / len(xs)
    v = [z(x) - mean for x in xs]
    ra = sum(abs(a) for a in v) / len(v)
    f.poly([(x0, m)] + [(x, m - a) for x, a in zip(xs, v)] + [(x1, m)], "area-accent", close=True)
    f.line(x0 - 6, m, x1 + 6, m, "line dash thin")
    f.poly([(x, m - a) for x, a in zip(xs, v)], "accent")
    f.line(x0, m - ra, x1, m - ra, "heat dash thin")
    f.line(x0, m + ra, x1, m + ra, "heat dash thin")
    f.text(x1 + 8, m - ra + 1, "+Ra", "s", b=True, c="heat")
    f.text(x1 + 8, m + ra + 9, "−Ra", "s", b=True, c="heat")
    hi, lo = max(v), min(v)
    f.line(x0, m - hi, 300, m - hi, "soft dots")
    f.line(x0, m - lo, 300, m - lo, "soft dots")
    f.dimv(300, m - hi, m - lo, "Rz", b=True)
    f.text(x0, 18, L("Profil aus einem Linienschnitt", "profile from a line scan"), "s", b=True)
    f.text(x0, 152, L("Ra: mittlerer Abstand zur Mittellinie", "Ra: mean distance to the mean line"), "x")
    f.text(x0, 166, L("Rz: Gipfel bis Tal, gemittelt über Teilstrecken", "Rz: peak to valley, averaged over sections"), "x")
    f.text(x0, 180, L("Sa: wie Ra, aber über eine ganze Fläche", "Sa: like Ra, but over an entire area"), "x")


@figure("schwellentest", "Zwei Prüfmuster: Bei 1-on-1 bekommt jede Stelle genau einen Puls, bei S-on-1 viele Pulse; mit vielen Pulsen sinkt die Schwelle", "Two test patterns: in 1-on-1 every site gets exactly one pulse, in S-on-1 many pulses; with many pulses the threshold drops")
def schwellentest(f):
    f.h = 176
    for x, title, many in ((12, "1-on-1", False), (178, "S-on-1", True)):
        f.text(x + 75, 18, title, "t", "middle", b=True)
        f.rect(x, 28, 150, 92, "glass edge", r=6)
        for i in range(5):
            for j in range(3):
                cx, cy = x + 19 + 28 * i, 46 + 28 * j
                e = i + 1
                r = max(0, (e - (1.2 if many else 2.4))) * 2.5
                f.circle(cx, cy, 9.5, "soft thin")
                if r > 0:
                    f.circle(cx, cy, min(9.5, r + 1.5), "f-laser")
                else:
                    f.circle(cx, cy, 1.4, "f-line")
        f.arrow(x + 8, 130, x + 142, 130, "axis", 5)
        f.text(x + 75, 145, L("Pulsenergie steigt", "pulse energy increases"), "x", "middle")
        f.text(x + 75, 164, L("viele Pulse je Stelle", "many pulses per site") if many else L("ein Puls je Stelle", "one pulse per site"), "s", "middle", b=True)


@figure("messerschneide", "Messerschneide: Eine Kante schiebt sich durch den Strahl, die gemessene Leistung fällt in einer S-Kurve; der Abstand zwischen 90 und 10 Prozent ist 1,28 mal w", "Knife edge: an edge moves through the beam, the measured power drops in an S curve; the distance between 90 and 10 percent is 1.28 times w")
def messerschneide(f):
    f.h = 188
    cx = 74
    f.poly([(cx - 26, 8), (cx + 26, 8), (cx + 26, 132), (cx - 26, 132)], "beam", close=True)
    f.line(cx, 10, cx, 130, "laser dash")
    with f.anim("shuttle", t=2.6, x=44):
        f.poly([(cx - 66, 74), (cx - 12, 80), (cx - 66, 86)], "si edge", close=True)
    f.arrow(cx - 60, 100, cx - 26, 100, "line", 5)
    f.text(10, 62, L("Klinge", "blade"), "s", b=True)
    f.path(f"M{cx - 32} 134H{cx + 32}V144A32 14 0 0 1 {cx - 32} 144Z", "card edge")
    f.text(cx, 176, L("Leistungsmesser", "power meter"), "x", "middle")
    x0, y0, x1, s = 158, 150, 332, 26
    f.axes(x0, y0, x1, 14, L("Weg der Klinge x", "blade position x"), L("Leistung", "power"))
    xm, h = 238, 108

    def y(u):
        return y0 - h * 0.5 * math.erfc(math.sqrt(2) * u)

    f.curve(lambda u: (xm + s * u, y(u)), -3.1, 3.1, "accent")
    a = 0.6408
    for u, lab in ((-a, "90 %"), (a, "10 %")):
        f.line(x0, y(u), xm + s * u, y(u), "soft dash")
        f.line(xm + s * u, y(u), xm + s * u, y0, "soft dash")
        f.circle(xm + s * u, y(u), 4, "f-laser")
        f.text(x0 - 4, y(u) + 4, lab, "x", "end")
    f.line(xm + 52, 66, xm + 8, 92, "leader")
    f.text(334, 46, dec("Δx = 1.28 · w"), "s", "end", b=True, c="accent")
    f.text(334, 60, L("von 90 bis 10 %", "from 90 to 10 %"), "x", "end")


@figure("fluenzfehler", "Fehlerfortpflanzung: 3 Prozent Fehler der Pulsenergie zählen einfach, 5 Prozent Fehler des Strahlradius doppelt; zusammen gut 10 Prozent bei der Fluenz", "Error propagation: a 3 percent error of the pulse energy counts once, a 5 percent error of the beam radius twice; together just over 10 percent for the fluence")
def fluenzfehler(f):
    f.h = 150
    ox, oy, k = 60, 118, 17
    f.line(ox, oy, ox + 10 * k, oy, "laser thick")
    f.line(ox + 10 * k, oy, ox + 10 * k, oy - 3 * k, "accent thick")
    f.line(ox, oy, ox + 10 * k, oy - 3 * k, "line thick")
    f.path(f"M{ox + 10 * k - 9} {oy}v-9h9", "soft")
    f.text(ox + 5 * k, oy + 18, L("Strahlradius: 2 × 5 % = 10 %", "beam radius: 2 × 5 % = 10 %"), "s", "middle", b=True, c="laser")
    f.text(ox + 10 * k + 9, oy - 26, L("Energie:", "energy:"), "s", b=True, c="accent")
    f.text(ox + 10 * k + 9, oy - 11, "3 %", "s", b=True, c="accent")
    f.text(ox + 3.4 * k, oy - 42, L("Fluenz: 10,4 %", "fluence: 10.4 %"), "t", "middle", b=True)
    f.text(12, 18, L("Fehler addieren sich wie Seiten eines rechten Winkels:", "errors add like the sides of a right angle:"), "x")
    f.text(12, 32, L("Der größte bestimmt fast allein das Ergebnis.", "the largest one determines the result almost alone."), "x")


@figure("absorptionsregime", "Drei Absorptionsfälle nebeneinander: Silizium braucht bei 1030 Nanometern ein Photon und absorbiert schwach im ganzen Strahl, Siliziumkarbid bei 515 Nanometern zwei Photonen nahe am Fokus, Quarzglas bei 1030 Nanometern acht Photonen nur im Fokus", "Three absorption cases side by side: silicon needs one photon at 1030 nanometres and absorbs weakly along the whole beam, silicon carbide two photons at 515 nanometres near the focus, fused silica eight photons at 1030 nanometres only in the focus")
def absorptionsregime(f):
    f.h = 268
    base, per, top = 142, 10, 188  # valence band, units per eV, surface of the sample
    cols = [(60, L("Silizium", "silicon"), "1030 nm", 1.12, 1.2, 1, "si edge", (L("schwach, aber", "weak, but along"), L("im ganzen Strahl", "the whole beam"))),
            (170, "4H-SiC", "515 nm", 3.23, 2.41, 2, "cer edge", (L("nahe am", "close to"), L("Fokus", "the focus"))),
            (280, L("Quarzglas", "fused silica"), "1030 nm", 9, 1.2, 8, "glass edge", (L("nur im Fokus,", "only in the focus,"), L("auch im Volumen", "also in the bulk")))]
    for cx, name, lam, eg, hv, n, mat, cap in cols:
        f.text(cx, 14, name, "s", "middle", b=True)
        f.text(cx, 28, lam, "x", "middle", c="laser")
        f.rect(cx - 40, base, 80, 9, "area-accent", r=2)
        f.rect(cx - 40, base - per * eg - 9, 80, 9, "area-accent", r=2)
        for k in range(n):
            f.arrow(cx, base - k * per * hv, cx, base - (k + 1) * per * hv + 0.5, "laser", 4)
        if eg > 2:
            f.arrow(cx - 30, base - 1, cx - 30, base - per * eg + 1, "line thin", 4, both=True)
            f.text(cx - 25, base - per * eg / 2 + 4, "E_g", "s")
        f.text(cx, base + 25, L(f"{n} Photon" + ("en" if n > 1 else ""), f"{n} photon" + ("s" if n > 1 else "")), "s", "middle", b=True, c="laser")
        f.rect(cx - 48, top, 96, 46, mat, r=4)
        if n == 1:
            f.focus(cx, 172, top + 2, 13, y1=top + 45, waist=3)
            f.poly([(cx - 3, top + 1), (cx + 3, top + 1), (cx + 11, top + 45), (cx - 11, top + 45)], "f-heat", close=True, o=0.4)
        elif n == 2:
            f.focus(cx, 172, top + 2, 13, y1=top + 45, waist=3)
            f.ellipse(cx, top + 8, 7, 8, "f-heat", o=0.85)
        else:
            f.focus(cx, 172, top + 25, 17, y1=top + 45, waist=2.5)
            f.ellipse(cx, top + 25, 3.4, 7.5, "f-heat")
        f.lines(cx, top + 62, cap, "x", "middle", 13)


@figure("prozessstrategie", "Vier Werkstoffeigenschaften und was sie für den Prozess bedeuten: transparent, absorbierend, spröde, gute Wärmeleitung", "Four material properties and what they mean for the process: transparent, absorbing, brittle, good heat conduction")
def prozessstrategie(f):
    f.h = 232
    w, h = 158, 106
    cards = [(8, 8, L("transparent", "transparent"), L("Der Fokus entscheidet,", "The focus decides,"), L("auch im Volumen", "also inside the bulk")),
             (174, 8, L("absorbierend", "absorbing"), L("Energie an der Oberfläche:", "Energy at the surface:"), L("auf Schmelze achten", "watch out for melt")),
             (8, 120, L("spröde", "brittle"), L("Schicht für Schicht,", "Layer by layer,"), L("Abkühlzeit einplanen", "allow time to cool")),
             (174, 120, L("leitet Wärme gut", "conducts heat well"), L("Wärme fließt schnell ab,", "Heat drains quickly,"), L("höhere Raten eher möglich", "higher rates more likely"))]
    for i, (x, y, name, a, b) in enumerate(cards):
        f.rect(x, y, w, h, "card", r=10)
        cx, t = x + w / 2, y + 36
        f.rect(x + 14, t, w - 28, 34, ("glass edge", "si edge", "cer edge", "cu")[i], r=3)
        if i == 0:
            f.focus(cx, y + 22, t + 18, 15, y1=t + 34, waist=2.4)
            f.ellipse(cx, t + 18, 3, 6, "f-heat")
        elif i == 1:
            f.focus(cx, y + 22, t, 12, waist=7)
            f.crater(cx, t, 22, 12)
            f.path(f"M{cx - 11} {t}q-4 -6 -8 0zM{cx + 11} {t}q4 -6 8 0z", "f-heat")
        elif i == 2:
            for k in range(3):
                f.rect(cx - 30 + 6 * k, t + 6 * k - 1, 60 - 12 * k, 7, "hole")
            f.poly([(cx - 30, t), (cx - 30, t + 6), (cx - 24, t + 6), (cx - 24, t + 12), (cx - 18, t + 12), (cx - 18, t + 18), (cx + 18, t + 18), (cx + 18, t + 12), (cx + 24, t + 12), (cx + 24, t + 6), (cx + 30, t + 6), (cx + 30, t)], "line")
        else:
            f.circle(cx, t + 3, 5, "f-heat")
            for a0 in (25, 65, 115, 155):
                r = math.radians(a0)
                f.arrow(cx + 9 * math.cos(r), t + 3 + 9 * math.sin(r), cx + 25 * math.cos(r), t + 3 + 25 * math.sin(r), "heat", 5)
        f.text(x + 14, y + 17, name, "t", b=True)
        f.text(x + 14, y + 85, a, "x")
        f.text(x + 14, y + 98, b, "x")


@figure("coc-abkuehlen", "Temperatur an einer Stelle der COC-Probe über der Zeit: Bei schnellen Sprüngen zwischen den Linien steigt sie über die Erweichung, die Oberfläche verschmilzt. Bei langsamen Sprüngen kühlt die Stelle dazwischen ab und bleibt sauber", "Temperature at one spot of the COC sample over time: with fast jumps between the lines it climbs above the softening point and the surface melts. With slow jumps the spot cools down in between and stays clean")
def coc_abkuehlen(f):
    f.h = 262
    x0, x1 = 14, 208
    for base, gap, head, col, cap in ((102, 20, L("Schnelle Sprünge: 1000 mm/s", "Fast jumps: 1000 mm/s"), "heat", L("verschmolzen", "melted")), (228, 62, L("Langsame Sprünge: 100 mm/s", "Slow jumps: 100 mm/s"), "accent", L("sauber abgetragen", "clean removal"))):
        f.text(x0, base - 80, head, "s", b=True)
        soft = base - 40
        f.line(x0, soft, x1, soft, "crack dash")
        f.text(x1 + 4, soft + 4, L("wird weich", "softens"), "x", c="crack")
        # temperature: every line adds four pulses, exponential cooling in between
        pts, temp, t = [(x0, base)], 0.0, x0
        fire = {round(x0 + 6 + p * gap + 4 * k, 1) for p in range(9) for k in range(4) if x0 + 6 + p * gap + 4 * k < x1 - 6}
        while t < x1 - 1:
            t += 0.5
            temp *= math.exp(-0.5 / 22)
            if round(t, 1) in fire:
                pts.append((t, base - temp))
                temp += 9
            pts.append((t, base - temp))
        f.poly(pts, col)
        f.arrow(x0, base, x1 + 6, base, "axis", 5)
        f.arrow(x0, base, x0, base - 70, "axis", 5)
        p = 0
        while x0 + 6 + p * gap + 12 < x1:
            f.rect(x0 + 6 + p * gap, base + 3, 13, 4, "f-laser", r=2)
            p += 1
        f.text(x0 + 6, base + 19, L("Linie für Linie", "line by line"), "x", c="laser")
        # cross-section of the field afterwards
        X, Y = 224, base - 26
        f.rect(X, Y, 106, 40, "poly edge", r=3)
        if col == "heat":
            f.path(f"M{X + 14} {Y - 1}c6 -9 12 -5 15 2c4 12 12 13 18 8s10 -4 15 2 13 2 17 -8c3 -8 9 -10 14 -3z", "hole")
            f.path(f"M{X + 12} {Y}c6 -9 14 -6 17 1c4 12 12 13 18 8s10 -4 15 2 13 2 17 -8c3 -8 9 -10 15 -3", "heat thick")
        else:
            f.path(f"M{X + 16} {Y - 1}l6 18h62l6 -18z", "hole")
            f.path(f"M{X + 16} {Y}l6 17h62l6 -17", "line")
        f.text(X + 53, Y + 55, cap, "s", "middle", b=True, c="crack" if col == "heat" else "ok")
    f.text(x0 + 6, 38, L("Temperatur", "temperature"), "x")
