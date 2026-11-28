#!/usr/bin/env bash
set -euo pipefail
[[ $# == 1 ]] || { echo "Usage: whisper.sh /path/to/town-list.json" >&2; exit 2; }
python3 - "$1" <<'PY'
import json
import os
from pathlib import Path
import subprocess
import sys
import wave

source = Path(sys.argv[1]).resolve()
rows = json.loads(source.read_text())
town = rows[0]["town"] if rows else None
if town not in ("mh", "pc") or any(row["town"] != town for row in rows):
    raise SystemExit("Pass a nonempty list for one town.")
language = "es" if town == "pc" else "en"
model = os.environ.get("WORLD_WHISPER_MODEL", "/Users/gabrieledirmontaite/english-world/voicing/models/ggml-large-v3-turbo-q5_0.bin")
binary = os.environ.get("WORLD_WHISPER_CLI", "/opt/homebrew/bin/whisper-cli")
target = source.with_name(town + "-whisper-transcripts.json")
previous = {r["audioKey"]: r for r in json.loads(target.read_text()) if not r.get("error")} if target.exists() else {}
ordered = sorted(rows, key=lambda row: (not row["inScope"], not row["situation"].startswith("p30-")))
keys = list(dict.fromkeys(row["audioKey"] for row in ordered if row["clip"]))
wav = source.parent / "wav"
raw = source.parent / "whisper-raw" / town
raw.mkdir(parents=True, exist_ok=True)

def save():
    temp = target.with_suffix(".tmp")
    temp.write_text(json.dumps([previous[k] for k in keys if k in previous], ensure_ascii=False, indent=2) + "\n")
    temp.replace(target)

pending = [key for key in keys if key not in previous or
           not (raw / (key + ".json")).exists() or
           (raw / (key + ".json")).stat().st_mtime < (wav / (key + ".wav")).stat().st_mtime]
cpu = os.environ.get("WORLD_WHISPER_CPU") == "1"
compact = cpu and os.environ.get("WORLD_WHISPER_FULL_CONTEXT") != "1"
# Short clips can use a smaller encoder window on CPU. Round up with at least 1.5 seconds of padding.
def context_size(key):
    with wave.open(str(wav / (key + ".wav"))) as clip:
        frames = clip.getnframes()
    return min(1500, max(128, ((frames + 24000 + 20479) // 20480) * 64))

def batches():
    batch = []
    size = 0
    priority = {row["audioKey"] for row in rows if row["situation"].startswith("p30-")}
    sizes = {key: context_size(key) if compact else 0 for key in pending}
    for key in sorted(pending, key=lambda key: (key not in priority, sizes[key])):
        context = sizes[key]
        if batch and (len(batch) >= 24 or context != size):
            yield size, batch
            batch = []
        size = context
        batch.append(key)
    if batch:
        yield size, batch

for context, batch in batches():
    args = ["nice", "-n", "15", binary, "-m", model, "-l", language, "-oj", "-np", "-mc", "0"]
    if cpu:
        args.append("-ng")
    if context:
        args += ["-ac", str(context)]
    threads = os.environ.get("WORLD_WHISPER_THREADS")
    if threads:
        args += ["-t", threads]
    with (raw / "whisper.log").open("a") as log:
        subprocess.run(args + [str(wav / (key + ".wav")) for key in batch] +
                       [part for key in batch for part in ("-of", str(raw / key))],
                       stdout=log, stderr=log, check=True)
    for key in batch:
        try:
            result = json.loads((raw / (key + ".json")).read_text())
        except (FileNotFoundError, ValueError) as error:
            previous[key] = {"audioKey": key, "text": "", "error": str(error)}
            continue
        text = " ".join(segment["text"].strip() for segment in result["transcription"]).strip()
        previous[key] = {"audioKey": key, "text": text, "audioContext": context or "full"}
    save()
    print(f"{len(previous)}/{len(keys)} {town} Whisper clips", flush=True)
save()
PY
