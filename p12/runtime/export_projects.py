"""Instantiate small independent repositories; never overwrite existing projects."""
import argparse
import re
from pathlib import Path
from shutil import copytree

PROJECTS = {"demo-a": "breast_cancer", "demo-b": "digits_even"}
HERE = Path(__file__).resolve().parent

def export(root, platform_repo=None, workflow_sha=None):
    if (platform_repo is None) != (workflow_sha is None):
        raise ValueError("Specify --platform-repo and --workflow-sha together")
    if platform_repo and not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", platform_repo):
        raise ValueError("Use GitHub OWNER/REPO syntax")
    if workflow_sha and not re.fullmatch(r"[0-9a-f]{40}", workflow_sha):
        raise ValueError("Use the full 40-character lowercase Git commit SHA")
    dirs = [(root / p, p, dataset) for p, dataset in PROJECTS.items()]
    for directory, _, _ in dirs:
        if directory.exists():
            raise FileExistsError(directory)
    for directory, project, dataset in dirs:
        copytree(HERE / "template", directory)
        if workflow_sha:
            workflows = directory / ".github" / "workflows"
            workflows.mkdir(parents=True)
            for name in ("project-caller.yml", "project-promotion.yml"):
                source = (HERE.parent / "ci" / name).read_text(encoding="utf-8")
                rendered = source.replace("RyanTk03/ml_eom_project", platform_repo)
                rendered = rendered.replace("REPLACE_WITH_PLATFORM_FULL_COMMIT_SHA", workflow_sha)
                (workflows / name).write_text(rendered, encoding="utf-8")
        (directory / "params.yaml").write_text(
            f"project: {project}\ndataset: {dataset}\nseed: 42\ntest_size: 0.25\n", encoding="utf-8")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=HERE / "projects")
    parser.add_argument("--platform-repo", help="Reviewed GitHub owner/repo hosting the shared workflows")
    parser.add_argument("--workflow-sha", help="Full SHA of the reviewed platform workflows")
    args = parser.parse_args()
    export(args.output, args.platform_repo, args.workflow_sha)
