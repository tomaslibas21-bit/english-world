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
    return result.stdout


def wait_for_memory():
    while True:
        status = run("/usr/bin/memory_pressure")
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


def duration_window(target, expected):
    if target["spelling"]:
        length = len(expected) - (2 if expected[:2] == ("se", "escribe") else 1)
        return 0.25 * length, 1.65 * length + 2, 0.95 * length + 1
    length = len(words(target["expected"]))
    return max(0.25, 0.10 * length), 0.8 * length + 1.2, 0.34 * length + 0.2


def review(target, takes, output, *, keep_first=False):
    expected = comparable(target["expected"], target)
    low, high, typical = duration_window(target, expected)
    for take in takes:
        if take.get("transcript") is None:
            continue
        heard = comparable(take["transcript"], target)
        take["comparison"] = list(heard)
        take["edits"] = distance(expected, heard)
        take["exact"] = bool(heard) and expected == heard
        take["saneDuration"] = low <= take["seconds"] <= high

    ranked = sorted((take for take in takes if take.get("transcript") is not None),
                    key=lambda take: (take["edits"], not take["saneDuration"],
                                      abs(take["seconds"] - typical), take["id"]))
    pick = None if keep_first else next((take for take in ranked if take["exact"] and take["saneDuration"]), None)
    closest = ranked[0] if ranked and pick is None and not keep_first else None
    why = "No transcript available."
    pick_audio = None
    if keep_first:
        why = "The first-take review approved this take. Skip this key during installation."
    elif pick:
        why = "Exact transcript and sane duration."
        if sum(take["exact"] and take["saneDuration"] for take in ranked) > 1:
            why += " Of the exact takes, this was closest to the reference pace (take order breaks ties)."
        pick_audio = Path(pick["source"])
        if pick["trimmed"]:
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
        "pick": pick["id"] if pick else None, "audio": str(pick_audio) if pick_audio else None,
        "seconds": pick["seconds"] if pick else None, "closest": closest["id"] if closest else None,
        "why": why, "takes": takes,
    }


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
    args = parser.parse_args()
    output = args.work / "first-takes" if args.first_takes else args.work
    targets = json.loads((args.work / "take-plan.json").read_text(encoding="utf-8"))
    if args.first_takes:
        targets = [target for target in targets if target["firstTake"]]
    output.mkdir(exist_ok=True)
    if not Path(WHISPER).is_file() or not MODEL.is_file():
        parser.exit(1, f"Whisper executable or model missing: {WHISPER}, {MODEL}\n")

    by_key = {}
    with tempfile.TemporaryDirectory(prefix="pick-b48-", dir=output) as directory:
        pending = {language: [] for language in LANGUAGES}
        wait_for_memory()
        for target in targets:
            key = target["key"]
            inputs = []
            if not args.first_takes:
                inputs.extend((take, args.work / "audio-es" / f"{take}.mp3") for take in target["takeIds"])
            if target["firstTake"]:
                inputs.append((f"{key}_first", Path(target["firstTake"])))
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
                except RuntimeError as error:
                    take["error"] = str(error)
                    continue
                take.update(originalSeconds=original, start=start, seconds=end - start,
                            trimmed=start > 0 or end < original)
                pending[target["language"]].append((wav, take))

        for language, files in pending.items():
            if not files:
                continue
            wait_for_memory()
            print(f"Transcribing {len(files)} {language} take(s) with Whisper large-v3 turbo.", flush=True)
            error = "Whisper did not produce a transcript file."
            try:
                run("nice", "-n", "10", WHISPER, "-m", str(MODEL), "-l", language, "-t", "2", "-p", "1",
                    "-ng", "-np", "-otxt", *(str(wav) for wav, _ in files))
            except RuntimeError as failure:
                error = f"Whisper {language} run failed. {failure}"
            for wav, take in files:
                transcript = wav.with_suffix(".wav.txt")
                if transcript.is_file():
                    take["transcript"] = " ".join(transcript.read_text(encoding="utf-8").split())
                else:
                    take["error"] = error

        reports = [review(target, by_key[target["key"]], output,
                          keep_first=not args.first_takes and target.get("keepFirstTake", False))
                   for target in targets]
        write_reports(output, reports, args.first_takes)
    return int(any(take["transcript"] is None for report in reports for take in report["takes"]))


if __name__ == "__main__":
    raise SystemExit(main())
