#!/usr/bin/env python3
"""Check the deterministic parts of an Agent Skill package.

Usage:
    python3 validate_skill.py PATH_TO_SKILL_DIR

The validator uses only the Python standard library. It checks frontmatter
constraints, the SKILL.md line budget, local Markdown links, direct references,
and the table-of-contents rule for long reference files. It does not judge
whether the instructions are correct, concise, or effective.

Exit status is 0 when there are no errors and 1 otherwise. Warnings do not
fail the check; review them against the authoring checklist.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple
from urllib.parse import unquote

# Constraints from the Agent Skills guidance.
NAME_MAX_CHARS = 64
DESCRIPTION_MAX_CHARS = 1024
# Guidance recommends keeping loaded instructions under 500 lines and adding a
# contents section to reference files longer than 100 lines.
SKILL_BODY_LINE_LIMIT = 500
REFERENCE_TOC_LINE_THRESHOLD = 100

NAME_PATTERN = re.compile(r"^[a-z0-9-]+$")
XML_TAG_PATTERN = re.compile(r"<\s*/?\s*[A-Za-z][^>]*>")
RESERVED_NAME_PARTS = ("anthropic", "claude")
BLOCK_HEADER_PATTERN = re.compile(r"^([|>])([+-]?)([1-9]?)([+-]?)(?:\s+#.*)?$")
CONTENTS_HEADING_PATTERN = re.compile(
    r"^#{1,6}\s+(?:table\s+of\s+contents|contents)\s*:?\s*$",
    re.IGNORECASE | re.MULTILINE,
)
FENCE_PATTERN = re.compile(r"^\s*(`{3,}|~{3,})")
LINK_PATTERN = re.compile(
    r"!?\[[^\]\n]*\]\(\s*(<[^>\n]+>|[^)\s]+)(?:\s+[\"'][^)]*)?\s*\)"
)


class Findings:
    def __init__(self) -> None:
        self.errors: List[str] = []
        self.warnings: List[str] = []

    def error(self, message: str) -> None:
        self.errors.append(message)

    def warning(self, message: str) -> None:
        self.warnings.append(message)


class NonScalarValue:
    """Marker for a YAML value that is not a plain string."""

    def __init__(self, kind: str) -> None:
        self.kind = kind


def _split_frontmatter(
    text: str,
) -> Tuple[List[str], List[str], Optional[str]]:
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return [], lines, "SKILL.md must start with a '---' frontmatter delimiter."

    closing_index = None
    for index in range(1, len(lines)):
        if lines[index].strip() == "---":
            closing_index = index
            break

    if closing_index is None:
        return [], lines, "The YAML frontmatter is missing its closing '---'."

    return lines[1:closing_index], lines[closing_index + 1 :], None


def _parse_block_scalar(header: str, continuation: List[str]) -> str:
    match = BLOCK_HEADER_PATTERN.match(header)
    if match is None:
        raise ValueError(
            "a value starting with '|' or '>' must use a valid block-scalar header or be quoted"
        )

    style = match.group(1)
    flags = match.group(2) + match.group(4)
    nonblank = [line for line in continuation if line.strip()]
    if not nonblank:
        return ""

    indent = min(len(line) - len(line.lstrip(" ")) for line in nonblank)
    content = [
        line[indent:] if line.strip() else "" for line in continuation
    ]

    if style == "|":
        joined = "\n".join(content)
    else:
        pieces: List[str] = []
        for index, line in enumerate(content):
            pieces.append(line)
            if index == len(content) - 1:
                continue
            if line and content[index + 1]:
                pieces.append(" ")
            else:
                pieces.append("\n")
        joined = "".join(pieces)

    joined = joined.rstrip("\n")
    if "-" in flags:
        return joined
    if not joined:
        return ""
    # Default YAML clip behavior adds one final newline; '+' keeps trailing
    # blank lines, which do not affect the limits checked here.
    return joined + "\n"


def _parse_scalar(first_line: str, continuation: List[str]) -> object:
    first = first_line.strip()

    if first.startswith(("|", ">")):
        return _parse_block_scalar(first, continuation)

    pieces = [first] + [line.strip() for line in continuation if line.strip()]
    joined = " ".join(pieces).strip()
    if not joined:
        return ""

    if joined.startswith("'"):
        value_parts: List[str] = []
        index = 1
        while index < len(joined):
            char = joined[index]
            if char == "'":
                if index + 1 < len(joined) and joined[index + 1] == "'":
                    value_parts.append("'")
                    index += 2
                    continue
                tail = joined[index + 1 :].strip()
                if tail and not tail.startswith("#"):
                    raise ValueError("unexpected text after the closing single quote")
                return "".join(value_parts)
            value_parts.append(char)
            index += 1
        raise ValueError("unterminated single-quoted value")

    if joined.startswith('"'):
        try:
            value, end = json.JSONDecoder().raw_decode(joined)
        except json.JSONDecodeError as exc:
            raise ValueError(
                "invalid double-quoted YAML value; prefer a single line with JSON-style escapes"
            ) from exc
        tail = joined[end:].strip()
        if tail and not tail.startswith("#"):
            raise ValueError("unexpected text after the closing double quote")
        if not isinstance(value, str):
            return NonScalarValue("non-string YAML scalar")
        return value

    if joined.startswith("#"):
        return ""

    # A comment in a plain scalar starts after whitespace. Removing it first
    # also makes the colon check below operate on the actual value.
    plain = re.split(r"\s+#", joined, maxsplit=1)[0].rstrip()
    if not plain:
        return ""

    if plain[0] in "[{":
        kind = "list" if plain[0] == "[" else "mapping"
        return NonScalarValue(f"YAML {kind}")
    if plain[0] in "*&!%@`":
        raise ValueError("unquoted value starts with YAML syntax; quote the value")
    if plain.startswith(("- ", "? ", ": ")):
        return NonScalarValue("YAML list or mapping")
    if re.search(r":(?:\s|$)", plain):
        raise ValueError("unquoted value contains ': '; wrap the value in quotes")
    if plain.lower() in {"null", "~", "true", "false"}:
        return NonScalarValue("non-string YAML scalar")
    if re.fullmatch(r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?", plain):
        return NonScalarValue("non-string YAML scalar")
    return plain


def _parse_frontmatter(meta_lines: List[str]) -> Tuple[Dict[str, object], List[str]]:
    values: Dict[str, object] = {}
    problems: List[str] = []
    index = 0

    while index < len(meta_lines):
        line = meta_lines[index]
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            index += 1
            continue
        if line[:1] in (" ", "\t"):
            problems.append(
                f"frontmatter near line {index + 2}: indentation without a parent field"
            )
            index += 1
            continue
        if ":" not in line:
            problems.append(
                f"frontmatter near line {index + 2}: expected a 'key: value' field"
            )
            index += 1
            continue

        key, _, rest = line.partition(":")
        key = key.strip()
        if not key:
            problems.append(
                f"frontmatter near line {index + 2}: empty field name"
            )
            index += 1
            continue

        next_index = index + 1
        continuation: List[str] = []
        while next_index < len(meta_lines) and (
            not meta_lines[next_index].strip()
            or meta_lines[next_index][:1] in (" ", "\t")
        ):
            continuation.append(meta_lines[next_index])
            next_index += 1

        # Only the required fields affect Skill loading. Leave any additional
        # frontmatter fields to the host agent rather than guessing their schema.
        if key in {"name", "description"}:
            try:
                value = _parse_scalar(rest, continuation)
            except ValueError as exc:
                problems.append(
                    f"frontmatter near line {index + 2}: field '{key}': {exc}"
                )
                value = None
            if key in values:
                problems.append(f"frontmatter: duplicate field '{key}'")
            else:
                values[key] = value

        index = next_index

    return values, problems


def _validate_metadata(
    values: Dict[str, object], skill_dir: Path, findings: Findings
) -> None:
    for field in ("name", "description"):
        if field not in values:
            findings.error(f"frontmatter is missing required field '{field}'")

    name = values.get("name")
    if "name" in values:
        if isinstance(name, NonScalarValue):
            findings.error(f"frontmatter 'name' must be a string, not a {name.kind}.")
        elif not isinstance(name, str) or not name.strip():
            findings.error("frontmatter 'name' must be a non-empty string.")
        else:
            if len(name) > NAME_MAX_CHARS:
                findings.error(
                    f"frontmatter 'name' is {len(name)} characters; the maximum is {NAME_MAX_CHARS}."
                )
            if not NAME_PATTERN.fullmatch(name):
                findings.error(
                    "frontmatter 'name' may contain only lowercase letters, numbers, and hyphens."
                )
            if XML_TAG_PATTERN.search(name):
                findings.error("frontmatter 'name' must not contain XML tags.")
            for reserved in RESERVED_NAME_PARTS:
                if reserved in name.lower():
                    findings.error(
                        f"frontmatter 'name' must not contain the reserved word '{reserved}'."
                    )
            if name != skill_dir.name:
                findings.warning(
                    f"directory name '{skill_dir.name}' differs from frontmatter name '{name}'; "
                    "matching them keeps the package easy to find."
                )

    description = values.get("description")
    if "description" in values:
        if isinstance(description, NonScalarValue):
            findings.error(
                f"frontmatter 'description' must be a string, not a {description.kind}."
            )
        elif not isinstance(description, str) or not description.strip():
            findings.error("frontmatter 'description' must be a non-empty string.")
        else:
            if len(description) > DESCRIPTION_MAX_CHARS:
                findings.error(
                    f"frontmatter 'description' is {len(description)} characters; "
                    f"the maximum is {DESCRIPTION_MAX_CHARS}."
                )
            if XML_TAG_PATTERN.search(description):
                findings.error("frontmatter 'description' must not contain XML tags.")
            if re.search(
                r"(?i)\b(?:I can help|you can use this|I will help)\b", description
            ):
                findings.warning(
                    "frontmatter 'description' appears first- or second-person; "
                    "describe the Skill in third person."
                )


def _strip_code(text: str) -> str:
    """Blank fenced and inline code while preserving line numbers."""

    kept: List[str] = []
    fence: Optional[str] = None

    for line in text.splitlines():
        match = FENCE_PATTERN.match(line)
        if match is not None:
            marker = match.group(1)
            if fence is None:
                fence = marker
                kept.append("")
                continue
            if marker[0] == fence[0] and len(marker) >= len(fence):
                fence = None
                kept.append("")
                continue

        if fence is not None:
            kept.append("")
        else:
            kept.append(re.sub(r"`[^`\n]*`", "", line))

    return "\n".join(kept)


def _is_external_target(target: str) -> bool:
    return bool(
        target.startswith("//")
        or re.match(r"^[A-Za-z][A-Za-z0-9+.-]*:", target)
    )


def _find_markdown_links(
    markdown_path: Path, root: Path, findings: Findings
) -> List[Tuple[Path, bool]]:
    """Return (resolved target, stays inside Skill directory) for local links."""

    try:
        text = markdown_path.read_text(encoding="utf-8-sig")
    except (OSError, UnicodeError) as exc:
        findings.error(
            f"{markdown_path.relative_to(root).as_posix()}: could not read Markdown: {exc}"
        )
        return []

    try:
        source_label = markdown_path.relative_to(root).as_posix()
    except ValueError:
        source_label = markdown_path.name

    links: List[Tuple[Path, bool]] = []
    processed = _strip_code(text)

    for match in LINK_PATTERN.finditer(processed):
        raw_target = match.group(1).strip()
        if raw_target.startswith("<") and raw_target.endswith(">"):
            raw_target = raw_target[1:-1]
        if not raw_target or raw_target.startswith("#"):
            continue
        if _is_external_target(raw_target):
            continue

        line_number = processed.count("\n", 0, match.start()) + 1
        target = raw_target.split("#", 1)[0].split("?", 1)[0]
        if not target:
            continue
        target = unquote(target)

        if "\\" in target:
            findings.error(
                f"{source_label}:{line_number}: use forward slashes in local link '{raw_target}'."
            )
            continue

        if target.startswith(("/", "~")):
            findings.warning(
                f"{source_label}:{line_number}: prefer a relative local link over '{raw_target}'."
            )

        resolved = (markdown_path.parent / target).resolve()
        try:
            resolved.relative_to(root)
            stays_inside = True
        except ValueError:
            stays_inside = False
            findings.warning(
                f"{source_label}:{line_number}: link '{raw_target}' leaves the Skill directory."
            )

        if not resolved.exists():
            findings.error(
                f"{source_label}:{line_number}: local link target does not exist: '{raw_target}'."
            )
        elif resolved.is_dir():
            findings.error(
                f"{source_label}:{line_number}: local link points to a directory, not a file: '{raw_target}'."
            )

        links.append((resolved, stays_inside))

    return links


def _looks_like_reference(markdown_path: Path, root: Path) -> bool:
    relative = markdown_path.relative_to(root)
    if relative.name.lower() in {"readme.md", "changelog.md", "license.md"}:
        return False
    if any(part.lower() in {"references", "reference"} for part in relative.parts[:-1]):
        return True
    return len(relative.parts) == 1


def _validate_links(skill_dir: Path, skill_md: Path, findings: Findings) -> None:
    try:
        markdown_files = sorted(
            path for path in skill_dir.rglob("*.md") if path.is_file()
        )
    except OSError as exc:
        findings.error(f"could not inspect Markdown files: {exc}")
        return

    direct_markdown: Set[Path] = set()
    links_by_file: Dict[Path, List[Tuple[Path, bool]]] = {}

    for markdown_path in markdown_files:
        links = _find_markdown_links(markdown_path, skill_dir, findings)
        links_by_file[markdown_path] = links
        if markdown_path.resolve() == skill_md.resolve():
            direct_markdown = {
                target.resolve()
                for target, inside in links
                if inside and target.suffix.lower() == ".md"
            }

    markdown_by_resolved = {
        path.resolve(): path for path in markdown_files
    }

    for markdown_path in markdown_files:
        if markdown_path.resolve() == skill_md.resolve():
            continue
        if not _looks_like_reference(markdown_path, skill_dir):
            continue
        label = markdown_path.relative_to(skill_dir).as_posix()
        if markdown_path.resolve() not in direct_markdown:
            findings.warning(
                f"{label}: reference file is not linked directly from SKILL.md; "
                "link it there so references stay one level deep."
            )
        try:
            line_count = len(markdown_path.read_text(encoding="utf-8-sig").splitlines())
        except (OSError, UnicodeError):
            continue
        if line_count > REFERENCE_TOC_LINE_THRESHOLD:
            content = markdown_path.read_text(encoding="utf-8-sig")
            if CONTENTS_HEADING_PATTERN.search(content) is None:
                findings.warning(
                    f"{label}: {line_count} lines without a 'Contents' or "
                    "'Table of contents' heading."
                )

    for source_path, links in links_by_file.items():
        if source_path.resolve() == skill_md.resolve():
            continue
        source_label = source_path.relative_to(skill_dir).as_posix()
        for target, inside in links:
            if not inside or target.suffix.lower() != ".md":
                continue
            target = target.resolve()
            if target == source_path.resolve() or target == skill_md.resolve():
                continue
            if target in markdown_by_resolved and target not in direct_markdown:
                target_label = target.relative_to(skill_dir).as_posix()
                findings.warning(
                    f"{source_label}: links to '{target_label}' from another reference; "
                    "link it directly from SKILL.md instead (references stay one level deep)."
                )


def _emit_report(skill_dir: Path, findings: Findings) -> None:
    status = "FAIL" if findings.errors else "PASS"
    print(f"{status}: {skill_dir}")

    if findings.errors:
        print("Errors:")
        for message in findings.errors:
            print(f"  - {message}")
    if findings.warnings:
        print("Warnings:")
        for message in findings.warnings:
            print(f"  - {message}")

    print(
        f"{len(findings.errors)} error(s), {len(findings.warnings)} warning(s)"
    )


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Check an Agent Skill directory for structural problems."
    )
    parser.add_argument("skill_dir", help="path to the directory containing SKILL.md")
    args = parser.parse_args(argv)

    skill_dir = Path(args.skill_dir).expanduser().resolve()
    findings = Findings()

    if not skill_dir.is_dir():
        print(f"ERROR: not a directory: {skill_dir}")
        return 1

    skill_md = skill_dir / "SKILL.md"
    if not skill_md.is_file():
        print(f"ERROR: missing SKILL.md in {skill_dir}")
        return 1

    try:
        text = skill_md.read_text(encoding="utf-8-sig")
    except (OSError, UnicodeError) as exc:
        print(f"ERROR: could not read {skill_md}: {exc}")
        return 1

    meta_lines, body_lines, split_error = _split_frontmatter(text)
    if split_error is not None:
        findings.error(split_error)
    else:
        values, frontmatter_problems = _parse_frontmatter(meta_lines)
        for problem in frontmatter_problems:
            findings.error(problem)
        _validate_metadata(values, skill_dir, findings)

        if not "\n".join(body_lines).strip():
            findings.error("SKILL.md has an empty body.")
        if len(body_lines) > SKILL_BODY_LINE_LIMIT:
            findings.error(
                f"SKILL.md body is {len(body_lines)} lines; keep it within "
                f"{SKILL_BODY_LINE_LIMIT} lines and move detail to references."
            )
        elif len(body_lines) > 450:
            findings.warning(
                f"SKILL.md body is {len(body_lines)} lines and close to the "
                f"{SKILL_BODY_LINE_LIMIT}-line budget."
            )

    _validate_links(skill_dir, skill_md, findings)
    _emit_report(skill_dir, findings)
    return 1 if findings.errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
