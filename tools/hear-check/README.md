# Hear check

The default inventory covers situations added since the live branch, P25 through P30, and recorded answers from new mini-games. It lists both coach voices and the choices offered at the replayed moment. `--all` includes older situations. `--only=ID,ID` limits the run, and `--one-seed` uses the authored seed for each sim. A row with no replayable context stays visible in the inventory.

Run from `wt-mh`:

```sh
node --import tsx tools/hear-check/list.ts >/dev/null
tools/hear-check/to-wav.sh ../hear/mh-list.json
tools/hear-check/whisper.sh ../hear/mh-list.json
node --import tsx tools/hear-check/judge.ts whisper
node --import tsx tools/hear-check/soundalike.ts
node --import tsx tools/hear-check/judge.ts soundalike
```

Run from `wt-pc`:

```sh
VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/hear-check/list.ts >/dev/null
tools/hear-check/to-wav.sh ../hear/pc-list.json
tools/hear-check/whisper.sh ../hear/pc-list.json
VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/hear-check/judge.ts whisper
VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/hear-check/soundalike.ts
VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/hear-check/judge.ts soundalike
```

WAVs and reports go under `../hear`. Whisper resumes from its JSON checkpoint. It runs the requested large-v3-turbo model on CPU with full encoder context, `-mc 0`, `-nf` and `-nth 0.65`. Measured leading and trailing silence is trimmed with padding. Missing and suspect clips are packed with silence between them. By default, every changed or ambiguous packed reading is transcribed individually without a target-text prompt. For a large audit, `whisper-sanity.py --defer-misses` can retain unambiguous changed readings; then use `--individual --keys=FILE.json` to validate every key that fails any matcher stage. The output retains decoding provenance for every key. Original transcripts and per-clip audio measurements stay available under `hear/`.

`judge.ts` records three stages on the same transcripts and moments. `before` disables the rule and the forms listed in `forms.json`. `afterRule` enables the rule. `afterForms` also enables those scoped forms. `--rule-off` and `--forms-off` allow separate checks. A changed slot, negation or offered option counts as a failure.

`classify.py` joins per-clip investigation notes to every remaining Whisper failure and produces the category counts. The report retains uncertain cases for review.

The owner tested real Google Chrome with fake media capture on HTTPS. Recognition fired `start` and then no audio, result or error events for 20 seconds with looping and `%noloop` capture. That route does not reach Chrome's recognizer in this environment. The audit uses Whisper and dictionary variants.

The default dictionary stress set uses CMU homophones and real-word initial-cluster one-phoneme neighbors (including prides/brides/rides). Spanish uses vetted lexical homophones and final-/s/ deletion only when the result is an authored word. `--broad-neighbours` additionally samples arbitrary one-phoneme dictionary neighbors; those exploratory minimal pairs are outside the default audit.

`build-homophones.ts` regenerates the small runtime CMU exact-homophone table for words whose sound keys are short or differ despite identical CMU phonemes. The offered-answer rule retains its ordered-word, 75%, two-change and pick-list margin bounds. It can supersede an unrelated fallback parse while literal other choices and open placeholders remain strict.

Scoped dictionary forms live in `src/content/offered-hear-forms.json` and `src/content/kit-hear-forms.json`. The conversation accepts them only when that exact non-free model is offered, with the same negation and no literal or phonetic competing choice. `collect-forms.ts` and `collect-kit-forms.ts` collect scoped, unambiguous dictionary cases from the reports; their protected cases stay in the audit output. The kit parser gives literal offered options priority over all aliases.
