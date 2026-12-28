# Scripts

| Folder | Holds |
| --- | --- |
| `prepare-content/` | Import a lesson or an exam paper into `content/`, transcribe, build the views, validate |
| `publish/` | Upload to Firestore and Hugging Face, back up. **Remote effects** |
| `voice/` | Recordings: vocabulary, exam listening, the angry chicken |
| `pictures/` | Drawings, link previews, event animations |
| `tooling/` | Run the app, move files, doc reminder, extension zip, Vercel setup |
| `commands/` | One-off data changes and migrations, one folder each (`<name>/index.mjs`) |
| `tests/` | `check.mjs` (the runner behind `npm test`) and every check; `tests/lessons/` has one file per lesson |
| `lib/` | Code shared by the folders above; nothing here is run directly |

A new script goes in the folder of its purpose; nothing but this file sits in the root of `scripts/`. Do not name a
folder `content`: `.gitignore` ignores every folder with that name.

Run from the repo root. Checks (`tests/test-*.mjs`) run through `npm test` and `npm run check:content`
([development guide](../docs/README.md#choosing-a-test-suite)). **Read this before running anything that writes:**
several commands change production data.

Commands that write to Firestore need the service account key `.cache/firebase-admin.json`.

**`npm run push-exam` with no paper id also deletes every published paper that has no file in `content/exam/`.**
Run `npm run push-exam -- --dry` first and read the delete list; an old or partial `content/` would remove papers.

## Content: import and publish

The order and the warnings are in [publishing](../docs/how-to/publishing.md).

| Command | What it does | Writes | Preview |
| --- | --- | --- | --- |
| `npm run import` | Import one lesson from Google Drive | local | |
| `npm run transcribe` | Transcribe audio with whisper.cpp | local | |
| `npm run voice-vocab` | Vocabulary audio | local | |
| `npm run migrate-content` | Move a prepared lesson folder into the library | local | `--dry` |
| `npm run build-content` | Rebuild `content/<slug>/` views | local | |
| `npm run validate` | Check lessons | local | |
| `npm run import-exam` | Build the ETS full test from its source | local | |
| `node scripts/prepare-content/import-exam-thaylong.mjs` | Import a review export as a paper | local | |
| `npm run voice-exam` | Listening audio for a paper | local | |
| `npm run voice-chicken -- --record` | The angry chicken's lines, recorded, cut and checked (10 speech requests a day, one transcription request a line) | local (`.cache/chicken-voice/`) | no flag |
| `npm run voice-chicken -- --upload` | Upload only the good chicken recordings to `mascot/voice/` | **remote** | no flag |
| `npm run push-assets` | Upload media to Hugging Face and rewrite references | **remote** | |
| `npm run push-content` | Publish lessons | **remote** | `--dry` |
| `npm run push-exam` | Publish exam papers, delete those with no local file | **remote** | `--dry` |
| `npm run backup` | Export Firestore and `content/` to `.cache/backups/` | local (contains learner data) | |

**After adding lines to the angry chicken** run `npm run voice-chicken -- --record`, then
`npm run voice-chicken -- --upload`. Only the new IDs (and lines whose text changed) are recorded; `npm run voice-chicken`
alone previews them. This holds on the machine that has `.cache/chicken-voice/`: without that folder every line counts as new.

## One-off migrations (`scripts/commands/`, **write by default**, preview with `--dry`)

| Command | What it does |
| --- | --- |
| `npm run migrate-progress` | Old per-lesson progress to the per-item layout |
| `node scripts/commands/migrate-customer/index.mjs` | Copy `leaderboard` to `customer` |
| `npm run migrate-api-keys` | Copy `extensionKeys` to `apiKeys` |

`--delete-old` on these removes the old documents.

## One-off data commands (`scripts/commands/`, preview by default)

The first six start with `DRY_RUN = true` at the top of `index.mjs`; change it to write.

| Command folder | What it does |
| --- | --- |
| `add-listening-choices` | Add `choices` to listening sets that lack it |
| `delete-meta-vocabulary-docs` | Delete `meta/*` documents the app no longer reads |
| `remove-content-unused-fields` | Remove unused content fields, local and Firestore |
| `remove-vocabulary-source` | Remove `source` from vocabulary words |
| `remove-vocabulary-unused-fields` | Remove `no`, `sourceUrls`, `group` from words |
| `hash-api-keys` | Replace the plain API key by its hash, in two runs around the deploy ([decision 0013](../docs/decisions/0013-api-keys-stored-as-hashes.md)) |
| `migrate-exam-attempts` | Move saved attempts to renamed paper ids (`--apply` to write) |
| `rename-exam-forms` | Rename papers in `content/exam/`, local only (`--apply` to write) |

## Tooling

| Command | What it does |
| --- | --- |
| `npm run dev` | Web and API together |
| `npm run move` | Move files and fix imports and doc links (`--apply` to write) |
| `npm run doc-sync` | List the docs that mention code this branch changed (`scripts/tooling/doc-sync.mjs`) |
| `node scripts/tooling/build-extension-zip.mjs` | Zip `extension/`; runs before `dev` and `build` |
| `node scripts/pictures/prep-lottie.mjs` | Prepare event animation files |

## The `.cache/` folder

Git-ignored, on the owner's machine only. Put a new file in the part it belongs to; nothing new goes loose in its root.

| Part | Paths | Can it be deleted? |
| --- | --- | --- |
| Secret | `firebase-admin.json` | No |
| Sources of lessons and papers | `<slug>/` (PDFs from Drive, extracted text, helper files), `ets-full-1.pdf`, `thaylong/`, `vocab/` | Only after checking that the source is still online |
| Backups | `backups/` (written by `npm run backup`; contains learner data) | When a newer one is enough |
| Recordings that cost a limited API | `chicken-voice/` | No: without it every line counts as new |
| Can be made again | `models/`, `voice-env/`, `neural-voice/`, `media/`, `media-manifest.json` | Yes: scripts refill the last three, [publishing](../docs/how-to/publishing.md) has the setup commands of the first two |
| Throwaway | `tmp/`: screenshots and browser logs of a check, trial scripts, work files of a script | Yes, at any time |

Take a verification screenshot into `.cache/tmp/<what-it-checks>/`, never into a lesson's folder or the root of `.cache/`.
A ship task keeps its own in `.claude/ship/<slug>/tmp/`.
