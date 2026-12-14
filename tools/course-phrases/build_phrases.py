#!/usr/bin/env python3
"""Course phrases for the town games' phrase decks (Puerto Colibrí, Maple Harbor).

Reads a course's public tree (its texts, their bilingual phrase recordings' timings and word timings) and writes
one deck per text, in the format the game's 200-phrase decks already use, plus the list of clips to cut from the
course's own recordings. No new voice recordings: every clip is a piece of narration the course already has.

    python3 build_phrases.py --course <course checkout> --set pc-lt [--mode phrases|lines] --out <folder>

  pc-lt  Skaityk ispaniškai (Spanish, Lithuanian helper): the short-phrase recordings (<file>.phrases.json)
  pc-en  Spanish Master English (Spanish, English helper): whole short lines of the bilingual recordings
         (<file>.json) until that course has phrase recordings
  mh     English Master (English, Lithuanian helper): the short-phrase recordings

Writes <out>/<set>/index.json, <out>/<set>/<file id>.json, <out>/<set>/cuts.jsonl and <out>/<set>/report.json.

Tidying (owner, 14 Dec 2026): a piece cut from a longer sentence is shown as a phrase of its own: a leading
dialogue dash, quotes around it and the punctuation at its end go, and its first letter is a capital
("y el otro diecinueve." -> "Y el otro diecinueve"). A question or exclamation keeps its marks only when the piece
holds the whole of it; a piece with half a question is not used. Nor is a piece with a speech tag in it
("No —contestó Teodoro", "“Nothing happened,” he said") or broken-off speech ("Don Augusto... don..."): on a
gate it reads as a fragment of a page, not as a phrase (owner, 14 Dec 2026, from the first look at the drives).
"""
import argparse, collections, hashlib, json, re, sys
from pathlib import Path

SETS = {
    "pc-lt": dict(target="es", helper="lt", foreign="es", prompt="lt", units="pairs", mode="phrases", tempo=1.2,
                  phrase_mp3="{id}.phrases.mp3"),
    "pc-en": dict(target="es", helper="lt", foreign="es", prompt="en", units="pairs", mode="lines", tempo=1.2),
    "mh": dict(target="en", helper="lt", foreign="en", prompt="lt", units="dicts", mode="phrases", tempo=1.2,
               phrase_mp3="{chapter}.mp3"),  # English Master: the chapter's name, also in the easier edition's folder
}
# A piece that opens with one of these words (in small letters) depends on the sentence it was cut from.
DEPENDENT = {
    "es": set("que quien quienes cuyo cuya cuyos cuyas donde adonde cual cuales cuando mientras aunque porque pues si "
              "sino ni como según hasta".split()),
    "en": set("which who whom whose that where when while although though because if unless as than whether whereas "
              "nor".split()),
}
# ... or ends with one of these: the rest of its clause is in the next piece.
DANGLING = {
    "es": set("y e o u ni pero que de del a al en con por para sin sobre entre el la los las un una unos unas su sus "
              "mi mis tu tus se le les lo me te nos muy más tan".split()),
    "en": set("and or but nor of to in on at with for from by the a an his her their my your our its that than "
              "very so".split()),
}
LETTER = re.compile(r"[^\W\d_]", re.U)
MAX_WORDS, MIN_WORDS, PER_TEXT = 7, 2, 40


def letters(token):
    return bool(LETTER.search(token)) or any(c.isdigit() for c in token)


def word_count(text):
    return sum(1 for t in text.split() if letters(t))


def tidy(text, lang):
    """The phrase as it is shown on its own, or None when it cannot stand on its own."""
    s = re.sub(r"\s+", " ", text.replace("*", "")).strip()
    s = re.sub(r"^[—–-]+\s*", "", s)
    for _ in range(3):
        s = re.sub(r"[\s,;:.…—–-]+$", "", s)
        s = re.sub(r"^[\s,;:.…—–-]+", "", s)
        # quotes and brackets around the whole phrase, or left alone at one end
        # Lithuanian quotes open with „ and close with “, English ones open with “: one style per phrase
        quotes = [("„", "“")] if "„" in s else [("“", "”")]
        for a, b in [("«", "»"), *quotes, ('"', '"'), ("‘", "’"), ("(", ")"), ("[", "]")]:
            if s.startswith(a) and s.endswith(b) and len(s) > 2 and s.count(a) == 1 and s.count(b) == 1:
                s = s[1:-1].strip()
            if a == "‘":  # ’ is also the apostrophe (I’m, don’t): never removed on its own
                continue
            if a != b and s.count(a) != s.count(b):
                s = s.replace(a, "").replace(b, "").strip()
            elif a == b and s.count(a) % 2:
                s = s.replace(a, "").strip()
    s = re.sub(r"([!?][»”“\"’]?)\s*,", r"\1", s)
    if not s:
        return None
    if lang == "es":
        # every ¿ closed by a ? after it (a tag question such as «…, ¿verdad?» is whole), and no ? without its ¿
        for o, c in (("¿", "?"), ("¡", "!")):
            depth = 0
            for ch in s:
                depth += (ch == o) - (ch == c)
                if depth < 0:
                    return None
            if depth:
                return None
    m = LETTER.search(s)
    if not m:
        return None
    i = m.start()
    return s[:i] + s[i].upper() + s[i + 1:]


def tidy_units(pairs):
    """The units of a tidied phrase: no dash or stray quote before the first, no punctuation after the last."""
    pairs = [list(p) for p in pairs]
    a = re.sub(r"^[—–\-«“\"„(]+", "", pairs[0][0])
    m = LETTER.search(a)
    if m:
        a = a[:m.start()] + a[m.start()].upper() + a[m.start() + 1:]
    pairs[0][0] = a or pairs[0][0]
    z = re.sub(r"[\s,;:.…—–\-»”“\")]+$", "", pairs[-1][0])
    pairs[-1][0] = z or pairs[-1][0]
    return [p for p in pairs if p[0]]


def first_word(text):
    for t in text.split():
        w = re.sub(r"^[^\w]+|[^\w]+$", "", t, flags=re.U)
        if w:
            return w
    return ""


def last_word(text):
    for t in reversed(text.split()):
        w = re.sub(r"^[^\w]+|[^\w]+$", "", t, flags=re.U)
        if w:
            return w
    return ""


def standalone(raw, lang):
    """Rejects pieces that need their sentence: they open with a dependent word or stop mid-clause."""
    fw, lw = first_word(raw), last_word(raw)
    if fw and fw[0].islower() and fw.lower() in DEPENDENT[lang]:
        return "opens dependent"
    if lw.lower() in DANGLING[lang] and not re.search(r"[.!?…»”]$", raw.strip()):
        return "ends mid-clause"
    if "[" in raw or "]" in raw:
        return "stage direction"
    if raw.rstrip().endswith(":") or re.match(r"^\W*[A-ZÁÉÍÓÚÑ][\w .'’-]{0,30}:\s", raw):
        return "label or lead-in"
    toks = [t for t in raw.split() if letters(t)]
    caps = sum(1 for k, t in enumerate(toks) if k and re.match(r"^[«“\"(¿¡]*[A-ZÁÉÍÓÚÑÜ]", t))
    if toks and caps * 2 > len(toks):
        return "mostly names"
    return None


def speech_inside(f, p):
    """A tidied phrase that still holds a speech tag or broken-off speech: not for the gates."""
    if re.search(r"[—–]", f):  # Spanish «—dijo él—», English interruptions («here—!»); Lithuanian helpers use – freely
        return "speech tag or broken-off speech"
    for s in (f, p):
        if "…" in s or "..." in s:
            return "speech tag or broken-off speech"
        # a quotation inside is fine only at the end («La llamaban «lluvia de peces»»), not before a tag
        if any(q in s for q in "«»“”„\"") and not re.search(r"[»”“\"]$", s):
            return "speech tag or broken-off speech"
    return None


def key(*parts):
    return hashlib.sha1("|".join(parts).encode("utf-8")).hexdigest()[:10]


def sentences_of(data, target):
    out = {}
    rows = list(data.get("sentences") or [])
    for p in data.get("paragraphs") or []:
        if isinstance(p, dict):
            rows += p.get("sentences") or []
    for s in rows:
        if isinstance(s, dict) and isinstance(s.get(target), str) and s.get("units"):
            out.setdefault(re.sub(r"\s+", " ", s[target]).strip(), s["units"])
    return out


def piece_units(units, pieces):
    """Splits a sentence's units over its pieces (the pieces were cut between units)."""
    out, k = [], 0
    for piece in pieces:
        want, got = re.sub(r"\s+", " ", piece).strip(), []
        text = ""
        while k < len(units) and len(text) < len(want):
            got.append(units[k]); text = (text + " " + units[k][0]).strip(); k += 1
        out.append(got if text == want else None)
    return out


def validate(od):
    """The starter decks' rules (english-world tests/phrase-set-check.ts) and the tidying, for every deck written."""
    ids = set()
    for f in od.glob("*.json"):
        if f.name in ("index.json", "report.json"):
            continue
        for it in json.loads(f.read_text())["items"]:
            assert it["id"] not in ids, it["id"]
            ids.add(it["id"])
            assert " ".join(it["words"]) == it["f"] and 2 <= len(it["words"]) <= 7 and len(it["f"]) <= 40, it
            assert it["p"].strip() and len(it["t"]) == len(it["words"]), it
            last = 0
            for a, b in it["t"]:
                assert a >= last - 0.001 and b > a, it
                last = b
            assert re.match(r"^ph-[0-9a-f]{10}\.mp3$", it["fClip"]) and re.match(r"^ph-[0-9a-f]{10}\.mp3$", it["pClip"]), it
            units = it.get("u") or [[u["en"], u["lt"]] for u in it.get("units", [])]
            assert not units or " ".join(u[0] for u in units) == it["f"], it
            m = LETTER.search(it["f"])
            assert m and not it["f"][m.start()].islower(), it
            assert not re.search(r"[,;:.…—–-]$", it["f"]), it
            assert not speech_inside(it["f"], it["p"]), it


def build(course, set_id, out, mode=None):
    cfg = SETS[set_id]
    mode = mode or cfg["mode"]
    tgt, hlp = cfg["target"], cfg["helper"]
    pub = Path(course) / "public"
    od = Path(out) / set_id
    od.mkdir(parents=True, exist_ok=True)
    for old in od.glob("*.json"):  # a text that has no phrases any more must not keep an old deck
        old.unlink()
    cuts, index, seen, review = [], [], set(), []
    rej = collections.Counter()
    examples = collections.defaultdict(list)
    clip_names = {}
    total = kept = 0
    for section in ("stories", "knygos"):
        sd = pub / section
        cfgfile = sd / "audio" / "config.json"
        if not cfgfile.exists():
            continue
        acfg = json.loads(cfgfile.read_text())
        suffix = ".phrases.json" if mode == "phrases" else ".json"
        for tf in sorted((sd / "audio" / "timing").glob("*" + suffix)):
            fid = tf.name[: -len(suffix)]
            if mode == "lines" and fid.endswith(".phrases"):
                continue
            dfile = sd / "data" / (fid + ".json")
            wfile = sd / "audio" / "word-timing" / tf.name
            if not dfile.exists() or not wfile.exists():
                continue
            timing = json.loads(tf.read_text())
            data = json.loads(dfile.read_text())
            words = json.loads(wfile.read_text())
            wmap = {}
            for ln in words.get("lines", []):
                if ln.get("language", tgt) == tgt:
                    wmap[(ln["sentence_id"], ln.get("phrase", 0) or 0)] = ln["w"]
            units_by_text = sentences_of(data, tgt)
            # pair helper and target cues
            cues = collections.OrderedDict()
            for c in timing.get("timeline", []):
                if c.get("notice") or c.get("sentence") == "title" or str(c.get("sentence_id", "")).endswith("-title"):
                    continue
                sid = c.get("sentence_id")
                if not sid or re.search(r"-(intro|about)", sid):
                    continue
                cues.setdefault((sid, c.get("phrase", 0) or 0), {})[c["language"]] = c
            by_sentence = collections.defaultdict(list)
            for (sid, ph), pair in cues.items():
                by_sentence[sid].append((ph, pair))
            if mode == "phrases":
                easy = ".easy" in fid
                folders = acfg.get("easy", acfg) if easy and isinstance(acfg.get("easy"), dict) else acfg
                base = folders.get("phraseBaseUrl") or acfg.get("phraseBaseUrl")
                audio_file = cfg.get("phrase_mp3", "{id}.phrases.mp3").format(id=fid, chapter=re.sub(r"\.easy$", "", fid))
            else:
                folders = acfg.get("easy", acfg) if ".easy" in fid and isinstance(acfg.get("easy"), dict) else acfg
                base = folders.get("baseUrl")
                audio_file = f"{fid}.mp3"
            if not base:
                continue
            src_url = f"{base.rstrip('/')}/{audio_file}"
            group = re.sub(r"(-\d+)?(\.easy)?$", "", fid)
            items = []
            for sid, parts in by_sentence.items():
                parts.sort()
                pieces = [p[tgt]["text"] for _, p in parts if tgt in p]
                whole = re.sub(r"\s+", " ", " ".join(pieces)).strip()
                units = units_by_text.get(whole)
                pu = piece_units(units, pieces) if units else [None] * len(pieces)
                for (ph, pair), u in zip([x for x in parts if tgt in x[1]], pu):
                    total += 1
                    if hlp not in pair:
                        rej["no helper"] += 1; continue
                    raw, hraw = pair[tgt]["text"], pair[hlp]["text"]
                    n = word_count(raw)
                    if not MIN_WORDS <= n <= MAX_WORDS:
                        rej["length"] += 1; continue
                    why = standalone(raw, tgt)
                    if why:
                        rej[why] += 1
                        if len(examples[why]) < 25:
                            examples[why].append(raw)
                        continue
                    f, p = tidy(raw, tgt), tidy(hraw, cfg["prompt"])
                    if not f or not p:
                        rej["half a question or empty"] += 1
                        if len(examples["half a question or empty"]) < 25:
                            examples["half a question or empty"].append(raw)
                        continue
                    why = speech_inside(f, p)
                    if why:
                        rej[why] += 1
                        if len(examples[why]) < 25:
                            examples[why].append(raw)
                        continue
                    if len(f) > 40:  # the gates show up to 40 characters (tests/phrase-set-check.ts)
                        rej["over 40 characters"] += 1; continue
                    if word_count(hraw) > 12:
                        rej["helper too long"] += 1; continue
                    norm = re.sub(r"[^\w ]", "", f.lower())
                    if norm in seen:
                        rej["duplicate"] += 1; continue
                    w = wmap.get((sid, ph))
                    toks = raw.split()
                    idx = [k for k, t in enumerate(toks) if letters(t)]
                    shown = f.split()
                    if not w or len(w) != len(toks) or len(shown) != len(idx):
                        rej["no word timing"] += 1; continue
                    seen.add(norm)
                    tc, hc = pair[tgt], pair[hlp]
                    t0 = max(0.0, tc["start"] - 0.08)
                    t1 = tc["end"] + 0.12
                    tempo = cfg["tempo"]  # the target narration was recorded at 0.75x; 1.2 makes it 0.9x, like the phrase decks
                    lead = tc["start"] - t0
                    t = [[round((w[k][0] + lead) / tempo, 2), round((w[k][1] + lead) / tempo, 2)] for k in idx]
                    if any(b <= a for a, b in t) or any(t[k][0] < t[k - 1][1] - 0.001 for k in range(1, len(t))):
                        seen.discard(norm); rej["word timing out of order"] += 1; continue
                    fclip = clip_names.setdefault((tgt, f), f"ph-{key('course', set_id, tgt, f)}.mp3")
                    pclip = clip_names.setdefault((hlp, p, set_id), f"ph-{key('course', set_id, 'helper', p)}.mp3")
                    my_cuts = [{"clip": clip, "src": src_url, "start": round(max(0.0, cue["start"] - 0.08), 3),
                                "end": round(cue["end"] + 0.12, 3), "tempo": tmp}
                               for clip, cue, tmp in ((fclip, tc, tempo), (pclip, hc, 1.0))]
                    item = {"id": f"{set_id}-c{key(fid, sid, str(ph))[:8]}", "f": f, "p": p, "topic": group,
                            "words": shown, "t": t, "fClip": fclip, "pClip": pclip,
                            "src": f"{fid}#{sid}" + (f"/{ph}" if ph else ""), "_whole": len(pieces) == 1,
                            "_raw": raw, "_praw": hraw, "_cuts": my_cuts}
                    if u:
                        pairs_ = [[x[0], x[1]] for x in u]
                        if [x[0] for x in pairs_] and " ".join(x[0] for x in pairs_) == re.sub(r"\s+", " ", raw).strip():
                            pairs_ = tidy_units(pairs_)
                            if " ".join(x[0] for x in pairs_) != f:
                                pairs_ = None
                        else:
                            pairs_ = None
                        if pairs_:
                            item["u" if cfg["units"] == "pairs" else "units"] = pairs_ if cfg["units"] == "pairs" else \
                                [{"en": a, "lt": b} for a, b in pairs_]
                    items.append(item)
            # best first: whole sentences, then pieces that began with a capital, then the rest; at most PER_TEXT
            items.sort(key=lambda it: (not it["_whole"], not it["_raw"][:1].isupper(), it["src"]))
            if len(items) > PER_TEXT:
                rej["over the per-text cap"] += len(items) - PER_TEXT
                items = items[:PER_TEXT]
            if not items:
                continue
            kept += len(items)
            for it in items:
                cuts.extend(it["_cuts"])
            review.extend({"text": fid, "raw": it["_raw"], "f": it["f"], "praw": it["_praw"], "p": it["p"],
                           "whole": it["_whole"]} for it in items)
            items = [{k: v for k, v in it.items() if not k.startswith("_")} for it in items]
            (od / f"{fid}.json").write_text(json.dumps({"id": fid, "section": "books" if section == "knygos" else section, "items": items},
                                                       ensure_ascii=False, separators=(",", ":")))
            index.append({"id": fid, "section": "books" if section == "knygos" else section, "group": group, "n": len(items)})
    validate(od)
    uniq = {}
    for c in cuts:
        uniq.setdefault(c["clip"], c)
    with open(od / "cuts.jsonl", "w") as fh:
        for c in uniq.values():
            fh.write(json.dumps(c) + "\n")
    (od / "index.json").write_text(json.dumps({"set": set_id, "foreign": cfg["foreign"], "prompt": cfg["prompt"],
                                               "speed": 0.9, "texts": index}, ensure_ascii=False))
    with open(od / "review.jsonl", "w") as fh:
        for r in review:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    report = {"set": set_id, "candidates": total, "kept": kept, "texts": len(index), "clips": len(uniq),
              "rejected": dict(rej.most_common()), "examples": examples}
    (od / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
    print(json.dumps({k: v for k, v in report.items() if k != "examples"}, ensure_ascii=False))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--course", required=True)
    ap.add_argument("--set", required=True, choices=sorted(SETS))
    ap.add_argument("--mode", choices=["phrases", "lines"])
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    build(a.course, a.set, a.out, a.mode)
