#!/usr/bin/env python3
"""Claim and clean top-level ideas without touching concurrently added bullets."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import tempfile
import uuid
from pathlib import Path


TOP_LEVEL_BULLET = re.compile(r"^[*+-][ \t]+")
HEADING = re.compile(r"^(?P<marks>#{1,6})[ \t]+(?P<title>.*?)[ \t]*$")
MARKER = re.compile(
    r"^(?P<prefix>.*?)[ \t]*<!-- kz-rush-idea-claim:"
    r"(?P<run_id>[0-9a-f]{12}):(?P<idea_id>[0-9]+):"
    r"(?P<line_id>[0-9]+) -->[ \t]*$"
)


def read_lines(path: Path) -> list[str]:
    if not path.exists():
        raise ValueError(f"{path} does not exist")
    if not path.is_file():
        raise ValueError(f"{path} is not a file")
    return path.read_text(encoding="utf-8").splitlines(keepends=True)


def find_todo_range(lines: list[str]) -> tuple[int, int] | None:
    todo_start: int | None = None
    todo_level: int | None = None

    for index, line in enumerate(lines):
        match = HEADING.fullmatch(line.rstrip("\r\n"))
        if not match:
            continue
        title = match.group("title").strip()
        level = len(match.group("marks"))
        if todo_start is None and title.lower() == "todo":
            todo_start = index + 1
            todo_level = level
            continue
        if todo_start is not None and todo_level is not None and level <= todo_level:
            return todo_start, index

    if todo_start is None:
        return None
    return todo_start, len(lines)


def write_atomic(path: Path, text: str) -> None:
    mode = path.stat().st_mode
    descriptor, temporary_name = tempfile.mkstemp(
        dir=path.parent, prefix=f".{path.name}.", text=True
    )
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="") as temporary:
            temporary.write(text)
            temporary.flush()
            os.fsync(temporary.fileno())
        os.chmod(temporary_name, mode)
        os.replace(temporary_name, path)
    finally:
        if os.path.exists(temporary_name):
            os.unlink(temporary_name)


def claim(path: Path) -> dict[str, object]:
    lines = read_lines(path)
    active_runs = sorted(
        {
            match.group("run_id")
            for line in lines
            if (match := MARKER.fullmatch(line.rstrip("\r\n")))
        }
    )
    if active_runs:
        raise ValueError(
            "ideas.md already contains an active claim; "
            f"run ids: {', '.join(active_runs)}"
        )

    todo_range = find_todo_range(lines)
    has_heading = any(
        HEADING.fullmatch(line.rstrip("\r\n"))
        for line in lines
    )
    if todo_range is None and has_heading:
        return {"run_id": None, "ideas": [], "count": 0, "resumed": False}
    if todo_range is None:
        todo_range = (0, len(lines))

    if todo_range is not None:
        todo_start, todo_end = todo_range
        starts = [
            index
            for index in range(todo_start, todo_end)
            if TOP_LEVEL_BULLET.match(lines[index])
        ]
    if not starts:
        return {"run_id": None, "ideas": [], "count": 0, "resumed": False}

    run_id = uuid.uuid4().hex[:12]
    ideas: list[dict[str, object]] = []
    output: list[str] = []
    todo_start, todo_end = todo_range
    previous_start = todo_start

    for idea_id, start in enumerate(starts):
        end = (
            starts[idea_id + 1]
            if idea_id + 1 < len(starts)
            else todo_range[1]
        )
        block = lines[start:end]
        output.extend(lines[previous_start:start])
        for line_id, original_line in enumerate(block):
            line_ending = (
                "\r\n"
                if original_line.endswith("\r\n")
                else "\n"
                if original_line.endswith("\n")
                else ""
            )
            line_body = (
                original_line[: -len(line_ending)] if line_ending else original_line
            )
            output.append(
                f"{line_body} <!-- kz-rush-idea-claim:"
                f"{run_id}:{idea_id}:{line_id} -->{line_ending}"
            )
        ideas.append({"id": idea_id, "text": "".join(block)})
        previous_start = end

    output.extend(lines[previous_start:todo_end])
    write_atomic(
        path,
        "".join(lines[:todo_start] + output + lines[todo_end:]),
    )
    return {
        "run_id": run_id,
        "ideas": ideas,
        "count": len(ideas),
        "resumed": False,
    }


def finish(path: Path, run_id: str, handled: list[int]) -> dict[str, object]:
    lines = read_lines(path)
    marked: list[tuple[int, int]] = []

    for index, line in enumerate(lines):
        match = MARKER.fullmatch(line.rstrip("\r\n"))
        if match and match.group("run_id") == run_id:
            marked.append((index, int(match.group("idea_id"))))

    if not marked:
        raise ValueError(f"no active claim found for run id {run_id}")

    marked_ids = {idea_id for _, idea_id in marked}
    handled_set = set(handled)
    unknown = sorted(handled_set - marked_ids)
    if unknown:
        raise ValueError(
            f"handled ids do not belong to run {run_id}: "
            + ", ".join(str(idea_id) for idea_id in unknown)
        )

    output: list[str] = []
    removed: set[int] = set()
    released: set[int] = set()
    marker_by_line = {line_index: idea_id for line_index, idea_id in marked}

    for line_index, line in enumerate(lines):
        idea_id = marker_by_line.get(line_index)
        if idea_id is None:
            output.append(line)
            continue

        if idea_id in handled_set:
            removed.add(idea_id)
        else:
            released.add(idea_id)
            match = MARKER.fullmatch(line.rstrip("\r\n"))
            assert match is not None
            line_ending = (
                "\r\n"
                if line.endswith("\r\n")
                else "\n"
                if line.endswith("\n")
                else ""
            )
            output.append(f"{match.group('prefix')}{line_ending}")

    write_atomic(path, "".join(output))
    return {
        "run_id": run_id,
        "removed": sorted(removed),
        "released": sorted(released),
    }


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    subparsers = parser.add_subparsers(dest="command", required=True)

    claim_parser = subparsers.add_parser("claim")
    claim_parser.add_argument("path", type=Path)

    finish_parser = subparsers.add_parser("finish")
    finish_parser.add_argument("path", type=Path)
    finish_parser.add_argument("--run-id", required=True)
    finish_parser.add_argument("--handled", nargs="*", type=int, required=True)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        if args.command == "claim":
            result = claim(args.path)
        else:
            result = finish(args.path, args.run_id, args.handled)
    except ValueError as error:
        print(json.dumps({"error": str(error)}), file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
