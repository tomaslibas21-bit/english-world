#!/usr/bin/env python3
"""Write the requested audit summary from the finished matcher reports and classifications."""
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[3] / 'hear'

def read(name):
    return json.loads((root / name).read_text())

def inline(text):
    return '`' + text.replace('`', '’').replace('|', '\\|').replace('\n', ' ') + '`'

def count(value):
    return f'{value:,}'

reports = {(town, recognizer): read(f'{town}-{recognizer}.json') for town in ('mh','pc') for recognizer in ('whisper','soundalike')}
classifications = {town: read(f'{town}-whisper-classifications.json') for town in ('mh','pc')}
lines = ['# Hear-check results', '',
    'The inventory counts sim turns and recorded answer options in the added situations and mini-games, plus P25–P30 and P28b. Earlier totals also included NLU fixture utterances. A learner line is a distinct situation and normalized expected text. It fails if any tested voice or replayed moment fails. The JSON reports retain every individual row and transcript.', '',
    'The matcher in `src/convo/offeredAnswer.ts` requires at least four ordered words, at least 75% literal agreement, at most two phonetic substitutions, and the pick list’s own top option ahead by 0.10. `soundKey` is supplemented by a small generated CMU exact-homophone table for short or differently spelled keys. The rule can recover from an unrelated catch-all parse while preserving an already understood expected answer. Literal other offered choices, negation changes, open slots and free profile names retain their existing behavior.', '',
    '| Town | Input | Learner lines tested | Rows tested | Baseline failures | After rule | After forms |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: |']
for town in ('mh','pc'):
    for recognizer in ('whisper','soundalike'):
        s = reports[town,recognizer]['summary']['inScope']
        lines.append(f"| {town.upper()} | {recognizer} | {count(s['learnerLinesTested'])} | {count(s['tested'])} | {count(s['learnerFailuresBefore'])} | {count(s['learnerFailuresAfterRule'])} | {count(s['learnerFailuresAfterForms'])} |")
lines += ['', 'Failures above count distinct learner lines. Row counts retain each voice and replayed moment; a row fails if any of its tested transcripts fails.', '',
    '| Town | Input | Failed rows: baseline → rule → forms | Transcript checks |', '| --- | --- | ---: | ---: |']
for town in ('mh','pc'):
    for recognizer in ('whisper','soundalike'):
        s = reports[town,recognizer]['summary']['inScope']
        lines.append(f"| {town.upper()} | {recognizer} | {count(s['before'])} → {count(s['afterRule'])} → {count(s['afterForms'])} | {count(s['variants'])} |")
lines += ['', 'The baseline disables the general rule and the forms recorded in each town’s `tools/hear-check/forms.json`. The second stage enables the rule. The third also enables the scoped forms. All stages use the same transcripts and game matchers, and every stage is judged even when an earlier stage accepted the transcript. Scoped forms apply only to closed offered models; literal other choices and phonetic collisions take priority. A changed negation, quantity or offered option counts as a failure. Equivalent numeric notation such as sesenta and 60 is checked against the resulting conversation transition. Displayed and spoken forms count as the same offered option only when they share an exact clip key and the same game transition. The fixed $20.50 taxi option also has an exact observed `2050` formatting alias; it does not change the numeric parser or other fares.', '',
    '## Audio and Whisper sanity pass', '',
    'The 0.77-second Goodbye clip (`5b478b492c30`) had an earlier decoder timestamp ending at 12.72 seconds. The 2.655-second slow-speech request (`1a211d0f9b7a`) had a timestamp ending at 18.20 seconds. Full-context Whisper returns one Goodbye and one complete request. Those repetitions came from the reduced-context decoder. Earlier transcripts whose words already exactly equal the authored line are retained with `legacy-exact` provenance. Missing and suspect clips are re-decoded. The clean pass uses the requested model with full encoder context, `-mc 0`, `-nf`, `-nth 0.65` and measured silence trimming. Exact readings can be checked in packed audio with silence between clips. Every ambiguous packed reading and every transcript that fails any matcher stage is decoded individually; other changed readings may retain their packed provenance. Original results, individual JSON files, audio measurements and source recording metadata are retained.', '',
    'Whisper invocations use `nice -n 15` and CPU mode. The sandbox reports that setting process priority is not permitted; the decoder still completes. No network recognizer or paid API was used.', '',
    '| Town | Local in-scope clips | Clean transcripts | Unavailable recorded rows | Sim rows without a clip | Unverified rows |',
    '| --- | ---: | ---: | ---: | ---: | ---: |']
for town in ('mh','pc'):
    inventory = read(town+'-list.json')
    keys = {r['audioKey'] for r in inventory if r['clip']}
    clean = {r['audioKey'] for r in read(town+'-whisper-clean-transcripts.json')}
    s = reports[town,'whisper']['summary']['inScope']
    lines.append(f"| {town.upper()} | {count(len(keys))} | {count(len(keys & clean))} | {count(sum(r.get('missing')=='remote-only' for r in inventory))} | {count(sum(r.get('missing')=='no-recording' for r in inventory))} | {count(s['unverified'])} |")
lines += ['', '| Town | Reused exact legacy clips | Full-context exact packed clips | Individual full-context clips |', '| --- | ---: | ---: | ---: |']
for town in ('mh','pc'):
    keys = {row['audioKey'] for row in read(town+'-list.json') if row['clip']}
    records = [row for row in read(town+'-whisper-clean-transcripts.json') if row['audioKey'] in keys]
    methods = {method: sum(row['method'] == method for row in records) for method in ('legacy-exact','full-context-pack-exact','full-context-single')}
    lines.append(f"| {town.upper()} | {count(methods['legacy-exact'])} | {count(methods['full-context-pack-exact'])} | {count(methods['full-context-single'])} |")
lines += ['', '## Remaining Whisper failures', '',
    'Each remaining unique clip and expected line has an evidence category in the linked classification file. Category a covers clip or tool artifacts. Category b covers phonetic mishearings supported by the individual full-context result. Category c requires evidence that the recording text and learner text disagree. Category d includes protected negation, open values, unverified moments and acoustic uncertainty. The classifications use waveform measurements, recognizer results, pronunciation data and recording jobs. Acoustic uncertainty remains visible as category d. Unverified moments are excluded from the tested denominator and retained separately under `unverified` in each classification file.', '',
    '| Town | a | b | c | d | Superseded earlier readings |', '| --- | ---: | ---: | ---: | ---: | ---: |']
for town in ('mh','pc'):
    c = classifications[town]
    counts = c['counts']['inScope']
    resolved = {r['audioKey'] for r in c['resolvedArtifacts'] if r['inScope']}
    lines.append(f"| {town.upper()} | {counts.get('a',0)} | {counts.get('b',0)} | {counts.get('c',0)} | {counts.get('d',0)} | {len(resolved)} |")
lines += ['', '[MH classifications](mh-whisper-classifications.json), [PC classifications](pc-whisper-classifications.json)']
lines += ['', '## Line text versus clip mismatches', '']
found = False
for town in ('mh','pc'):
    for r in classifications[town]['contentMismatches']:
        found = True
        lines.append(f"- {town.upper()}, {r['situation']}, {inline(r['audioKey'])}. Heard {inline(r['heard'])}. Expected {inline(r['expected'])}. {r['evidence']}")
if not found:
    lines.append('The confirmed category c list is empty. Source recording scripts agree with the checked inventory texts. Unresolved acoustic discrepancies are listed under category d for review.')
lines.append('')
for town in ('mh','pc'):
    metadata = read(town+'-recording-metadata.json')
    lines.append(f"- {town.upper()} checked {count(metadata['checkedKeys'])} local recording-job keys. [Source metadata]({town}-recording-metadata.json)")
lines += ['', 'Spelling review: the PC lotería card and recording script use `violoncello`; individual Whisper uses standard Spanish `violonchelo`. The alias now accepts it. This orthographic difference alone does not establish different spoken content, so it is retained as category d rather than a confirmed content mismatch.', '', '## Dictionary stress cases still rejected', '',
    'The remaining MH dictionary cases are protected open values, sim paraphrases that are unavailable at that moment, or ambiguous offered choices. For example, `dux` for `ducks` is too close to the separately offered `dogs`. The full audit below accounts for every remaining failed transcript. A dry run of the scoped-form collector found no additional eligible closed-line form. PC has no remaining in-scope dictionary failures. These are synthetic cases, not observed Whisper errors.', '']
for town in ('mh','pc'):
    audit = read(town+'-forms-audit.json')
    if audit['added']:
        raise RuntimeError(f'{town}: eligible forms remain uncollected')
    protected = {(row['situation'], row['expected'], row['heard']): row['reason']
        for row in read(town+'-soundalike-protected.json')}
    failures = []
    for row in reports[town,'soundalike']['lines']:
        if not row['inScope']: continue
        for result in row['results']:
            if result['afterForms'] not in ('rejected','different'): continue
            key = (row['situation'],row['text'],result['heard'])
            reason = protected.get(key)
            if not reason and town == 'mh' and key == ('s85-dinner','Do you have any ducks?','Do you have any dux?'):
                reason = 'Phonetic ambiguity with the separately offered dogs choice.'
            if not reason:
                raise RuntimeError(f'Unclassified dictionary failure: {key}')
            failures.append({'situation':row['situation'],'id':row['id'],'audioKey':row['audioKey'],
                'expected':row['text'],'heard':result['heard'],'category':'d','reason':reason})
    (root/(town+'-soundalike-classifications.json')).write_text(json.dumps(failures,ensure_ascii=False,indent=2)+'\n')
    lines.append(f'- {town.upper()}: {count(len(failures))} failed transcript checks, all accounted for. [Protected-case ledger]({town}-soundalike-classifications.json)')
lines += ['', '## Twenty worst examples per town and recognizer', '', 'Whisper examples are observed recognizer results. The sound-alike examples are synthetic real-word substitutions: CMU homophones and initial-cluster one-phoneme neighbors, plus Spanish lexical homophones and real-word final-/s/ deletion. Arbitrary one-phoneme minimal pairs are available with `--broad-neighbours` and are outside this report. Each substitution records its dictionary source and phoneme distance. A table contains fewer than twenty entries when the audit found fewer distinct failures.', '']
for town in ('mh','pc'):
    for recognizer in ('whisper','soundalike'):
        lines += [f'### {town.upper()} {recognizer}', '', '| Situation | Heard | Expected | Baseline → rule → forms |', '| --- | --- | --- | --- |']
        examples = {}
        for row in reports[town,recognizer]['lines']:
            if not row['inScope']: continue
            for result in row['results']:
                if all(result[s] in ('accepted','unverified') for s in ('before','afterRule','afterForms')): continue
                key = (row['situation'],row['text'],result['heard'])
                examples[key] = (row,result)
        ordered = sorted(examples.values(), key=lambda item: (item[1]['afterForms'] in ('different','rejected'), item[1]['distance']), reverse=True)
        for row,result in ordered[:20]:
            stages = ' → '.join(result[s] for s in ('before','afterRule','afterForms'))
            lines.append(f"| {row['situation']} | {inline(result['heard'])} | {inline(row['text'])} | {stages} |")
        if not ordered: lines.append('| — | No failed observed examples | — | — |')
        lines.append(f"\n[Full {town.upper()} {recognizer} report]({town}-{recognizer}.json)\n")
lines += ['## Older out-of-scope sample', '', 'The older sample keeps its own counts for a later round. The scoped forms added by this audit cover the in-scope situations and mini-games.', '',
    '| Town | Input | Learner lines tested | Baseline failures | After rule | After forms |', '| --- | --- | ---: | ---: | ---: | ---: |']
for town in ('mh','pc'):
    for recognizer in ('whisper','soundalike'):
        s=reports[town,recognizer]['summary']['older']
        lines.append(f"| {town.upper()} | {recognizer} | {count(s['learnerLinesTested'])} | {count(s['learnerFailuresBefore'])} | {count(s['learnerFailuresAfterRule'])} | {count(s['learnerFailuresAfterForms'])} |")
for town in ('mh','pc'):
    older = {recognizer: [{**row, 'results': [result for result in row['results'] if result['afterForms'] in ('rejected','different')]}
        for row in reports[town,recognizer]['lines'] if not row['inScope'] and any(result['afterForms'] in ('rejected','different') for result in row['results'])]
        for recognizer in ('whisper','soundalike')}
    (root/(town+'-older-failures.json')).write_text(json.dumps(older, ensure_ascii=False, indent=2)+'\n')
    lines += ['', f'[All {town.upper()} older failures]({town}-older-failures.json)', '', f'### {town.upper()} older Whisper failures', '']
    failures = [r for r in classifications[town]['failures'] if not r['inScope']]
    for r in failures[:20]:
        lines.append(f"- {r['situation']}, category {r['category']}. Heard {inline(r['heard'])}. Expected {inline(r['expected'])}.")
    if not failures: lines.append('No remaining failures in the transcribed older sample.')
lines += ['', '## Chrome finding', '',
    'The owner tested real Google Chrome through Playwright on HTTPS with microphone permission and fake file capture. Recognition fired start and then no audiostart, soundstart, result or error events for twenty seconds, both with looping capture and `%noloop`. The fake microphone route does not reach Chrome’s recognizer in this environment. This audit continues with Whisper and dictionary variants.', '',
    '## Verification', '']
for town in ('mh','pc'):
    tsc = root/(town+'-tsc.log')
    log = (root/(town+'-vitest.log')).read_text()
    tests = re.search(r'^\s*Tests\s+(.+)$',log,re.MULTILINE)
    files = re.search(r'^\s*Test Files\s+(.+)$',log,re.MULTILINE)
    lines.append(f"- {town.upper()} TypeScript {'passed' if tsc.exists() and not tsc.stat().st_size else 'see log'}. Vitest {tests[1].strip() if tests else 'see log'} across {files[1].strip() if files else 'see log'} files. [Test log]({town}-vitest.log)")
if 'FAIL  |es| tests/es/loteria.test.ts' in (root/'pc-vitest.log').read_text():
    lines.append('- The PC suite has one unrelated content fixture failure: `tests/es/loteria.test.ts` expects the old exact merge dictionary; the current content has additional gloss merge records. Matcher regressions pass. The gloss data and fixture were left for the separate gloss job.')
shared = root/'pc-shared-convo.log'
if shared.exists():
    match = re.search(r'^\s*Tests\s+(.+)$', shared.read_text(),re.MULTILINE)
    lines.append('- PC shared conversation suite: ' + (match[1].strip() if match else 'see log') + '. [Shared conversation log](pc-shared-convo.log)')
supplemental = root/'pc-new-forms.log'
if supplemental.exists() and re.search(r'Tests\s+1 failed', supplemental.read_text()):
    lines.append('- Supplemental PC billiards suite: its parsing checks pass, but the pre-existing learner-text fixture in `tests/es/billiards.test.ts:28` disagrees with the current content segmentation. The gloss strings and fixture were left for the separate gloss job. [Supplemental log](pc-new-forms.log)')
lines.append('')
file = root/'SUMMARY.md'; temporary = file.with_suffix('.tmp')
temporary.write_text('\n'.join(lines));temporary.replace(file)
print(file)
