#!/usr/bin/env python3
"""Attach an evidence category to every unique remaining Whisper failure.

A category b decision requires a completed individual full-context decode and phonetic evidence,
not a speculative synthetic spelling. Unresolved acoustic differences remain category d.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import unicodedata

parser = argparse.ArgumentParser()
parser.add_argument('town', choices=['mh', 'pc'])
parser.add_argument('--report', type=Path)
parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[3] / 'hear')
args = parser.parse_args()
root = args.output
report = json.loads((args.report or root / (args.town + '-whisper.json')).read_text())
clean = {r['audioKey']: r for r in json.loads((root / (args.town + '-whisper-clean-transcripts.json')).read_text())}
measurements = json.loads((root / 'sanity' / args.town / 'audio-measurements.json').read_text())
metadata_file = root / (args.town + '-recording-metadata.json')
metadata = json.loads(metadata_file.read_text()).get('recordings', {}) if metadata_file.exists() else {}
notes_file = root / (args.town + '-classification-notes.json')
notes = json.loads(notes_file.read_text()) if notes_file.exists() else {}
cmu = json.loads((Path(__file__).resolve().parents[1] / 'data/cmudict.json').read_text())

def tokens(text):
    return re.findall(r"[\w]+(?:'\w+)*", text.lower().replace('’', "'"))

def canonical(text):
    return ' '.join(tokens(text))

def phones(word):
    return {tuple(re.sub('[012]', '', p).split()) for p in cmu.get(word, [])}

def edit_distance(a, b):
    previous = list(range(len(b)+1))
    for i, left in enumerate(a):
        current = [i+1]
        for j, right in enumerate(b):
            current.append(min(current[-1]+1, previous[j+1]+1, previous[j]+(left != right)))
        previous = current
    return previous[-1]

def spanish_phones(word):
    word = word.replace('ñ', '~')
    word = ''.join(c for c in unicodedata.normalize('NFD', word) if not unicodedata.combining(c))
    for pattern, replacement in [('ll', 'y'), ('rr', 'r'), ('qu', 'k'), ('ch', 'C')]:
        word = word.replace(pattern, replacement)
    word = re.sub('c(?=[ei])', 's', word).replace('c', 'k').replace('z', 's').replace('v', 'b').replace('h', '')
    return re.sub(r'(.)\1+', r'\1', word)

def phonetic_distance(a, b):
    if args.town == 'pc':
        return edit_distance(spanish_phones(a), spanish_phones(b))
    return min((edit_distance(left, right) for left in phones(a) for right in phones(b)), default=99)

negative = {'not', 'no', 'never', 'nunca', 'nada', 'ni', 'jamás', 'jamas', 'nadie', 'tampoco', 'cannot'}
def polarity(text):
    return [w for w in tokens(text) if w in negative or w.endswith("n't")]

def decision(row, result):
    key = row['audioKey']
    note = notes.get(key)
    if note:
        return note['category'], note['evidence']
    record = clean[key]
    job = metadata.get(key)
    if job and canonical(job['text']) != canonical(row['say']) and canonical(job['text']) == canonical(result['heard']):
        return 'c', 'The full-context transcript matches the recording job script, which differs from the current learner line.'
    expected, heard = tokens(row['say']), tokens(result['heard'])
    measure = measurements[key]
    if not heard or measure['duration'] < 0.18:
        return 'a', 'Empty recognizer output or an unusably short clip; the individual decode is retained.'
    if polarity(row['say']) != polarity(result['heard']):
        return 'd', 'Negation differs. Recognition evidence cannot safely distinguish a missed negation from a clip mismatch.'
    signature = result.get('details', {}).get('expected')
    if signature and signature.startswith('['):
        parsed = json.loads(signature)
        if any(name in {'name', 'surname', 'firstName', 'lastName'} for _intent, fields in parsed[1] for name, _value in fields):
            return 'd', 'The recognizer changed a captured profile name. Strict open-answer matching is preserved; no name aliases are added.'
    if row['context'] is None:
        return 'd', 'The original learner moment could not be replayed.'
    if len(expected) == len(heard):
        changed = [(a, b) for a, b in zip(expected, heard) if a != b]
        if changed and len(changed) <= 2 and all(phonetic_distance(a, b) <= 1 for a, b in changed) and record['method'] == 'full-context-single':
            distances = [(a, b, phonetic_distance(a,b)) for a,b in changed]
            return 'b', 'Individual full-context Whisper differs by lexical homophones or one phoneme. Differences: ' + repr(distances) + (' The recording job agrees with the authored line.' if job and canonical(job['text']) == canonical(row['say']) else ' The source script has not been independently located.')
    return 'd', 'The individual full-context result differs from the authored line. The acoustic cause remains uncertain; no specific form is inferred from this result.'

failures = {}
resolved = {}
investigated = {}
unverified = {}
for row in report['lines']:
    for result in row['results']:
        key = row['audioKey']
        identifier = key + '|' + canonical(row['text'])
        old = clean[key].get('previousText')
        if old and canonical(old) != canonical(result['heard']) and result['after'] == 'accepted':
            artifact = resolved.setdefault(identifier, {'audioKey': key, 'situation': row['situation'], 'expected': row['text'],
                'previousHeard': old, 'heard': result['heard'], 'inScope': row['inScope'], 'category': 'd',
                'evidence': 'The earlier transcript was superseded by a full-context decode of the measured clip.', 'rows': 0})
            artifact['rows'] += 1
            old_file = root / 'whisper-raw' / args.town / (key + '.json')
            if old_file.exists():
                old_document = json.loads(old_file.read_text())
                end = max((segment['offsets']['to']/1000 for segment in old_document['transcription']), default=0)
                artifact['previousTimestampEnd'] = end
                artifact['clipDuration'] = measurements[key]['duration']
                if end > measurements[key]['duration'] + 1:
                    artifact['category'] = 'a'
                    artifact['evidence'] = 'The earlier reduced-context decoder timestamp extends beyond the WAV duration; the full-context result is accepted.'
        if result['after'] == 'unverified':
            unverified.setdefault(identifier, {'audioKey': key, 'situation': row['situation'], 'expected': row['text'],
                'heard': result['heard'], 'inScope': row['inScope'], 'category': 'd',
                'evidence': result.get('details', {}).get('reason', 'The original learner moment could not be verified.')})
        failed = lambda stage: result[stage] in ['rejected', 'different']
        if any(failed(stage) for stage in ('before', 'afterRule', 'afterForms')):
            category, evidence = decision(row, result)
            investigated.setdefault(identifier, {'audioKey': key, 'situation': row['situation'], 'expected': row['text'],
                'heard': result['heard'], 'inScope': row['inScope'], 'category': category, 'evidence': evidence,
                'before': result['before'], 'afterRule': result['afterRule'], 'afterForms': result['afterForms']})
        if not failed('after'):
            continue
        category, evidence = decision(row, result)
        entry = failures.setdefault(identifier, {'audioKey': key, 'situation': row['situation'], 'expected': row['text'],
            'heard': result['heard'], 'inScope': row['inScope'], 'category': category, 'evidence': evidence,
            'clip': row['clip'], 'measurement': measurements[key], 'transcription': clean[key], 'rows': 0, 'rowIds': []})
        entry['rows'] += 1
        entry['rowIds'].append(row['id'])
        entry['inScope'] |= row['inScope']

result = {'town': args.town, 'categories': {'a': 'clip or tool artifact', 'b': 'recognizer mishearing a clear line',
    'c': 'line text versus clip mismatch', 'd': 'other or unresolved acoustic cause'},
    'counts': {scope: dict(Counter(r['category'] for r in failures.values() if r['inScope'] == selected)) for scope, selected in [('inScope', True), ('older', False)]},
    'failures': list(failures.values()), 'investigated': list(investigated.values()), 'resolvedArtifacts': list(resolved.values()),
    'contentMismatches': [r for r in investigated.values() if r['category'] == 'c'], 'unverified': list(unverified.values())}
path = root / (args.town + '-whisper-classifications.json')
temp = path.with_suffix('.tmp')
temp.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n'); temp.replace(path)
print(json.dumps({'town': args.town, 'remainingUniqueFailures': len(failures), 'counts': result['counts'], 'supersededResults': len(resolved)}))
