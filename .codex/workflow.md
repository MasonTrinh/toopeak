# Codex workflow

Use this checkout's [ship profile](../.claude/ship-profile.md) and
[flow selection table](../.claude/workflow/ship-core.md). Apply the current
user request, available permissions and project instructions first.

## Pick a skill

Each shared directory under `.agents/skills/` links to the corresponding
`.claude/skills/` directory, including templates and examples. Read the
selected SKILL.md and its referenced blocks. Pass the remaining request as
the arguments. Resolve nested slash commands the same way.

- Use `ship-fix` for one small change, `jship` for planning or continuing a
  feature, `ship-bugs` for a bug list and `ship-new` for a new product.
- Use `ship-verify` to reproduce and verify, `ship-review` for a review,
  `arch-review` for layer boundaries and `ui-review` for live measurements.
- Use `toeic-import` for a lesson and `toeic-exam-import` for an exam.
  Stop before remote publication unless the owner requested it.
- Use `ship-auto` only after plan approval and an explicit auto request.
  Use `ship-board` and `ship-manager` only within the requested scope.

## Run a task

1. For branch focus, check the repository root, current branch, HEAD and
   working tree. Match the request to the branch before opening only that
   task's `.claude/ship/<slug>/progress.md`. Never select by modification time.
   On resume read its state, NOW line, pending decision, matching mode card
   and current block. Recheck the diff against the recorded state.
2. Follow the [roles](../.claude/roles/README.md) and profile §11. When
   the selected skill calls for delegation and the session permits it, use
   Codex agents with the matching role, block, allowed files and evidence
   requirements. Keep the session's available model settings. The parent
   checks the evidence, owns the gates and handles Git. Keep one writer per file.
3. Use shell commands for Bash, file reads and searches, patches for edits
   and the chat for questions. Use the browser order in profile §4 and the
   fallback in CLAUDE.md. For code review use the branch diff, reviewer
   checklist and profile §8. Report any missing independent review.
   Never recursively start Codex or launch Claude to emulate a missing tool.
4. Before a handoff or pause update the selected task's state, NOW line,
   evidence and next decision. Stop at outstanding approval gates. In auto
   mode use the active session only, respect the deadline and parked items,
   and leave changes local. No detached driver or automatic restart.
   Do not start, nudge or close other sessions without a specific request.

## Git checks

Before each commit or push verify the intended branch, staged paths and
task plan. Stage explicit paths separately. Preserve uncommitted work and
keep private data and task state out of commits. Follow profile §9 for tests
and release permissions. Never assume a Claude hook ran.

In a trusted checkout the Codex Bash hook checks common Git discard commands,
broad staging, force pushes, detached HEAD and matching task state. It checks
the existing index at commit time. Shell aliases, scripts, directory changes
within a command and unstaged paths require manual review. These checks
also apply when the hook is disabled or awaiting trust.

Run `python3 .codex/test_guard.py` to test simulated commands in a temporary
repository. When adding a shared skill, link its directory from `.agents/skills/`
using a relative target and run `npm run test:docs`.
