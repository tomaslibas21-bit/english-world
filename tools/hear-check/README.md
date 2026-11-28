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

WAVs and reports go under `../hear`. Repeat the same Whisper command to resume from its last saved batch. `WORLD_WHISPER_CPU=1` uses CPU inference with shorter audio windows. Set `WORLD_WHISPER_FULL_CONTEXT=1` with CPU mode for a full-context pass on a fresh list or output directory. Shorter windows can produce repetitions and omissions, so verify doubtful readings with full-context inference before adding an authored form.

When judging, the optional `--rule-off` flag disables the offered-answer fallback. The before and after counts include the same authored grammar forms. Any answer that resolves to another option or intent counts as a failure. Synthetic transcripts test phonetic variations and may include tokens a real recognizer would never write.

With Chrome and Playwright installed, run the Google recognition pass:

```sh
WORLD_PLAYWRIGHT_MODULE=/Users/gabrieledirmontaite/claude-work/_h-tools/node_modules/playwright-core/index.mjs node /Users/gabrieledirmontaite/claude-work/b33/wt-mh/tools/hear-check/chrome-asr.mjs /Users/gabrieledirmontaite/claude-work/b33/hear/mh-list.json /Users/gabrieledirmontaite/claude-work/b33/hear/pc-list.json
```

Then run the appropriate town's `judge.ts chrome` command with the same Node flags used above.
