#!/usr/bin/env bash
set -euo pipefail
[[ $# == 1 ]] || { echo "Usage: to-wav.sh /path/to/town-list.json" >&2; exit 2; }
python3 - "$1" <<'PY'
import concurrent.futures
import json
from pathlib import Path
import subprocess
import sys

source = Path(sys.argv[1])
wav = source.resolve().parent / "wav"
wav.mkdir(exist_ok=True)
clips = {row["audioKey"]: row.get("clipParts", [row["clip"]]) for row in json.loads(source.read_text()) if row["clip"]}

def convert(item):
    key, sources = item
    if any(not Path(clip).is_file() for clip in sources):
        raise FileNotFoundError(f"{key} requires local clip files")
    target = wav / (key + ".wav")
    if target.is_file() and target.stat().st_mtime >= max(Path(clip).stat().st_mtime for clip in sources):
        return
    temporary = wav / (key + "." + source.stem + ".tmp.wav")
    inputs = [argument for clip in sources for argument in ("-i", clip)]
    concat = []
    if len(sources) > 1:
        filters = ";".join(f"[{i}:a]aresample=16000,aformat=channel_layouts=mono[a{i}]" for i in range(len(sources)))
        joined = "".join(f"[a{i}]" for i in range(len(sources)))
        concat = ["-filter_complex", f"{filters};{joined}concat=n={len(sources)}:v=0:a=1"]
    subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y"] + inputs + concat +
                   ["-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", str(temporary)], check=True)
    temporary.replace(target)

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as workers:
    for _ in workers.map(convert, clips.items()):
        pass
print(f"{len(clips)} WAV clips in {wav}")
PY
