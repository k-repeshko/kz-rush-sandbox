#!/usr/bin/env python3
"""Standard-library tests for the idea backlog helper."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("idea_backlog.py")


class IdeaBacklogTests(unittest.TestCase):
    def run_command(self, *arguments: object) -> dict[str, object]:
        result = subprocess.run(
            [sys.executable, str(SCRIPT), *(str(argument) for argument in arguments)],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def test_claim_keeps_nested_points_with_parent(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ideas.md"
            path.write_text(
                "# Ideas\n\n"
                "## Todo\n"
                "- First idea\n"
                "  - detail\n"
                "    - nested detail\n"
                "- Second idea\n",
                encoding="utf-8",
            )

            result = self.run_command("claim", path)

            self.assertEqual(result["count"], 2)
            self.assertIn("  - detail", result["ideas"][0]["text"])
            self.assertNotIn("Second idea", result["ideas"][0]["text"])

    def test_claim_only_processes_top_level_bullets_in_todo(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ideas.md"
            path.write_text(
                "# Ideas\n\n"
                "## Todo\n"
                "- First idea\n"
                "  - detail\n"
                "- Second idea\n\n"
                "## Backlog\n"
                "- Ignored idea\n"
                "  - ignored detail\n",
                encoding="utf-8",
            )

            result = self.run_command("claim", path)

            self.assertEqual(result["count"], 2)
            self.assertIn("First idea", result["ideas"][0]["text"])
            self.assertIn("  - detail", result["ideas"][0]["text"])
            self.assertNotIn("Ignored idea", json.dumps(result))

    def test_claim_returns_no_ideas_when_todo_section_is_missing(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ideas.md"
            path.write_text(
                "# Ideas\n\n"
                "## Backlog\n"
                "- Ignored idea\n",
                encoding="utf-8",
            )

            result = self.run_command("claim", path)

            self.assertEqual(result["count"], 0)

    def test_finish_preserves_new_ideas_and_unhandled_claims(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ideas.md"
            path.write_text("- Original one\n- Original two\n", encoding="utf-8")
            claimed = self.run_command("claim", path)
            path.write_text(
                path.read_text(encoding="utf-8") + "- Added during processing\n",
                encoding="utf-8",
            )

            result = self.run_command(
                "finish",
                path,
                "--run-id",
                claimed["run_id"],
                "--handled",
                "0",
            )

            self.assertEqual(path.read_text(encoding="utf-8"), (
                "- Original two\n- Added during processing\n"
            ))
            self.assertEqual(result["removed"], [0])
            self.assertEqual(result["released"], [1])
            self.assertNotIn("kz-rush-idea-claim", path.read_text(encoding="utf-8"))

    def test_finish_does_not_delete_a_new_identical_bullet(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ideas.md"
            path.write_text("- Same idea\n", encoding="utf-8")
            claimed = self.run_command("claim", path)
            path.write_text(
                "- Same idea\n" + path.read_text(encoding="utf-8"),
                encoding="utf-8",
            )

            self.run_command(
                "finish",
                path,
                "--run-id",
                claimed["run_id"],
                "--handled",
                "0",
            )

            self.assertEqual(path.read_text(encoding="utf-8"), "- Same idea\n")

    def test_finish_releases_all_ideas_when_none_were_handled(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ideas.md"
            path.write_text("- Keep this\n  - with detail\n", encoding="utf-8")
            claimed = self.run_command("claim", path)

            result = self.run_command(
                "finish",
                path,
                "--run-id",
                claimed["run_id"],
                "--handled",
            )

            self.assertEqual(
                path.read_text(encoding="utf-8"),
                "- Keep this\n  - with detail\n",
            )
            self.assertEqual(result["removed"], [])
            self.assertEqual(result["released"], [0])

    def test_claim_rejects_an_existing_marker(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ideas.md"
            path.write_text(
                "- Active <!-- kz-rush-idea-claim:abcdef123456:0:0 -->\n",
                encoding="utf-8",
            )

            result = subprocess.run(
                [sys.executable, str(SCRIPT), "claim", str(path)],
                capture_output=True,
                text=True,
                check=False,
            )

            self.assertEqual(result.returncode, 1)
            self.assertIn("active claim", json.loads(result.stderr)["error"])

    def test_finish_preserves_lines_added_inside_a_handled_idea(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "ideas.md"
            path.write_text("- Original\n  - Existing detail\n", encoding="utf-8")
            claimed = self.run_command("claim", path)
            lines = path.read_text(encoding="utf-8").splitlines(keepends=True)
            lines.insert(2, "  - Added during processing\n")
            path.write_text("".join(lines), encoding="utf-8")

            self.run_command(
                "finish",
                path,
                "--run-id",
                claimed["run_id"],
                "--handled",
                "0",
            )

            self.assertEqual(
                path.read_text(encoding="utf-8"),
                "  - Added during processing\n",
            )


if __name__ == "__main__":
    unittest.main()
