"""Review Puerto Colibrí voice takes locally with Whisper large-v3 turbo."""
import argparse
from array import array
import json
import re
import subprocess
import tempfile
import time
import unicodedata
import wave
from pathlib import Path

WHISPER = "/opt/homebrew/bin/whisper-cli"
MODEL = Path.home() / "english-world/voicing/models/ggml-large-v3-turbo-q5_0.bin"
LANGUAGES = ("es", "en", "lt")

LETTER_NAMES = {
    "a": "a", "be": "b", "ce": "c", "de": "d", "e": "e", "efe": "f",
    "ge": "g", "hache": "h", "i": "i", "jota": "j", "ka": "k", "ele": "l",
    "eme": "m", "ene": "n", "eñe": "ñ", "o": "o", "pe": "p", "cu": "q",
    "erre": "r", "ere": "r", "ese": "s", "te": "t", "u": "u", "uve": "v",
    "ve": "v", "equis": "x", "ye": "y", "zeta": "z", "zeda": "z",
    "be larga": "b", "ve corta": "v", "ve chica": "v", "ve pequeña": "v",
    "v corta": "v", "v chica": "v", "be corta": "v", "be chica": "v",
    "b corta": "v", "b chica": "v", "vechica": "v", "vecorta": "v",
    "uve doble": "w", "doble uve": "w", "doble ve": "w", "doble u": "w",
    "i griega": "y",
}
LETTER_NAMES.update({letter: letter for letter in "abcdefghijklmnñopqrstuvwxyz"})
# These are the only written numbers in the batch, both in Spanish.
AMOUNTS = {
    ("treinta", "y", "cinco"): "35",
    ("cuarenta", "y", "cinco"): "45",
}


def words(text):
    return tuple(re.findall(r"[^\W_]+", unicodedata.normalize("NFC", text).casefold()))


def comparable(text, target):
    tokens = words(text)
    if not target["spelling"]:
        return normalize_amounts(tokens, target["language"])

    prefix = words(re.split(r"[.:]", target["expected"], maxsplit=1)[0])
    # Keep the introduction in the comparison, then map each letter name independently.
    sequence = list(tokens[:len(prefix)])
    i = len(prefix)
    while i < len(tokens):
        name = " ".join(tokens[i:i + 2])
        if name in LETTER_NAMES:
            sequence.append(LETTER_NAMES[name])
            i += 2
        else:
            sequence.append(LETTER_NAMES.get(tokens[i], "?" + tokens[i]))
            i += 1
    return tuple(sequence)


def normalize_amounts(tokens, language):
    if language != "es":
        return tokens
    normalized = []
    i = 0
    while i < len(tokens):
        amount = AMOUNTS.get(tokens[i:i + 3])
        if amount is not None:
            normalized.append(amount)
            i += 3
        else:
            token = tokens[i]
            normalized.append(str(int(token)) if token.isdecimal() else token)
            i += 1
    return tuple(normalized)


def distance(left, right):
    """Word or letter edit distance, used only to rank unresolved takes."""
    row = list(range(len(right) + 1))
    for i, a in enumerate(left, 1):
        next_row = [i]
        for j, b in enumerate(right, 1):
            next_row.append(min(row[j] + 1, next_row[-1] + 1, row[j - 1] + (a != b)))
        row = next_row
    return row[-1]


def run(*args):
    result = subprocess.run(args, text=True, capture_output=True)
    if result.returncode:
        detail = result.stderr.strip().splitlines()[-1:] or result.stdout.strip().splitlines()[-1:]
        raise RuntimeError(f"{Path(args[0]).name} exited {result.returncode}: {' '.join(detail)}")
    return result


def wait_for_memory():
    while True:
        status = run("/usr/bin/memory_pressure").stdout
        free = re.search(r"System-wide memory free percentage:\s*(\d+)%", status)
        if not free:
            raise RuntimeError("Could not read free memory from memory_pressure.")
        if int(free[1]) >= 25:
            return
        print(f"Free memory is {free[1]}%. Waiting for 25%.", flush=True)
        time.sleep(10)


def prepare_audio(source, wav):
    run("ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(source), "-ac", "1", "-ar", "16000",
        "-c:a", "pcm_s16le", str(wav))
    with wave.open(str(wav), "rb") as audio:
        params = audio.getparams()
        samples = array("h", audio.readframes(audio.getnframes()))
    first = next((i for i, sample in enumerate(samples) if abs(sample) >= 164), len(samples))
    if first == len(samples):
        raise RuntimeError("No audio above the silence threshold (-46 dBFS).")
    last = len(samples) - next(i for i, sample in enumerate(reversed(samples)) if abs(sample) >= 164)
    rate = params.framerate
    start = max(0, first - int(0.10 * rate)) if first >= 0.35 * rate else 0
    end = min(len(samples), last + int(0.15 * rate)) if len(samples) - last >= 0.35 * rate else len(samples)
    if start or end < len(samples):
        with wave.open(str(wav), "wb") as audio:
            audio.setparams(params)
            audio.writeframes(samples[start:end].tobytes())
    return len(samples) / rate, start / rate, end / rate


def spelling_pieces(wav, seconds, *, preferred=6):
    scan = run("ffmpeg", "-nostdin", "-hide_banner", "-i", str(wav),
               "-af", "silencedetect=noise=-38dB:d=0.18", "-f", "null", "-")
    silences = re.findall(r"silence_start: ([\d.]+).*?silence_end: ([\d.]+)", scan.stderr, re.S)
    cuts = [(float(start) + float(end)) / 2 for start, end in silences]
    boundaries = [0.0]
    while seconds - boundaries[-1] > 8:
        start = boundaries[-1]
        candidates = [cut for cut in cuts if start + 3 <= cut <= min(start + 8, seconds - 3)]
        if not candidates:
            raise RuntimeError(f"No silence for a 3–8 s split after {start:.2f} s.")
        boundaries.append(min(candidates, key=lambda cut: abs(cut - start - preferred)))
    boundaries.append(seconds)

    pieces = []
    with wave.open(str(wav), "rb") as audio:
        params = audio.getparams()
        rate = params.framerate
        for index, (start, end) in enumerate(zip(boundaries, boundaries[1:]), 1):
            path = wav.with_suffix(f".{index:02}.wav")
            start_frame, end_frame = round(start * rate), round(end * rate)
            audio.setpos(start_frame)
            with wave.open(str(path), "wb") as piece:
                piece.setparams(params)
                piece.writeframes(audio.readframes(end_frame - start_frame))
            pieces.append((path, {"start": round(start, 3), "end": round(end, 3)}))
    return pieces


def duration_window(target, expected):
    if target["spelling"]:
        length = len(expected) - (2 if expected[:2] == ("se", "escribe") else 1)
        return 0.25 * length, 1.65 * length + 2, 0.95 * length + 1
    length = len(words(target["expected"]))
    return max(0.25, 0.10 * length), 0.8 * length + 1.2, 0.34 * length + 0.2


def review(target, takes, output, *, first_takes=False):
    expected = comparable(target["expected"], target)
    low, high, typical = duration_window(target, expected)
    for take in takes:
        if take.get("transcript") is None:
            continue
        heard = comparable(take["transcript"], target)
        take["comparison"] = list(heard)
        take["edits"] = distance(expected, heard)
        take["exact"] = expected == heard
        take["saneDuration"] = low <= take["seconds"] <= high

    ranked = sorted((take for take in takes if take.get("transcript") is not None),
                    key=lambda take: (take["edits"], not take["saneDuration"],
                                      abs(take["seconds"] - typical), take["id"]))
    pick = next((take for take in ranked if take["exact"] and take["saneDuration"]), None)
    closest = ranked[0] if ranked and pick is None else None
    keep_first = bool(pick and not first_takes and pick["id"] == f'{target["key"]}_first')
    why = "No transcript available."
    pick_audio = None
    if pick:
        why = "Exact transcript and sane duration."
        if pick.get("pieces") and pick["transcript"] == pick.get("wholeTranscript"):
            why += " The whole-clip transcript verifies this first take."
        if sum(take["exact"] and take["saneDuration"] for take in ranked) > 1:
            why += " Of the exact takes, this was closest to the reference pace (take order breaks ties)."
        pick_audio = Path(pick["source"])
        if pick["trimmed"] and not keep_first:
            trim_dir = output / "trimmed"
            trim_dir.mkdir(exist_ok=True)
            trimmed = trim_dir / f'{pick["id"]}.mp3'
            temporary = trimmed.with_suffix(".tmp.mp3")
            run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", str(pick["start"]),
                "-i", str(pick_audio), "-t", str(pick["seconds"]), "-ar", "24000", "-ac", "1",
                "-b:a", "40k", str(temporary))
            temporary.replace(trimmed)
            pick_audio = trimmed
            why += " Long silence at the edges was trimmed."
    elif closest:
        why = f'Closest take has {closest["edits"]} {"letter/prefix" if target["spelling"] else "word"} edit(s).'
        if not closest["saneDuration"]:
            why += f" Its duration is outside {low:.2f}–{high:.2f} s."
    return {
        "key": target["key"], "language": target["language"], "voice": target["voice"],
        "expected": target["expected"], "expectedComparison": list(expected), "spelling": target["spelling"],
        "keepFirstTake": keep_first,
        "pick": pick["id"] if pick and not keep_first else None,
        "audio": str(pick_audio) if pick_audio else None,
        "seconds": (pick["originalSeconds"] if keep_first else pick["seconds"]) if pick else None,
        "closest": closest["id"] if closest else None,
        "why": why, "takes": takes,
    }


def prefer_spelling_check(target, previous, retry):
    """Choose a complete decode per take without mixing pieces from different splits."""
    expected = comparable(target["expected"], target)

    def edits(take):
        transcript = take.get("transcript")
        return distance(expected, comparable(transcript, target)) if transcript is not None else float("inf")

    if edits(retry) < edits(previous):
        best, alternate = retry, previous
    else:
        best, alternate = previous, retry
    best["alternateSpelling"] = {k: alternate[k] for k in ("pieces", "transcript", "error") if k in alternate}
    return best


def piece_listing(pieces):
    return " | ".join(f'{p["start"]:.2f}–{p["end"]:.2f} s {p.get("transcript") or p.get("error") or "(empty)"}'
                      for p in pieces)


def write_reports(output, reports, first_takes):
    picked = sum(report["pick"] is not None for report in reports)
    kept = sum(report["keepFirstTake"] for report in reports)
    unresolved = len(reports) - picked - kept
    summary = f"{picked} exact picks, {unresolved} unresolved across {len(reports)} keys."
    if kept:
        summary = f"{picked} exact picks, {kept} keep first take, {unresolved} unresolved across {len(reports)} keys."
    heading = "Existing first takes" if first_takes else "Batch review"
    markdown = [f"# Puerto Colibrí voice picks · {heading}", "", summary, "",
                f"Whisper model {MODEL.name}."]
    for report in reports:
        markdown.extend(["", f'## {report["key"]} · {report["voice"]} ({report["language"]})', "",
                         f'Expected — {report["expected"]}', ""])
        if report["spelling"]:
            markdown.extend([f'Expected sequence — {" ".join(report["expectedComparison"])}', ""])
        for take in report["takes"]:
            label = f'- {take["id"]}'
            if take.get("transcript") is None:
                markdown.append(f'{label} — {take["error"]}')
                continue
            verdict = "exact" if take["exact"] else f'{take["edits"]} edit(s)'
            if not take["saneDuration"]:
                verdict += ", duration outside range"
            trimmed = f', trimmed from {take["originalSeconds"]:.2f} s' if take["trimmed"] else ""
            markdown.append(f'{label} — {take["seconds"]:.2f} s{trimmed}, {verdict}. '
                            f'Whisper — {take["transcript"] or "(empty transcript)"}')
            if report["spelling"]:
                markdown.append(f'  Recognized sequence — {" ".join(take["comparison"])}')
                if "pieces" in take:
                    markdown.append(f'  Pieces — {piece_listing(take["pieces"])}')
                alternate = take.get("alternateSpelling", {})
                if alternate.get("pieces"):
                    markdown.append(f'  Alternate split — {piece_listing(alternate["pieces"])}')
        if report["keepFirstTake"]:
            result = "Keep first take"
        else:
            result = f'Pick {report["pick"]}' if report["pick"] else "Unresolved"
        if report["closest"]:
            result += f' · closest {report["closest"]}'
        markdown.extend(["", f'**{result}.** {report["why"]}'])
    for name, contents in (
        ("picks.json", json.dumps({"model": str(MODEL), "firstTakes": first_takes, "keys": reports},
                                 ensure_ascii=False, indent=2) + "\n"),
        ("PICKS.md", "\n".join(markdown) + "\n"),
    ):
        temp = output / (name + ".tmp")
        temp.write_text(contents, encoding="utf-8")
        temp.replace(output / name)
    print(summary)
    print(f"Reports in {output}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("work", type=Path)
    parser.add_argument("--first-takes", action="store_true")
    scope = parser.add_mutually_exclusive_group()
    scope.add_argument("--spelled-only", action="store_true",
                       help="Reuse the existing report for other clips and retranscribe the spelling takes.")
    scope.add_argument("--retry-unresolved-spelling", action="store_true",
                       help="Try a second split for unresolved spelling keys in the existing report.")
    args = parser.parse_args()
    output = args.work / "first-takes" if args.first_takes else args.work
    targets = json.loads((args.work / "take-plan.json").read_text(encoding="utf-8"))
    if args.first_takes:
        targets = [target for target in targets if target["firstTake"]]
    output.mkdir(exist_ok=True)
    if not Path(WHISPER).is_file() or not MODEL.is_file():
        parser.exit(1, f"Whisper executable or model missing: {WHISPER}, {MODEL}\n")

    cached = {}
    if args.spelled_only or args.retry_unresolved_spelling:
        previous = json.loads((output / "picks.json").read_text(encoding="utf-8"))
        if previous["model"] != str(MODEL) or previous["firstTakes"] != args.first_takes:
            parser.error("Existing report has a different model or take scope.")
        cached = {report["key"]: report for report in previous["keys"]}

    by_key = {}
    retried = []
    preferred = 7.25 if args.retry_unresolved_spelling else 6
    with tempfile.TemporaryDirectory(prefix="pick-b48-", dir=output) as directory:
        pending = {(language, short): [] for language in LANGUAGES for short in (True, False)}
        wait_for_memory()
        for target in targets:
            key = target["key"]
            inputs = []
            if not args.first_takes:
                inputs.extend((take, args.work / "audio-es" / f"{take}.mp3") for take in target["takeIds"])
            if target["firstTake"]:
                inputs.append((f"{key}_first", Path(target["firstTake"])))
            if cached:
                old = cached.get(key, {})
                if (old.get("expected") != target["expected"] or old.get("language") != target["language"]
                        or [(t["id"], Path(t["source"])) for t in old.get("takes", [])] != inputs):
                    parser.error(f"Existing report does not match the take plan for {key}.")
                if not target["spelling"] or (args.retry_unresolved_spelling and (old["pick"] or old["keepFirstTake"])):
                    by_key[key] = old["takes"]
                    continue
                if args.retry_unresolved_spelling:
                    retried.append(target)
            by_key[key] = []
            for take_id, source in inputs:
                take = {"id": take_id, "source": str(source), "transcript": None}
                by_key[key].append(take)
                if not source.is_file():
                    take["error"] = "MP3 missing."
                    continue
                wav = Path(directory) / f"{take_id}.wav"
                try:
                    original, start, end = prepare_audio(source, wav)
                    pieces = spelling_pieces(wav, end - start, preferred=preferred) if target["spelling"] else []
                except RuntimeError as error:
                    take["error"] = str(error)
                    continue
                take.update(originalSeconds=original, start=start, seconds=end - start,
                            trimmed=start > 0 or end < original)
                if pieces:
                    take["pieces"] = [piece for _, piece in pieces]
                    pending[target["language"], True].extend((path, piece, "transcript") for path, piece in pieces)
                    if target.get("keepFirstTake"):
                        # Preserve independent evidence for the previously approved spelling take.
                        old_takes = cached.get(key, {}).get("takes", [])
                        old = next((t for t in old_takes if t["id"] == take_id), {})
                        whole = old.get("wholeTranscript") or (old.get("transcript") if "pieces" not in old else None)
                        if whole:
                            take["wholeTranscript"] = whole
                        else:
                            pending[target["language"], False].append((wav, take, "wholeTranscript"))
                else:
                    pending[target["language"], False].append((wav, take, "transcript"))

        for (language, short), files in pending.items():
            if not files:
                continue
            wait_for_memory()
            unit = "spelling pieces" if short else "whole takes"
            print(f"Transcribing {len(files)} {language} {unit} with Whisper large-v3 turbo.", flush=True)
            error = "Whisper did not produce a transcript file."
            # 448 encoder positions cover up to 8.96 s at 50 positions/s, including the full piece.
            # A single untimed decode per piece avoids repeated text from timestamp retries.
            context = ("-ac", "448", "-mc", "0", "-nt", "-nf") if short else ()
            try:
                run("nice", "-n", "10", WHISPER, "-m", str(MODEL), "-l", language, "-t", "2", "-p", "1",
                    "-ng", "-np", "-otxt", *context, *(str(wav) for wav, _, _ in files))
            except RuntimeError as failure:
                error = f"Whisper {language} run failed. {failure}"
            for wav, result, field in files:
                transcript = wav.with_suffix(".wav.txt")
                if transcript.is_file():
                    result[field] = " ".join(transcript.read_text(encoding="utf-8").split())
                else:
                    result["error"] = error

        for target in targets:
            if not target["spelling"]:
                continue
            for take in by_key[target["key"]]:
                if "pieces" not in take or take["transcript"] is not None:
                    continue
                failure = next((piece["error"] for piece in take["pieces"] if "error" in piece), None)
                if failure:
                    take["error"] = failure
                    continue
                joined = " ".join(piece["transcript"] for piece in take["pieces"]).strip()
                expected = comparable(target["expected"], target)
                take["transcript"] = joined
                whole = take.get("wholeTranscript")
                if whole and comparable(joined, target) != expected and comparable(whole, target) == expected:
                    take["transcript"] = whole

        for target in retried:
            key = target["key"]
            by_key[key] = [prefer_spelling_check(target, old, new)
                           for old, new in zip(cached[key]["takes"], by_key[key])]

        reports = [review(target, by_key[target["key"]], output, first_takes=args.first_takes)
                   for target in targets]
        write_reports(output, reports, args.first_takes)
    return int(any(take["transcript"] is None for report in reports for take in report["takes"]))


if __name__ == "__main__":
    raise SystemExit(main())
