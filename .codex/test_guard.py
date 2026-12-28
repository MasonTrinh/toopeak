"""Test the configured command with simulated tool input in an isolated repo."""

import json
import subprocess
import tempfile
from pathlib import Path


def main():
    config = json.loads(Path(__file__).with_name("hooks.json").read_text())
    hook = config["hooks"]["PreToolUse"][0]["hooks"][0]["command"]
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        subprocess.run(["git", "init", "-q", "-b", "feature/sample"], cwd=root, check=True)
        (root / ".codex").symlink_to(Path(__file__).resolve().parent)
        progress = root / ".claude/ship/sample/progress.md"
        progress.parent.mkdir(parents=True)
        progress.write_text("<!-- state\nbranch: feature/sample\nauto: on\n-->\nplanned.js")
        for command in ["git status", "git stash list", "git add -- planned.js",
                        "git restore --staged planned.js", "git commit -m 'test'"]:
            check(hook, root, command, False)
        for command in ["git add .", "git -C . add -A", "git stash -u", "git checkout -- planned.js",
                        "git clean -fd", "git reset --hard", "git restore planned.js", "git commit -am test",
                        "git push", "git status && git push --force"]:
            check(hook, root, command, True)
        (root / "outside.js").touch()
        subprocess.run(["git", "add", "--", "outside.js"], cwd=root, check=True)
        check(hook, root, "git commit -m test", True)
        progress.write_text("<!-- state\nbranch: feature/sample\nauto: off\n-->\noutside.js")
        check(hook, root, "git commit -m test", False)
        check(hook, root, "git push", False)
        check(hook, root, "git push --force", True)
        progress.write_text("<!-- state\nbranch: feature/other\n-->\noutside.js")
        check(hook, root, "git commit -m test", True)
        print("Git guard checks passed")


def check(hook, root, command, denied):
    payload = {"tool_name": "Bash", "cwd": str(root), "tool_input": {"command": command}}
    output = subprocess.check_output(["sh", "-c", hook], cwd=root, input=json.dumps(payload), text=True)
    decision = json.loads(output or "{}").get("hookSpecificOutput", {}).get("permissionDecision")
    assert decision == ("deny" if denied else None), (command, output)


if __name__ == "__main__":
    main()
