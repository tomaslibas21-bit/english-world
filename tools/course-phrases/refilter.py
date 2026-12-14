#!/usr/bin/env python3
"""Applies build_phrases.py's later rules to decks that are already published, without building them again.

    python3 refilter.py <deck folder: the course's public/game-phrases/<set>>

Only takes phrases out (no new clips to cut): a phrase with a speech tag or broken-off speech in it
(build_phrases.speech_inside), and a text left with none. Rewrites the decks and index.json in place and
prints what it took out. A full rebuild with build_phrases.py gives the same rules, with other phrases in place.
"""
import collections, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_phrases import speech_inside  # noqa: E402


def refilter(folder):
    folder = Path(folder)
    index = json.loads((folder / "index.json").read_text())
    dropped, examples, texts = collections.Counter(), [], []
    for entry in index["texts"]:
        path = folder / f"{entry['id']}.json"
        deck = json.loads(path.read_text())
        kept = []
        for item in deck["items"]:
            why = speech_inside(item["f"], item["p"])
            if why:
                dropped[why] += 1
                if len(examples) < 12:
                    examples.append(item["f"])
            else:
                kept.append(item)
        if not kept:
            path.unlink()
            dropped["texts left empty"] += 1
            continue
        if len(kept) != len(deck["items"]):
            deck["items"] = kept
            path.write_text(json.dumps(deck, ensure_ascii=False, separators=(",", ":")))
        texts.append({**entry, "n": len(kept)})
    before = sum(t["n"] for t in index["texts"])
    index["texts"] = texts
    (folder / "index.json").write_text(json.dumps(index, ensure_ascii=False))
    after = sum(t["n"] for t in texts)
    print(json.dumps({"set": index.get("set"), "phrases": [before, after], "texts": len(texts),
                      "dropped": dict(dropped), "examples": examples}, ensure_ascii=False))


if __name__ == "__main__":
    for arg in sys.argv[1:]:
        refilter(arg)
