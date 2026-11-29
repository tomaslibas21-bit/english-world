#!/usr/bin/env python3
"""Audit local clip transcripts with full encoder context and measured audio boundaries.

Reuse an earlier transcript only when its words equal an authored line exactly. Pack missing and
suspect clips into <=27-second WAVs with silence between them. Accept only exact packed readings.
Re-run every non-exact or ambiguous packed reading on its own, with no target-text prompt.
"""
import argparse
import hashlib
import difflib
import json
import os
from pathlib import Path
import re
import subprocess
import wave

import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument('list', type=Path)
parser.add_argument('--threads', type=int, default=4)
parser.add_argument('--limit', type=int)
parser.add_argument('--individual', action='store_true')
parser.add_argument('--keys', type=Path)
parser.add_argument('--defer-misses', action='store_true')
args = parser.parse_args()
source = args.list.resolve()
output = source.parent
rows = json.loads(source.read_text())
town = rows[0]['town']
language = 'es' if town == 'pc' else 'en'
raw = output / 'sanity' / town
raw.mkdir(parents=True, exist_ok=True)
trimmed = raw / 'wav'
trimmed.mkdir(exist_ok=True)
model = os.environ.get('WORLD_WHISPER_MODEL', '/Users/gabrieledirmontaite/english-world/voicing/models/ggml-large-v3-turbo-q5_0.bin')
binary = os.environ.get('WORLD_WHISPER_CLI', '/opt/homebrew/bin/whisper-cli')
config = {'model': str(Path(model).resolve()), 'language': language, 'fullEncoderContext': True,
          'maxContext': 0, 'noFallback': True, 'noSpeechThreshold': 0.65, 'trimPaddingMs': [150, 200], 'version': 3}
config_hash = hashlib.sha256(json.dumps(config, sort_keys=True).encode()).hexdigest()

number_names = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen" if town == "mh" else "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve").split()

def norm(text):
    # Keep Spanish accents, ñ and all negations. Only capitalization/punctuation are presentation.
    tokens = re.findall(r"[\w]+(?:'\w+)*", text.lower().replace('’', "'"))
    return [number_names[int(token)] if token.isdigit() and int(token) < len(number_names) else token for token in tokens]

def atomic(file, data):
    temp = file.with_suffix(file.suffix + '.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    temp.replace(file)

def text_of(document):
    return ' '.join(segment['text'].strip() for segment in document['transcription']).strip()

def write_wav(file, samples):
    with wave.open(str(file), 'wb') as target:
        target.setparams((1, 2, 16000, len(samples), 'NONE', 'not compressed'))
        target.writeframes(samples.astype('<i2').tobytes())

listed = {}
for row in rows:
    if row.get('clip'):
        record = listed.setdefault(row['audioKey'], {'rows': [], 'texts': set(), 'scope': False})
        record['rows'].append(row)
        record['texts'].add(tuple(norm(row['say'])))
        record['texts'].add(tuple(norm(row['text'])))
        record['scope'] |= row['inScope']
legacy_file = output / f'{town}-whisper-transcripts.json'
legacy = {r['audioKey']: r for r in json.loads(legacy_file.read_text())} if legacy_file.exists() else {}
# Recover completed results from a stopped older run without relabeling their provenance.
for key in listed:
    candidate = output / 'whisper-raw' / town / (key + '.json')
    if key not in legacy and candidate.exists():
        try:
            legacy[key] = {'audioKey': key, 'text': text_of(json.loads(candidate.read_text())), 'audioContext': 'legacy'}
        except (ValueError, KeyError):
            pass
clean_file = output / f'{town}-whisper-clean-transcripts.json'
clean = {r['audioKey']: r for r in json.loads(clean_file.read_text())} if clean_file.exists() else {}
measurement_file = raw / "audio-measurements.json"
old_measurements = json.loads(measurement_file.read_text()) if measurement_file.exists() else {}
measurements = {}
pending = []
forced = set(json.loads(args.keys.read_text())) if args.keys else set()
for key, record in listed.items():
    wav = output / 'wav' / (key + '.wav')
    if not wav.exists():
        continue
    content = wav.read_bytes()
    digest = hashlib.sha256(content).hexdigest()
    with wave.open(str(wav)) as clip:
        assert (clip.getnchannels(), clip.getsampwidth(), clip.getframerate()) == (1, 2, 16000)
        audio = np.frombuffer(clip.readframes(clip.getnframes()), dtype='<i2').copy()
    frames = len(audio) // 160
    energy = np.sqrt(np.mean((audio[:frames * 160].astype(float).reshape(-1, 160) / 32768) ** 2, axis=1)) if frames else np.array([])
    active = np.flatnonzero(energy > max(0.006, float(energy.max(initial=0)) * 0.03))
    start = max(0, int(active[0] * 160) - 2400) if len(active) else 0
    end = min(len(audio), int((active[-1] + 1) * 160) + 3200) if len(active) else len(audio)
    # Internal silences are evidence only. Clause pauses remain part of the utterance.
    activity = energy > max(0.006, float(energy.max(initial=0)) * 0.03)
    silent = np.flatnonzero(np.diff(np.r_[False, ~activity, False].astype(int)))
    pauses = [[float(a / 100), float(b / 100)] for a, b in zip(silent[::2], silent[1::2]) if b-a >= 50 and a > 0 and b < frames]
    measurement = {'sha256': digest, 'duration': len(audio) / 16000, 'trimFrom': start / 16000,
                   'trimTo': end / 16000, 'pauses': pauses, 'clippedSamples': int(np.sum(np.abs(audio.astype(int)) >= 32760))}
    measurements[key] = measurement
    previous = clean.get(key)
    if args.keys and key not in forced:
        continue
    if not (args.individual and key in forced) and previous and previous.get('sha256') == digest and previous.get('configHash') == config_hash:
        continue
    earlier = legacy.get(key)
    if not (args.individual and key in forced) and earlier and not earlier.get('error') and tuple(norm(earlier['text'])) in record['texts']:
        clean[key] = {**earlier, 'sha256': digest, 'configHash': config_hash, 'method': 'legacy-exact', 'evidence': 'Earlier recognizer words exactly equal an authored line.'}
        continue
    # Older sample rows are audited where a transcript already exists. --all can supply a full older inventory.
    if not record['scope'] and key not in legacy:
        continue
    trim_file = trimmed / (key + '.wav')
    if not trim_file.exists() or old_measurements.get(key, {}).get("sha256") != digest:
        write_wav(trim_file, audio[start:end])
    single = raw / ('single-' + key + '.json')
    if single.exists() and single.stat().st_mtime >= trim_file.stat().st_mtime:
        clean[key] = {'audioKey': key, 'text': text_of(json.loads(single.read_text())), 'sha256': digest,
                      'configHash': config_hash, 'method': 'full-context-single', 'rawFile': str(single),
                      'previousText': legacy.get(key, {}).get('text')}
        continue
    pending.append(key)
atomic(raw / 'audio-measurements.json', measurements)
atomic(raw / 'settings.json', config)

def save():
    atomic(clean_file, [clean[key] for key in listed if key in clean])
    atomic(raw / 'progress.json', {'town': town, 'inScopeLocalClips': sum(r['scope'] for r in listed.values()),
        'inScopeTranscribed': sum(r['scope'] and key in clean for key, r in listed.items()),
        'olderTranscribed': sum(not r['scope'] and key in clean for key, r in listed.items()),
        'individualCheck': args.individual, 'remaining': sum(key not in clean or clean[key].get('configHash') != config_hash or (args.individual and clean[key].get('method') != 'full-context-single') for key in pending)})

save()
base = ['nice', '-n', '15', binary, '-ng', '-t', str(args.threads), '-m', model, '-l', language,
        '-ojf', '-np', '-mc', '0', '-nf', '-nth', '0.65']

def recognize(wav, prefix):
    result = prefix.with_suffix('.json')
    if result.exists() and result.stat().st_mtime >= wav.stat().st_mtime:
        return json.loads(result.read_text())
    with (raw / 'whisper.log').open('a') as log:
        sampling = ['-bs', '1', '-bo', '1'] if prefix.name.startswith('pack-') else []
        subprocess.run(base + sampling + [str(wav), '-of', str(prefix)], stdout=log, stderr=log, check=True)
    return json.loads(result.read_text())

def store_result(key, text, method, document, **extra):
    clean[key] = {'audioKey': key, 'text': text.strip(), 'sha256': measurements[key]['sha256'],
                  'configHash': config_hash, 'method': method, 'rawFile': str(document),
                  'previousText': legacy.get(key, {}).get('text'), **extra}

# Different sentences in one pack prevent a previous take priming the next voice of that same line.
order = sorted(pending, key=lambda key: hashlib.sha256(key.encode()).hexdigest())
if args.limit:
    order = order[:args.limit]
packs = []
while order:
    chosen = []; seconds = 0; texts = set()
    for key in list(order):
        duration = measurements[key]['trimTo'] - measurements[key]['trimFrom']
        if (chosen and (seconds + duration + 0.9 > 27 or texts & listed[key]['texts'])):
            continue
        chosen.append(key); seconds += duration + 0.9; texts |= listed[key]['texts']; order.remove(key)
        if args.individual or len(chosen) >= 8 or seconds > 25:
            break
    packs.append(chosen)

for index, keys in enumerate(packs):
    if args.individual:
        for key in keys:
            prefix = raw / ('single-' + key)
            result = recognize(trimmed / (key + '.wav'), prefix)
            store_result(key, text_of(result), 'full-context-single', prefix.with_suffix('.json'))
        save()
        print(f'{town}: individual {index+1}/{len(packs)}', flush=True)
        continue
    identity = hashlib.sha256((' '.join(key + measurements[key]['sha256'] for key in keys) + config_hash).encode()).hexdigest()[:16]
    pack = raw / ('pack-' + identity)
    pack_wav = pack.with_suffix('.wav')
    mapping = []; samples = []; position = 0
    for key in keys:
        with wave.open(str(trimmed / (key + '.wav'))) as clip:
            a = np.frombuffer(clip.readframes(clip.getnframes()), dtype='<i2')
        mapping.append({'audioKey': key, 'from': position/16000, 'to': (position+len(a))/16000})
        samples.extend([a, np.zeros(14400, dtype='<i2')]); position += len(a)+14400
    if not pack_wav.exists():
        write_wav(pack_wav, np.concatenate(samples))
    atomic(pack.with_suffix('.map.json'), mapping)
    document = recognize(pack_wav, pack)
    segments = {key: [] for key in keys}
    ambiguous = set()
    for segment in document['transcription']:
        first = segment['offsets']['from']/1000; last = segment['offsets']['to']/1000
        overlapping = [m for m in mapping if min(last,m['to'])-max(first,m['from']) > 0.04]
        if len(overlapping) != 1:
            ambiguous.update(m['audioKey'] for m in overlapping)
            continue
        owner = overlapping[0]
        # A timestamp extending past the next clip is unsuitable for automatic assignment.
        if first < owner['from']-0.2 or last > owner['to']+0.5:
            ambiguous.add(owner['audioKey'])
        segments[owner['audioKey']].append(segment['text'].strip())
    # Resolve merged ASR segments only when their actual words contain a complete, exact authored
    # phrase in the expected order. Any changed word still goes through individual inference.
    all_text = text_of(document)
    matches = list(re.finditer(r"[\w]+(?:'\w+)*", all_text.lower().replace('’', "'")))
    heard_tokens = norm(all_text)
    expected_tokens = []
    spans = []
    for key in keys:
        target = norm(listed[key]['rows'][0]['say'])
        spans.append((key, len(expected_tokens), len(expected_tokens)+len(target)))
        expected_tokens.extend(target)
    alignment = difflib.SequenceMatcher(a=expected_tokens, b=heard_tokens, autojunk=False)
    exact_chunks = {}
    for block in alignment.get_matching_blocks():
        for key, start, end in spans:
            if block.a <= start and end <= block.a+block.size:
                a = block.b+start-block.a; b = block.b+end-block.a
                if a < b and b <= len(matches):
                    exact_chunks[key] = all_text[matches[a].start():matches[b-1].end()]
    for key in keys:
        text = ' '.join(segments[key])
        if key in exact_chunks and len(norm(exact_chunks[key])) >= 3:
            text = exact_chunks[key]; ambiguous.discard(key)
        elif key in exact_chunks and heard_tokens == expected_tokens:
            text = exact_chunks[key]; ambiguous.discard(key)
        if key not in ambiguous and tuple(norm(text)) in listed[key]['texts'] and not args.individual:
            store_result(key, text, 'full-context-pack-exact', pack.with_suffix('.json'), packMap=str(pack.with_suffix('.map.json')))
            continue
        if args.defer_misses and key not in ambiguous and text:
            store_result(key, text, 'full-context-pack', pack.with_suffix('.json'), packMap=str(pack.with_suffix('.map.json')))
            continue
        prefix = raw / ('single-' + key)
        result = recognize(trimmed / (key + '.wav'), prefix)
        store_result(key, text_of(result), 'full-context-single', prefix.with_suffix('.json'), packedText=text)
    save()
    print(f'{town}: pack {index+1}/{len(packs)}, {sum(r["scope"] and k in clean for k,r in listed.items())}/{sum(r["scope"] for r in listed.values())} in-scope clips', flush=True)
scope_complete = all(key in clean and clean[key].get('sha256') == measurements[key]['sha256'] for key, record in listed.items() if record['scope'])
print(f'{town}: {"complete" if scope_complete else "partial checkpoint"}', flush=True)
