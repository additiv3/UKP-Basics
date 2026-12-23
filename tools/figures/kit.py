"""Drawing kit for the lesson figures: SVG primitives, text with real indices, layout check, registry.

A figure is a function that draws into a Fig:

    @figure("name", "deutscher Alternativtext", "English alt text")
    def name(f):
        f.h = 200
        f.text(20, 30, L("Schwelle F_th", "threshold F_th"))

Conventions
  - 340 units wide: one unit is about one CSS pixel on an iPhone, so text sizes are what you see.
  - Colours only through classes (src/styles/figures.css), never as values, so figures follow light/dark mode.
  - Materials always wear the same colour: si, cu, glass, poly, core, solder, mold, lowk, cer, tape.
  - with f.step(2): ...      appears from step 2 on   (block field "schritte")
    with f.step(2, 3): ...   only visible in steps 2 to 3
    with f.part("kern"): ... can be tapped            (block field "teile")
    with f.anim("flow"): ... moves, see .fa-* in figures.css; the still image must make sense, too
"""
import math
import re
from contextlib import contextmanager

W = 340
LANG = "de"
FIGURES = {}


def L(de, en):
    """Text in the language that is being generated."""
    return en if LANG == "en" else de


def dec(s):
    """German decimal comma in the German figure: dec('0.5')."""
    return s if LANG == "en" else s.replace(".", ",")


def figure(name, de, en):
    def register(fn):
        if name in FIGURES:
            raise ValueError(f"figure {name} defined twice")
        FIGURES[name] = (fn, de, en)
        return fn

    return register


# ---------------------------------------------------------------- text metrics (Helvetica, close to SF Pro / Segoe UI)

_W = {" ": 278, "!": 278, "%": 889, "&": 667, "'": 191, "(": 333, ")": 333, "+": 584, ",": 278, "-": 333, ".": 278, "/": 278, ":": 278, ";": 278, "<": 584, "=": 584, ">": 584,
      "A": 667, "B": 667, "C": 722, "D": 722, "E": 667, "F": 611, "G": 778, "H": 722, "I": 278, "J": 500, "K": 667, "L": 556, "M": 833, "N": 722, "O": 778, "P": 667, "Q": 778, "R": 722, "S": 667, "T": 611,
      "U": 722, "V": 667, "W": 944, "X": 667, "Y": 667, "Z": 611, "c": 500, "f": 278, "i": 222, "j": 222, "k": 500, "l": 222, "m": 833, "r": 333, "s": 500, "t": 278, "v": 500, "w": 722, "x": 500, "y": 500, "z": 500,
      "Ä": 667, "Ö": 778, "Ü": 722, "·": 278, "→": 900, "←": 900, "↔": 900, "—": 1000, "≥": 549, "≤": 549, "≈": 549, "²": 333, "³": 333, "°": 400, "„": 333, "“": 333, "”": 333, "’": 222, "…": 1000}

_TOKEN = re.compile(r"([_^])(?:\{([^}]*)\}|(\S))")


def runs(s):
    """'F_th' is F + index 't' only; write 'F_{th}'. Returns [(text, 0 | -1 | 1)] for baseline, index, exponent."""
    out, last = [], 0
    for m in _TOKEN.finditer(s):
        if m.start() > last:
            out.append((s[last:m.start()], 0))
        out.append((m.group(2) if m.group(2) is not None else m.group(3), -1 if m.group(1) == "_" else 1))
        last = m.end()
    if last < len(s):
        out.append((s[last:], 0))
    return out


def width(s, size=13, bold=False):
    total = sum(_W.get(c, 556) * (0.72 if lvl else 1) for t, lvl in runs(s) for c in t)
    return total / 1000 * size * (1.06 if bold else 1.0)


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


SIZES = {"l": 17, "t": 13, "s": 12, "x": 11}


class Fig:
    def __init__(self, name):
        self.name = name
        self.h = 200
        self.parts = []
        self.boxes = []  # text boxes for the layout check: (x0, y0, x1, y1, text, first step, last step)
        self.steps = 1
        self.part_ids = []
        self._step = (1, 99)
        self._off = (0.0, 0.0)

    # -- raw output and groups
    def raw(self, s):
        self.parts.append(s)

    @contextmanager
    def group(self, attrs):
        self.raw(f"<g {attrs}>")
        yield
        self.raw("</g>")

    @contextmanager
    def step(self, a, b=None):
        old, self._step = self._step, (a, b or 99)
        self.steps = max(self.steps, a, b or 0)
        with self.group(f'data-s="{a}{f"-{b}" if b else ""}"'):
            yield
        self._step = old

    @contextmanager
    def part(self, pid):
        if pid not in self.part_ids:
            self.part_ids.append(pid)
        with self.group(f'data-p="{pid}"'):
            yield

    @contextmanager
    def anim(self, kind, **v):
        """CSS animation .fa-<kind>; v sets its variables, e.g. t=2 (s), d=.5 (delay, s), x/y (px), n (step of a series)."""
        style = ";".join(f"--{k}:{_unit(k, x)}" for k, x in v.items())
        with self.group(f'class="fa fa-{kind}"' + (f' style="{style}"' if style else "")):
            yield

    @contextmanager
    def shift(self, dx, dy=0):
        ox, oy = self._off
        self._off = (ox + dx, oy + dy)
        with self.group(f'transform="translate({_n(dx)} {_n(dy)})"'):
            yield
        self._off = (ox, oy)

    # -- shapes
    def _el(self, tag, cls, geo, o=None, **kw):
        attrs = " ".join(f'{k.replace("_", "-")}="{_n(v)}"' for k, v in {**geo, **kw}.items() if v is not None)
        self.raw(f'<{tag} class="{" ".join("fg-" + c for c in cls.split())}" {attrs}{f""" opacity="{o}" """.rstrip() if o is not None else ""}/>')

    def rect(self, x, y, w, h, cls="line", r=None, **kw):
        self._el("rect", cls, dict(x=x, y=y, width=w, height=h, rx=r), **kw)

    def line(self, x1, y1, x2, y2, cls="line", **kw):
        self._el("line", cls, dict(x1=x1, y1=y1, x2=x2, y2=y2), **kw)

    def circle(self, x, y, r, cls="line", **kw):
        self._el("circle", cls, dict(cx=x, cy=y, r=r), **kw)

    def ellipse(self, x, y, rx, ry, cls="line", **kw):
        self._el("ellipse", cls, dict(cx=x, cy=y, rx=rx, ry=ry), **kw)

    def path(self, d, cls="line", **kw):
        self._el("path", cls, dict(d=d), **kw)

    def poly(self, pts, cls="line", close=False, **kw):
        d = "M" + " L".join(f"{_n(x)} {_n(y)}" for x, y in pts) + ("Z" if close else "")
        self.path(d, cls, **kw)

    def curve(self, fn, a, b, cls="accent", n=90, **kw):
        """Polyline of fn(t) -> (x, y) for t in [a, b]."""
        self.poly([fn(a + (b - a) * k / n) for k in range(n + 1)], cls, **kw)

    def arrow(self, x1, y1, x2, y2, cls="line", head=6, both=False):
        def tip(x, y, a):
            return f"M{_n(x - head * math.cos(a - 0.5))} {_n(y - head * math.sin(a - 0.5))}L{_n(x)} {_n(y)}L{_n(x - head * math.cos(a + 0.5))} {_n(y - head * math.sin(a + 0.5))}"

        a = math.atan2(y2 - y1, x2 - x1)
        self.path(f"M{_n(x1)} {_n(y1)}L{_n(x2)} {_n(y2)}" + tip(x2, y2, a) + (tip(x1, y1, a + math.pi) if both else ""), cls)

    # -- text
    def text(self, x, y, s, cls="t", a="start", b=False, c=None, check=True, halo=False):
        """cls: l (17 px), t (13 px), s (12 px, muted), x (11 px, muted). c: colour name of a mark this text belongs to. b: bold."""
        size = SIZES[cls]
        w = width(s, size, b)
        x0 = x - (w / 2 if a == "middle" else w if a == "end" else 0)
        ox, oy = self._off
        if check:
            self.boxes.append((x0 + ox, y + oy - 0.72 * size, x0 + ox + w, y + oy + 0.2 * size, s, *self._step))
        names = [f"fg-{cls}"] + (["fg-b"] if b else []) + ([f"fg-c-{c}"] if c else []) + (["fg-halo"] if halo else [])
        anchor = "" if a == "start" else f' text-anchor="{a}"'
        out, lvl = [], 0
        for t, k in runs(s):
            if k == lvl == 0:
                out.append(esc(t))
                continue
            shift = {0: 0.0, -1: 0.24, 1: -0.38}
            dy = (shift[k] - shift[lvl]) * size
            fs = f' font-size="{_n(size * 0.72)}"' if k else ""
            out.append(f'<tspan dy="{_n(dy)}"{fs}>{esc(t)}</tspan>')
            lvl = k
        self.raw(f'<text class="{" ".join(names)}" x="{_n(x)}" y="{_n(y)}"{anchor}>{"".join(out)}</text>')
        return w

    def lines(self, x, y, rows, cls="s", a="start", dy=None, **kw):
        for i, s in enumerate(rows):
            self.text(x, y + i * (dy or SIZES[cls] + 3), s, cls, a, **kw)

    def pill(self, x, y, s, c="accent", a="start", cls="x"):
        """Rounded chip with text; (x, y) is the text baseline position."""
        w = width(s, SIZES[cls], True) + 14
        x0 = x - (w / 2 if a == "middle" else w if a == "end" else 0)
        self.rect(x0, y - 11.5, w, 16, f"pill-{c}", r=8)
        self.text(x0 + w / 2, y, s, cls, "middle", b=True, c=c)

    def note(self, y, s, a="middle"):
        """Footnote such as 'schematic, not to scale'."""
        self.text({"middle": W / 2, "start": 12, "end": W - 12}[a], y, s, "x", a)

    # -- composites
    def dim(self, x1, x2, y, s, cls="line thin", above=True, tcls="t", ticks=0, **kw):
        """Horizontal dimension with arrows at both ends."""
        self.arrow(x1, y, x2, y, cls, 5, both=True)
        if ticks:
            for x in (x1, x2):
                self.line(x, y - ticks, x, y + ticks, "soft")
        self.text((x1 + x2) / 2, y - 6 if above else y + SIZES[tcls] + 2, s, tcls, "middle", **kw)

    def dimv(self, x, y1, y2, s, cls="line thin", right=True, tcls="t", **kw):
        self.arrow(x, y1, x, y2, cls, 5, both=True)
        self.text(x + (6 if right else -6), (y1 + y2) / 2 + 4, s, tcls, "start" if right else "end", **kw)

    def axes(self, x0, y0, x1, y1, xlab, ylab):
        """L-shaped axes with origin (x0, y0); the y label sits on top, the x label below the right end."""
        self.arrow(x0, y0, x1, y0, "axis", 5)
        self.arrow(x0, y0, x0, y1, "axis", 5)
        if xlab:
            self.text(x1, y0 + 17, xlab, "s", "end")
        if ylab:
            self.text(x0 + 7, y1 + 6, ylab, "s")

    def leader(self, x, y, tx, ty, s, cls="s", a="start", dot=True, **kw):
        """Label (tx, ty) connected to a point (x, y) of the drawing."""
        end = tx - 4 if a == "start" else tx + 4
        self.path(f"M{_n(x)} {_n(y)}L{_n(end)} {_n(ty - 4)}", "leader")
        if dot:
            self.circle(x, y, 1.8, "f-line")
        self.text(tx, ty, s, cls, a, **kw)

    def photon(self, x, y1, y2, cls="laser", amp=3.2, waves=None, head=6):
        """Vertical wavy arrow (one photon) from y1 to y2."""
        n = waves or max(2, round(abs(y2 - y1) / 11))
        d = 1 if y2 > y1 else -1
        end = y2 - d * head
        step = (end - y1) / (2 * n)
        p = f"M{_n(x)} {_n(y1)}" + "".join(f"q{_n(amp * (1 if i % 2 else -1) * 2)} {_n(step / 2)} 0 {_n(step)}" for i in range(2 * n))
        self.path(p, cls)
        self.path(f"M{_n(x - head * 0.6)} {_n(y2 - d * head)}L{_n(x)} {_n(y2)}L{_n(x + head * 0.6)} {_n(y2 - d * head)}Z", "f-" + cls.split()[0])

    def crack(self, x, y, length, angle=90, seed=1, cls="crack"):
        """Zigzag crack starting at (x, y); angle in degrees, 90 points down."""
        a = math.radians(angle)
        n = max(3, round(length / 6))
        pts = [(x, y)]
        for i in range(1, n + 1):
            side = (1 if (i + seed) % 2 else -1) * (2.2 if i < n else 0)
            d = length * i / n
            pts.append((x + d * math.cos(a) - side * math.sin(a), y + d * math.sin(a) + side * math.cos(a)))
        self.poly(pts, cls)

    def lens(self, cx, cy, w, t=9, cls="glass edge"):
        """Biconvex lens for a vertical beam: width w, thickness t."""
        self.path(f"M{_n(cx - w / 2)} {_n(cy)}Q{_n(cx)} {_n(cy - t)} {_n(cx + w / 2)} {_n(cy)}Q{_n(cx)} {_n(cy + t)} {_n(cx - w / 2)} {_n(cy)}Z", cls)

    def focus(self, cx, y0, yf, w, y1=None, waist=1.6, cls="beam"):
        """Beam from above (half width w at y0) focused at yf, optionally diverging down to y1."""
        pts = [(cx - w, y0), (cx + w, y0), (cx + waist, yf)]
        if y1:
            we = waist + (w - waist) * (y1 - yf) / (yf - y0)
            pts += [(cx + we, y1), (cx - we, y1)]
        self.poly(pts + [(cx - waist, yf)], cls, close=True)

    def crater(self, cx, top, w, d, cls="hole edge", flat=0.0):
        """Crater cut-out in a surface at y = top (width w, depth d); flat widens the bottom (0..1)."""
        k = w / 2
        f = 0.25 + 0.6 * flat
        self.path(f"M{_n(cx - k)} {_n(top - 1)}C{_n(cx - k * f - k * 0.2)} {_n(top + d * 0.15)} {_n(cx - k * f)} {_n(top + d)} {_n(cx)} {_n(top + d)}S{_n(cx + k * f + k * 0.2)} {_n(top + d * 0.15)} {_n(cx + k)} {_n(top - 1)}", cls)

    # -- output
    def svg(self, title):
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {_n(self.h)}" role="img" aria-label="{esc(title)}">'
            f"<title>{esc(title)}</title>{''.join(self.parts)}</svg>\n"
        )

    def problems(self):
        """Texts that leave the figure or overlap another text in the same step."""
        out = []
        for x0, y0, x1, y1, s, *_ in self.boxes:
            if x0 < 2 or x1 > W - 1 or y0 < 0 or y1 > self.h:
                out.append(f"'{s}' leaves the figure ({x0:.0f}..{x1:.0f}, {y0:.0f}..{y1:.0f}; size {W} x {self.h:.0f})")
        for i, a in enumerate(self.boxes):
            for b in self.boxes[i + 1:]:
                together = max(a[5], b[5]) <= min(a[6], b[6])
                if together and min(a[2], b[2]) - max(a[0], b[0]) > 1 and min(a[3], b[3]) - max(a[1], b[1]) > 1:
                    out.append(f"'{a[4]}' overlaps '{b[4]}'")
        return out


def _n(v):
    if isinstance(v, str):
        return v
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s


def _unit(k, v):
    if isinstance(v, str):
        return v
    return f"{v:g}s" if k in ("t", "d") else f"{v:g}px" if k in ("x", "y", "l", "cx", "cy") else f"{v:g}"


def gauss(u):
    """exp(-u^2 / 2)"""
    return math.exp(-u * u / 2)


def noise(seed):
    """Deterministic pseudo-random numbers 0..1 (linear congruential generator), so figures are reproducible."""
    s = seed
    while True:
        s = (s * 1103515245 + 12345) % 2**31
        yield s / 2**31
