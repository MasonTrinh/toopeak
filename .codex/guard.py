"""PreToolUse checks for common Git mistakes in a Codex shell command."""

import json
import re
import shlex
import subprocess
import sys
from pathlib import Path


def main():
    event = json.load(sys.stdin)
    command = event["tool_input"]["command"]
    cwd = Path(event["cwd"])
    for line in command.splitlines():
        lexer = shlex.shlex(line, posix=True, punctuation_chars=";&|()")
        lexer.whitespace_split = True
        words = []
        try:
            for token in lexer:
                if re.fullmatch(r"[;&|()]+", token):
                    check_command(words, cwd)
                    words = []
                else:
                    words.append(token)
        except ValueError:
            # A multiline quoted string can end on another line.
            pass
        check_command(words, cwd)


def check_command(words, cwd):
    if "git" not in words:
        return
    args = words[words.index("git") + 1:]
    while len(args) >= 2 and args[0] in ("-C", "-c"):
        if args[0] == "-C":
            cwd = cwd / args[1]
        args = args[2:]
    if not args:
        return
    action, *options = args
    if action == "add" and set(options).intersection((".", "-A", "--all", ":/")):
        deny("Stage only the explicit paths for this task.")
    if (action == "stash" and options[:1] not in (["show"], ["list"])) or (
        action == "restore" and ("--staged" not in options or "--worktree" in options)
    ) or (action == "checkout" and ("--" in options or "." in options)) or (
        action == "reset" and set(options).intersection(("--hard", "--keep", "--merge"))
    ) or (action == "clean" and any(re.fullmatch("-[a-z]*f[a-z]*", arg) for arg in options)):
        deny("Preserve local edits and untracked files. Check the diff first.")
    if action not in ("commit", "push"):
        return
    if action == "commit" and any(arg == "--all" or re.fullmatch("-[a-z]*a[a-z]*", arg) for arg in options):
        deny("Stage explicit paths before committing.")
    if action == "push" and any(arg.startswith(("--force", "+")) or arg == "-f" for arg in options):
        deny("Force pushes can overwrite remote work.")
    check_task(cwd, action)


def check_task(cwd, action):
    def git(*args):
        return subprocess.check_output(["git", *args], cwd=cwd, text=True).rstrip("\n")

    branch = git("branch", "--show-current")
    if not branch:
        deny("Check the task branch before committing or pushing from detached HEAD.")
    slug = branch.split("/", 1)[-1]
    if not re.fullmatch(r"[A-Za-z0-9_-]+", slug):
        return
    root = Path(git("rev-parse", "--show-toplevel"))
    progress = root / ".claude" / "ship" / slug / "progress.md"
    if not progress.is_file():
        return
    plan = progress.read_text()
    state = plan.partition("<!-- state")[2].partition("-->")[0]
    declared = re.search(r"^branch:[ \t]*(\S+)", state, re.MULTILINE)
    if declared and declared[1] != branch:
        deny("The task branch in progress.md differs from the current branch.")
    if action == "push" and re.search(r"^auto:[ \t]*on\s*$", state, re.MULTILINE):
        deny("Leave automatic work local for the owner to review.")
    if action != "commit" or (cwd / git("rev-parse", "--git-path", "MERGE_HEAD")).exists():
        return
    for path in git("diff", "--cached", "--name-only", "-z").split("\0"):
        if not path or path in plan or Path(path).name in plan:
            continue
        if re.search(r"(^|/)(__tests__|tests?|e2e|locales?|translations?)/|\.(test|spec)\.|^\.github/workflows/", path):
            continue
        deny(f"Staged path outside the task plan: {path}. Check progress.md.")


def deny(reason):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "deny",
        "permissionDecisionReason": reason,
    }}))
    sys.exit(0)


if __name__ == "__main__":
    main()
