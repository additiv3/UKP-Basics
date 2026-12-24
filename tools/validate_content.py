"""Validate content/*.json: structure, references, stable IDs, figures and the 'quantity needs a source' rule.

  python tools/validate_content.py            # check (exit 1 on errors)
  python tools/validate_content.py --update   # also append new quiz/karte IDs to content/id-registry.json
  python tools/validate_content.py --paket <datei.json> [--update]
      # check a private content pack (docs/adr/0009); its stable IDs live in <datei>.ids.json next to it

Question/card IDs are stable and never reassigned (Projektregel): every ID that was ever registered must still exist.
"""
import json
import re
import sys
from pathlib import Path

import gen_figures

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
FIGURES = ROOT / "assets" / "figures"
BLOCKS = ROOT / "src" / "blocks"
SIMS = ROOT / "src" / "sims"
GAMES = ROOT / "src" / "games"

ICONS = set(re.findall(r"^  (\w+): '<", (ROOT / "src" / "ui" / "icons.js").read_text(encoding="utf-8"), re.M))
# groups of the simulation list (src/ui/views/labor.js)
SIM_GROUPS = {"strahl", "material", "abtrag", "anlage", "packaging"}
QUIZ_ARTEN = {"multiple-choice", "zuordnung", "luecke", "sortieren", "zahl", "rechenweg"}
# fields of a block that an English overlay may translate (everything else stays in the German file)
TRANSLATABLE = {"inhalt", "titel", "erklaerung", "alt", "unterschrift", "aufgabe", "schritte", "ergebnis", "frage", "optionen", "paare", "text", "luecken", "items", "oben", "unten", "vorne", "hinten", "tipp", "gegeben", "sammlung", "vorlage", "richtig", "ablenker", "punkte", "teile"}
# block types whose texts must exist in English (pictures only if they carry texts)
MUST_TRANSLATE = {"text", "merke", "beispiel", "quiz", "karte"}
FIGURE_TEXTS = ("unterschrift", "schritte", "teile")
# Unit-bearing numbers that must carry a source or verifiziert flag (heuristic).
QUANTITY_RE = re.compile(r"\d[\d.,]*\s*(?:fs|ps|ns|µs|ms|µm|nm|mm|eV|J/cm|W/cm|MW|GW|kW|TW|GHz|MHz|kHz|%)(?![A-Za-z])")
TEXT_FIELDS = ("inhalt", "vorne", "hinten", "erklaerung", "aufgabe", "ergebnis", "frage", "punkte")

errors, warnings = [], []


def err(msg):
    errors.append(msg)


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        err(f"{path.relative_to(ROOT)}: invalid JSON ({e})")
        return None


def load_opt(path):
    return load(path) if path.exists() else None


def strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)


def check_quiz(b, where):
    art = b.get("art")
    if art not in QUIZ_ARTEN:
        return err(f"{where}: unknown quiz art {art!r}")
    if "frage" not in b:
        err(f"{where}: missing 'frage'")
    if art == "multiple-choice":
        opts, ok = b.get("optionen", []), b.get("richtig")
        if len(opts) < 2:
            err(f"{where}: needs >= 2 options")
        idx = ok if isinstance(ok, list) else [ok]
        if not idx or not all(isinstance(i, int) and 0 <= i < len(opts) for i in idx):
            err(f"{where}: 'richtig' out of range")
    elif art == "zuordnung":
        paare = b.get("paare", [])
        if len(paare) < 2 or not all(isinstance(p, list) and len(p) == 2 for p in paare):
            err(f"{where}: 'paare' must be a list of >= 2 [left, right] pairs")
        elif len({p[1] for p in paare}) != len(paare):
            err(f"{where}: right-hand values must be unique")
    elif art == "luecke":
        gaps = b.get("luecken", [])
        if b.get("text", "").count("___") != len(gaps):
            err(f"{where}: number of '___' does not match 'luecken'")
        for g in gaps:
            if not (0 <= g.get("richtig", -1) < len(g.get("optionen", []))):
                err(f"{where}: gap 'richtig' out of range")
    elif art == "sortieren":
        if len(b.get("items", [])) < 2:
            err(f"{where}: needs >= 2 items")
    elif art == "zahl":
        if not isinstance(b.get("antwort"), (int, float)):
            err(f"{where}: 'antwort' must be a number")
    elif art == "rechenweg":
        vorlage, richtig = b.get("vorlage", ""), b.get("richtig", [])
        if vorlage.count("[]") != len(richtig) or not richtig:
            err(f"{where}: number of [] slots in 'vorlage' ({vorlage.count('[]')}) must equal len(richtig) ({len(richtig)})")
        for grp in b.get("tausch", []):
            if not all(isinstance(i, int) and 0 <= i < len(richtig) for i in grp):
                err(f"{where}: 'tausch' index out of range")
        if "antwort" in b and not isinstance(b["antwort"], (int, float)):
            err(f"{where}: 'antwort' must be a number")


# A laser fluence in symbols or numbers, and the words that say which one is meant.
FLUENCE = re.compile(r"J\s*/\s*\(?\s*(?:\\mathrm\{)?\s*cm|J/\(cm|F_\{?\\?(?:mathrm\{)?(?:th|opt|0)|F/F|\bF\s*=|\$F\$")
FLUENCE_DEF = re.compile(r"[Mm]ittelfluenz|[Mm]ittlere[nr]? Fluenz|[Ss]pitzenfluenz|[Ll]okale[nr]?\s+Fluenz|[Kk]umulierte|\bDosis")


def check_fluence(b, where):
    """The app always works with the mean fluence E/(pi w0^2); every block that uses a fluence has to say so."""
    flag = b.get("fluenz")
    if flag not in (None, "mittel", "keine"):
        err(f"{where}: fluenz must be 'mittel' or 'keine'")
    text = " ".join(s for k, v in b.items() if k not in ("id", "typ", "quelle", "fluenz") for s in strings(v))
    if FLUENCE.search(text) and not FLUENCE_DEF.search(text) and flag is None:
        err(f"{where}: fluence without definition; write Mittelfluenz or Spitzenfluenz, or set \"fluenz\": \"mittel\" (\"keine\" if no laser fluence is meant)")


def check_figure(b, where):
    """Picture block: files exist in both languages, step texts and parts match the drawing (data-s, data-p)."""
    name = b.get("figur")
    if name:
        files = [FIGURES / f"{name}.svg"] + ([] if name.endswith(".en") else [FIGURES / f"{name}.en.svg"])
    else:
        files = [ROOT / b[k] for k in ("src", "src_en") if b.get(k)]
        if not files or not b.get("alt"):
            err(f"{where}: picture needs 'figur' (own drawing) or 'src' with 'alt'")
    ids = [t.get("id") for t in b.get("teile", [])]
    if len(ids) != len(set(ids)) or not all(t.get("titel") and t.get("text") for t in b.get("teile", [])):
        err(f"{where}: every entry in 'teile' needs a unique id, 'titel' and 'text'")
    for f in files:
        if not f.is_file():
            err(f"{where}: image {f.relative_to(ROOT).as_posix()} missing")
            continue
        svg = f.read_text(encoding="utf-8") if f.suffix == ".svg" else ""
        steps = max([int(x) for pair in re.findall(r'data-s="(\d+)(?:-(\d+))?"', svg) for x in pair if x] or [1])
        if len(b.get("schritte", [None])) != steps:
            err(f"{where}: {f.name} has {steps} step(s), 'schritte' has {len(b.get('schritte', []))}")
        parts = set(re.findall(r'data-p="([^"]+)"', svg))
        if parts != set(ids):
            err(f"{where}: {f.name} has the parts {sorted(parts)}, 'teile' has {sorted(ids)}")


def check_chapter_blocks(ch, cid, seen_blocks, ctx):
    """Check the lessons and blocks of one chapter. Returns its quiz/karte ids. ctx: source_ids, block_modules, rechner_models."""
    source_ids, block_modules, rechner_models = ctx["source_ids"], ctx["block_modules"], ctx["rechner_models"]
    item_ids = []
    lesson_ids = set()
    for lesson in ch["lektionen"]:
        if lesson["id"] in lesson_ids:
            err(f"{cid}: duplicate lesson id {lesson['id']}")
        lesson_ids.add(lesson["id"])
        for b in lesson["blocks"]:
            where = f"{lesson['id']}/{b.get('id')}"
            bid = b.get("id")
            if not bid:
                err(f"{where}: block without id")
            elif bid in seen_blocks:
                err(f"{where}: duplicate block id")
            seen_blocks.add(bid)
            typ = b.get("typ")
            if typ not in block_modules:
                err(f"{where}: unknown block type {typ!r}")
                continue
            if typ == "quiz":
                check_quiz(b, where)
                item_ids.append(bid)
            elif typ == "karte":
                item_ids.append(bid)
                if "vorne" not in b or "hinten" not in b:
                    err(f"{where}: karte needs 'vorne' and 'hinten'")
                if "punkte" in b and not (isinstance(b["punkte"], list) and len(b["punkte"]) >= 2 and all(isinstance(x, str) and x.strip() for x in b["punkte"])):
                    err(f"{where}: 'punkte' (explain card) must be a list of >= 2 non-empty strings")
            elif typ == "bild":
                check_figure(b, where)
            elif typ == "rechner" and b.get("modell") not in rechner_models:
                err(f"{where}: unknown calculator model {b.get('modell')!r}")
            elif typ == "sim" and not (SIMS / f"{b.get('modell')}.js").exists():
                err(f"{where}: unknown simulation {b.get('modell')!r}")
            elif typ == "spiel" and not (GAMES / f"{b.get('spiel')}.js").exists():
                err(f"{where}: unknown game {b.get('spiel')!r}")
            elif typ == "formel" and b.get("sammlung") and not b.get("titel"):
                err(f"{where}: formula in the collection needs a 'titel'")
            elif typ == "quelle":
                for ref in b.get("refs", []):
                    if ref not in source_ids:
                        err(f"{where}: unknown source {ref}")
            check_fluence(b, where)
            if "verifiziert" in b and not isinstance(b["verifiziert"], bool):
                err(f"{where}: 'verifiziert' must be true/false")
            if b.get("quelle") in source_ids:
                pass
            # Rule: quantities need a source or an explicit verifiziert flag.
            if typ in {"text", "merke", "karte"} and "verifiziert" not in b and "quelle" not in b:
                if any(QUANTITY_RE.search(b.get(f, "") if isinstance(b.get(f, ""), str) else " ".join(b.get(f, []))) for f in TEXT_FIELDS):
                    err(f"{where}: quantity without 'quelle' or 'verifiziert'")
    return item_ids


def check_chapter_overlay(ch, ov, label):
    """English overlay of one chapter: ids must exist, structure must match. Returns (translatable blocks, missing)."""
    total = missing = 0
    blocks = {b["id"]: b for l in ch["lektionen"] for b in l["blocks"]}
    for bid, fields in ov.get("blocks", {}).items():
        if bid not in blocks:
            err(f"en/{label}: unknown block id {bid}")
            continue
        de = blocks[bid]
        for f, v in fields.items():
            if f not in TRANSLATABLE:
                err(f"en/{bid}: field {f!r} must not be translated (stays in the German file)")
                continue
            if f == "teile" and [t.get("id") for t in v] != [t.get("id") for t in de.get("teile", [])]:
                err(f"en/{bid}: teile must have the same ids in the same order as the German file")
            if f in ("optionen", "items", "punkte", "schritte") and isinstance(v, list) and len(v) != len(de.get(f, [])):
                err(f"en/{bid}: {f} has {len(v)} entries, German has {len(de.get(f, []))}")
            if f == "paare" and len(v) != len(de.get("paare", [])):
                err(f"en/{bid}: paare count differs")
            if f == "luecken":
                if len(v) != len(de["luecken"]) or any(len(a["optionen"]) != len(b["optionen"]) or a["richtig"] != b["richtig"] for a, b in zip(v, de["luecken"])):
                    err(f"en/{bid}: luecken structure (options, richtig) differs from the German file")
            if f == "text" and de.get("art") == "luecke" and v.count("___") != de["text"].count("___"):
                err(f"en/{bid}: number of ___ differs")
            if f == "vorlage" and v.count("[]") != de["vorlage"].count("[]"):
                err(f"en/{bid}: number of [] slots in vorlage differs")
            if f in ("richtig", "ablenker") and de.get("art") != "rechenweg":
                err(f"en/{bid}: {f} may only be translated for rechenweg tiles (indices must stay German)")
            if f in ("richtig", "ablenker") and len(v) != len(de.get(f, [])):
                err(f"en/{bid}: {f} has {len(v)} entries, German has {len(de.get(f, []))}")
    for name, field in (("lektionen", "titel"), ("lektionen_kurz", "kurz")):
        given, wanted = set(ov.get(name, {})), {l["id"] for l in ch["lektionen"] if l.get(field)}
        for lid in sorted(given - wanted):
            err(f"en/{label}: {name} has the unknown lesson {lid}")
        for lid in sorted(wanted - given):
            warnings.append(f"en/{label}: {field} of lesson {lid} not translated")
    for l in ch["lektionen"]:
        for b in l["blocks"]:
            if b["typ"] in MUST_TRANSLATE or (b["typ"] == "bild" and any(b.get(k) for k in FIGURE_TEXTS)) or (b["typ"] == "sim" and b.get("titel")):
                total += 1
                if b["id"] not in ov.get("blocks", {}):
                    missing += 1
                    warnings.append(f"en/{label}: block {b['id']} has no English translation")
    for key in ("titel", "einleitung", "ziele"):
        if key not in ov:
            warnings.append(f"en/{label}: chapter {key} not translated")
    return total, missing


def check_english(index, chapters_data, glossar):
    """English overlays (content/en): ids must exist and structure (option counts, pair counts) must match the German file."""
    en_dir = CONTENT / "en"
    if not en_dir.exists():
        return
    total = missing = 0
    for cid, (k, ch) in chapters_data.items():
        ov = load_opt(en_dir / k["datei"])
        if ov is None:
            warnings.append(f"{cid}: no English overlay content/en/{k['datei']}")
            continue
        t_, m_ = check_chapter_overlay(ch, ov, k["datei"])
        total += t_
        missing += m_
    en_idx = load_opt(en_dir / "index.json")
    if en_idx is None:
        warnings.append("content/en/index.json missing")
    else:
        for kid in en_idx.get("kapitel", {}):
            if kid not in {x["id"] for x in index["kapitel"]}:
                err(f"en/index.json: unknown chapter {kid}")
        for k in index["kapitel"]:
            for key in ("titel", "kurztitel", "kurz", "bezug"):
                if not k.get(key) or not en_idx.get("kapitel", {}).get(k["id"], {}).get(key):
                    err(f"index.json: chapter {k['id']} needs {key!r} in both languages")
    en_g = load_opt(en_dir / "glossar.json")
    if en_g is None:
        warnings.append("content/en/glossar.json missing")
    else:
        for t in glossar["begriffe"]:
            if t["id"] not in en_g:
                warnings.append(f"glossary term {t['id']} has no English definition")
        for tid in en_g:
            if tid not in {t["id"] for t in glossar["begriffe"]}:
                err(f"en/glossar.json: unknown term {tid}")
    print(f"English coverage: {total - missing}/{total} translatable blocks")


def check_labor(labor, chapter_ids, used):
    """Lists of simulations and games: modules exist, titles in both languages. used: simulations shown in lessons."""
    en = load_opt(CONTENT / "en" / "labor.json") or {}
    for name, folder in (("sims", SIMS), ("spiele", GAMES)):
        ids = [x["id"] for x in labor[name]]
        for x in labor[name]:
            if not (folder / f"{x['id']}.js").exists():
                err(f"labor.json: {folder.relative_to(ROOT).as_posix()}/{x['id']}.js is missing")
            if x.get("icon") not in ICONS:
                err(f"labor.json: {x['id']} has the unknown icon {x.get('icon')!r}")
            for key in ("titel", "kurz"):
                if not x.get(key) or not en.get(name, {}).get(x["id"], {}).get(key):
                    err(f"labor.json: {x['id']} needs {key!r} in both languages")
        for key in set(en.get(name, {})) - set(ids):
            err(f"en/labor.json: unknown entry {key}")
        for f in folder.glob("*.js"):
            if f.stem != "kit" and not f.stem.startswith("_") and f.stem not in ids:
                err(f"{f.relative_to(ROOT).as_posix()} is not listed in labor.json")
    for sim in labor["sims"]:
        if sim["kapitel"] not in chapter_ids:
            err(f"labor.json: unknown chapter {sim['kapitel']}")
        if sim.get("gruppe") not in SIM_GROUPS:
            err(f"labor.json: simulation {sim['id']} needs a gruppe from {sorted(SIM_GROUPS)}")
        if sim["id"] not in used:
            warnings.append(f"simulation {sim['id']} is not used in any lesson")


def check_topics(themen, chapters, term_ids, stages):
    """Topics of the start page: every reference exists, texts in both languages, same rules for fluence and quantities."""
    en = load_opt(CONTENT / "en" / "themen.json") or {}
    lessons = {l["id"] for ch in chapters for l in ch["lektionen"]}
    blocks = {b["id"]: b for ch in chapters for l in ch["lektionen"] for b in l["blocks"]}
    ids = [x["id"] for x in themen["themen"]]
    groups = [g["id"] for g in themen["gruppen"]]
    if len(ids) != len(set(ids)):
        err("themen.json: duplicate topic ids")
    if set(ids) & (lessons | {ch["id"] for ch in chapters}):
        err("themen.json: topic ids must differ from chapter and lesson ids (they share the address /ueben/<id>)")
    for ref in themen["start"]:
        if ref not in ids:
            err(f"themen.json: unknown topic {ref} in 'start'")
    for g in groups:
        if not en.get("gruppen", {}).get(g, {}).get("titel"):
            err(f"en/themen.json: group {g} has no English title")
    for key in set(en.get("themen", {})) - set(ids):
        err(f"en/themen.json: unknown topic {key}")
    for x in themen["themen"]:
        where = f"themen.json/{x['id']}"
        for key, value, known in (("gruppe", x.get("gruppe"), groups), ("stufe", x.get("stufe"), stages), ("icon", x.get("icon"), ICONS)):
            if value not in known:
                err(f"{where}: unknown {key} {value!r}")
        for key, known in (("zeigen", blocks), ("lektionen", lessons), ("begriffe", term_ids), ("siehe", ids)):
            for ref in x.get(key, []):
                if ref not in known or (key == "siehe" and ref == x["id"]):
                    err(f"{where}: unknown reference {ref} in '{key}'")
        if not x.get("zeigen") or not x.get("lektionen"):
            err(f"{where}: needs 'zeigen' and 'lektionen'")
        if any(blocks.get(ref, {}).get("typ") in ("quiz", "karte") for ref in x.get("zeigen", [])):
            err(f"{where}: questions do not belong on a topic page")
        for key in ("titel", "kurz", "inhalt", "praxis"):
            if key != "praxis" and not x.get(key):
                err(f"{where}: missing {key!r}")
            if x.get(key) and not en.get("themen", {}).get(x["id"], {}).get(key):
                err(f"{where}: {key!r} has no English text")
        texts = {k: x.get(k, "") for k in ("kurz", "inhalt", "praxis")}
        check_fluence({**texts, "fluenz": x.get("fluenz")}, where)
        if "quelle" not in x and "verifiziert" not in x and QUANTITY_RE.search(json.dumps(texts, ensure_ascii=False)):
            err(f"{where}: quantity without 'quelle' or 'verifiziert'")
    print(f"{len(ids)} topics in {len(groups)} groups")


def check_registry(item_ids, update):
    """Stable ids: whatever was registered once must still exist."""
    path = CONTENT / "id-registry.json"
    registry = json.loads(path.read_text(encoding="utf-8"))["ids"] if path.exists() else []
    known, now = set(registry), set(item_ids)
    for rid in registry:
        if rid not in now:
            err(f"registered ID {rid} no longer exists (IDs are stable and must never be removed or renamed)")
    new = [i for i in item_ids if i not in known]
    if new and update:
        path.write_text(json.dumps({"ids": registry + new}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
        print(f"registered {len(new)} new IDs")
    elif new:
        warnings.append(f"{len(new)} IDs not yet in id-registry.json (run with --update): {', '.join(new[:5])}{' ...' if len(new) > 5 else ''}")


def check_pack(path, update):
    """Private content pack (docs/adr/0009): same block rules as the public chapters, plus prefix and ID rules."""
    pack = load(path)
    index, glossar, quellen = load(CONTENT / "index.json"), load(CONTENT / "glossar.json"), load(CONTENT / "quellen.json")
    if not (pack and index and glossar and quellen):
        return finish()
    if pack.get("format") != "UKP-Basics-Paket":
        err("pack: 'format' must be 'UKP-Basics-Paket'")
    stufe = pack.get("stufe") or {}
    if not re.fullmatch(r"[A-Z]", stufe.get("id", "")) or not stufe.get("titel"):
        err("pack: 'stufe' needs a one-letter 'id' and a 'titel'")
    if stufe.get("id") in {x["id"] for x in index["stufen"]}:
        err(f"pack: stage id {stufe.get('id')} is already used by the public content")
    block_modules = {p.stem for p in BLOCKS.glob("*.js")} - {"registry", "scoring"}
    rechner_models = set(re.findall(r"^  (\w+): \{\n    titel:", (BLOCKS / "rechner.js").read_text(encoding="utf-8"), re.M))
    ctx = {"source_ids": {q["id"] for q in quellen["quellen"]}, "block_modules": block_modules, "rechner_models": rechner_models}
    public_ids = {k["id"] for k in index["kapitel"]}
    pack_ids = [ch.get("id") for ch in pack.get("kapitel", [])]
    if len(pack_ids) != len(set(pack_ids)):
        err("pack: duplicate chapter ids")
    seen_blocks, item_ids, total, missing = set(), [], 0, 0
    en = (pack.get("en") or {}).get("kapitel", {})
    for ch in pack.get("kapitel", []):
        cid = ch.get("id", "")
        if not re.fullmatch(r"p\d{2}", cid):
            err(f"pack: chapter id {cid!r} must look like p01")
            continue
        for key in ("titel", "kurz", "einleitung", "ziele", "lektionen"):
            if not ch.get(key):
                err(f"{cid}: missing {key!r}")
        for pre in ch.get("voraussetzungen", []):
            if pre not in public_ids and pre not in pack_ids:
                err(f"{cid}: unknown prerequisite {pre}")
        for ref in ch.get("weiterlesen", []):
            if ref not in ctx["source_ids"]:
                err(f"{cid}: unknown source in weiterlesen: {ref}")
        for lesson in ch.get("lektionen", []):
            if not lesson.get("id", "").startswith(cid + "."):
                err(f"{cid}: lesson id {lesson.get('id')} must start with '{cid}.'")
            for b in lesson.get("blocks", []):
                if not b.get("id", "").startswith(cid + "."):
                    err(f"{cid}: block id {b.get('id')} must start with '{cid}.'")
        item_ids += check_chapter_blocks(ch, cid, seen_blocks, ctx)
        if cid in en:
            t_, m_ = check_chapter_overlay(ch, en[cid], f"pack/{cid}")
            total, missing = total + t_, missing + m_
        else:
            warnings.append(f"{cid}: no English overlay in pack.en.kapitel")
    term_ids = {t["id"] for t in glossar["begriffe"]}
    for text in strings(pack):
        for ref in re.findall(r"\[\[([a-z0-9-]+)", text):
            if ref not in term_ids:
                err(f"pack: unknown glossary reference [[{ref}]]")
    reg_path = Path(str(path) + ".ids.json") if not str(path).endswith(".json") else Path(str(path)[:-5] + ".ids.json")
    registry = json.loads(reg_path.read_text(encoding="utf-8"))["ids"] if reg_path.exists() else []
    for rid in registry:
        if rid not in item_ids:
            err(f"registered pack ID {rid} no longer exists (IDs are stable)")
    new = [i for i in item_ids if i not in registry]
    if new and update:
        reg_path.write_text(json.dumps({"ids": registry + new}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
        print(f"registered {len(new)} new pack IDs in {reg_path.name}")
    elif new:
        warnings.append(f"{len(new)} pack IDs not yet registered (run with --update)")
    print(f"pack: {len(pack_ids)} chapters, {len(seen_blocks)} blocks, {len(item_ids)} items, English {total - missing}/{total}")
    finish()


def main():
    update = "--update" in sys.argv
    if "--paket" in sys.argv:
        i = sys.argv.index("--paket")
        if i + 1 >= len(sys.argv):
            err("--paket needs a file path")
            return finish()
        return check_pack(Path(sys.argv[i + 1]), update)
    index = load(CONTENT / "index.json")
    glossar = load(CONTENT / "glossar.json")
    quellen = load(CONTENT / "quellen.json")
    if not (index and glossar and quellen):
        return finish()

    block_modules = {p.stem for p in BLOCKS.glob("*.js")} - {"registry", "scoring"}
    rechner_src = (BLOCKS / "rechner.js").read_text(encoding="utf-8")
    rechner_models = set(re.findall(r"^  (\w+): \{\n    titel:", rechner_src, re.M))

    stufen = {s["id"] for s in index["stufen"]}
    ids = [k["id"] for k in index["kapitel"]]
    if len(ids) != len(set(ids)):
        err("index.json: duplicate chapter ids")
    graph = {}
    for k in index["kapitel"]:
        graph[k["id"]] = k.get("voraussetzungen", [])
        if k["stufe"] not in stufen:
            err(f"{k['id']}: unknown stufe {k['stufe']}")
        for p in graph[k["id"]]:
            if p not in ids:
                err(f"{k['id']}: unknown prerequisite {p}")
        if "datei" in k:
            if not (CONTENT / k["datei"]).exists():
                err(f"{k['id']}: file {k['datei']} missing")
        elif not k.get("lektionen_geplant"):
            err(f"{k['id']}: planned chapter needs 'lektionen_geplant'")

    # prerequisite graph must be acyclic
    state = {}

    def visit(n, path):
        if state.get(n) == 1:
            err("prerequisite cycle: " + " -> ".join(path + [n]))
            return
        if state.get(n) == 2:
            return
        state[n] = 1
        for m in graph.get(n, []):
            visit(m, path + [n])
        state[n] = 2

    for n in graph:
        visit(n, [])

    term_ids = [t["id"] for t in glossar["begriffe"]]
    if len(term_ids) != len(set(term_ids)):
        err("glossar.json: duplicate term ids")
    source_ids = {q["id"] for q in quellen["quellen"]}
    for t in glossar["begriffe"]:
        for s in t.get("siehe", []):
            if s not in term_ids:
                err(f"glossar {t['id']}: unknown 'siehe' {s}")
        if t.get("verifiziert") is not True and t.get("verifiziert") is not False:
            err(f"glossar {t['id']}: needs 'verifiziert' true/false")

    seen_blocks, item_ids, texts = set(), [], list(strings(glossar))
    ctx = {"source_ids": source_ids, "block_modules": block_modules, "rechner_models": rechner_models}
    chapters_data = {}
    for k in index["kapitel"]:
        if "datei" not in k:
            continue
        ch = load(CONTENT / k["datei"])
        if not ch:
            continue
        chapters_data[k["id"]] = (k, ch)
        if ch.get("id") != k["id"]:
            err(f"{k['datei']}: id {ch.get('id')} != index id {k['id']}")
        for ref in ch.get("weiterlesen", []):
            if ref not in source_ids:
                err(f"{k['id']}: unknown source in weiterlesen: {ref}")
        for l in ch["lektionen"]:
            for key in ("titel", "kurz", "minuten"):  # shown at the top of the lesson and in the chapter
                if not l.get(key):
                    err(f"{l['id']}: missing {key!r}")
        item_ids += check_chapter_blocks(ch, k["id"], seen_blocks, ctx)
        texts.extend(strings(ch))

    check_english(index, chapters_data, glossar)

    # figures: files are up to date with the drawings, and every drawing is used
    if gen_figures.main(["--check"]):
        err("figures: problems above, run python tools/gen_figures.py")
    used = {b.get("figur", "").removesuffix(".en") for _, ch in chapters_data.values() for l in ch["lektionen"] for b in l["blocks"]}
    for f in sorted(FIGURES.glob("*.svg")):
        if not f.name.endswith(".en.svg") and f.stem not in used:
            warnings.append(f"figure {f.stem} is not used in any lesson")

    chapters = [ch for _, ch in chapters_data.values()]
    labor, themen = load(CONTENT / "labor.json"), load(CONTENT / "themen.json")
    if labor:
        check_labor(labor, ids, {b.get("modell") for ch in chapters for l in ch["lektionen"] for b in l["blocks"]})
    if themen:
        check_topics(themen, chapters, term_ids, stufen)
        texts.extend(strings(themen))
    for f in (CONTENT / "en").rglob("*.json"):
        texts.extend(strings(load(f)))
    referenz = load(CONTENT / "referenz.json")
    if referenz:
        for n in referenz.get("normen", []):
            for key in ("nummer", "titel", "bereich", "wozu"):
                if not n.get(key):
                    err(f"referenz.json: standard missing '{key}': {n}")

    # glossary references
    for t in texts:
        for ref in re.findall(r"\[\[([a-z0-9-]+)", t):
            if ref not in term_ids:
                err(f"unknown glossary reference [[{ref}]]")

    # vocabulary cards are generated from the glossary (v.<term>.de / v.<term>.en)
    for t in glossar["begriffe"]:
        if t.get("englisch"):
            item_ids += [f"v.{t['id']}.de", f"v.{t['id']}.en"]

    check_registry(item_ids, update)
    print(f"{len(seen_blocks)} blocks, {len(item_ids)} quiz/card items, {len(term_ids)} glossary terms")
    finish()


def finish():
    for w in warnings:
        print("warning:", w)
    for e in errors:
        print("ERROR:", e)
    print("content OK" if not errors else f"{len(errors)} error(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
