#!/usr/bin/env bash
set -euo pipefail
[[ $# == 1 ]] || { echo "Usage: whisper.sh /path/to/town-list.json" >&2; exit 2; }
tool_directory=$(cd -- "$(dirname -- "$0")" && pwd)
exec python3 "$tool_directory/whisper-sanity.py" "$1" --threads "${WORLD_WHISPER_THREADS:-4}"
