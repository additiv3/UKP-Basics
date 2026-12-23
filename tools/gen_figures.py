"""Write the lesson figures (own graphics) to assets/figures: <name>.svg in German, <name>.en.svg in English.

The drawings live in tools/figures/*.py, the drawing kit in tools/figures/kit.py, colours and motion in
src/styles/figures.css. The generator also checks that no text leaves its figure or overlaps another text.

  python tools/gen_figures.py            # write all figures, remove files without a drawing
  python tools/gen_figures.py kaustik    # only these
  python tools/gen_figures.py --check    # exit 1 if a file is missing, outdated or has a layout problem
"""
import importlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

from figures import kit  # noqa: E402

OUT = ROOT / "assets" / "figures"
MODULES = sorted(p.stem for p in (ROOT / "tools" / "figures").glob("*.py") if p.stem not in {"__init__", "kit"})


def render(name, lang):
    """Returns (svg text, Fig)."""
    fn, de, en = kit.FIGURES[name]
    kit.LANG = lang
    fig = kit.Fig(name)
    fn(fig)
    return fig.svg(en if lang == "en" else de), fig


def main(argv):
    check = "--check" in argv
    only = [a for a in argv if not a.startswith("-")]
    for m in MODULES:
        importlib.import_module(f"figures.{m}")
    problems, meta, wanted = [], {}, set()
    for name in sorted(kit.FIGURES):
        for lang in ("de", "en"):
            path = OUT / (f"{name}.svg" if lang == "de" else f"{name}.en.svg")
            wanted.add(path.name)
            if only and name not in only:
                continue
            text, fig = render(name, lang)
            problems += [f"{path.name}: {p}" for p in fig.problems()]
            if fig.steps > 1 or fig.part_ids:
                meta[name] = {"schritte": fig.steps} if fig.steps > 1 else {"teile": fig.part_ids}
            old = path.read_text(encoding="utf-8") if path.exists() else None
            if check:
                if old != text:
                    problems.append(f"{path.name}: outdated, run python tools/gen_figures.py")
            elif old != text:
                path.write_text(text, encoding="utf-8", newline="\n")
                print("wrote", path.name)
    for p in sorted(OUT.glob("*.svg")):
        if p.name not in wanted:
            if check:
                problems.append(f"{p.name}: no drawing in tools/figures")
            else:
                p.unlink()
                print("removed", p.name)
    for p in problems:
        print("PROBLEM", p)
    print(f"{len(kit.FIGURES)} figures, {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv[1:]))
