"""Exercise the exact Python embedded in the reusable workflow without GitHub."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

workflow = Path(__file__).resolve().parents[2] / ".github/workflows/p12-reusable.yml"
lines = workflow.read_text().splitlines()
start = next(i for i, line in enumerate(lines) if line.strip() == "python - <<'PY'")
end = next(i for i, line in enumerate(lines[start + 1:], start + 1) if line.strip() == "PY")
program = "\n".join(line[10:] for line in lines[start + 1:end])
cases = [
    ("passes", {"accuracy": .9, "f1": .8}, "{}", 0),
    ("bad F1", {"accuracy": .9, "f1": .6}, "{}", 1),
    ("weakening refused", {"accuracy": .9, "f1": .69}, "{f1: 0.1}", 1),
    ("stricter threshold", {"accuracy": .9, "f1": .8}, "{f1: 0.9}", 1),
    ("missing metric", {"accuracy": .9}, "{}", 1),
    ("NaN", {"accuracy": .9, "f1": float("nan")}, "{}", 1),
    ("boolean", {"accuracy": .9, "f1": True}, "{}", 1),
    ("unknown threshold", {"accuracy": .9, "f1": .8}, "{typo: 0.9}", 1),
]
for name, metrics, thresholds, status in cases:
    with tempfile.TemporaryDirectory() as p:
        cwd = Path(p)
        (cwd / "reports").mkdir()
        (cwd / "reports/metrics.json").write_text(json.dumps(metrics))
        (cwd / "quality.yaml").write_text(f"thresholds: {thresholds}\n")
        env = dict(os.environ, GITHUB_STEP_SUMMARY="summary.md", GITHUB_OUTPUT="outputs")
        result = subprocess.run([sys.executable, "-c", program], cwd=cwd, env=env,
                                text=True, capture_output=True)
        assert result.returncode == status, (name, result.stderr)
        if name in ("bad F1", "stricter threshold", "weakening refused"):
            assert "FAIL" in (cwd / "summary.md").read_text()
        elif not status:
            assert "PASS" in (cwd / "summary.md").read_text()
        print(f"PASS: {name}")
