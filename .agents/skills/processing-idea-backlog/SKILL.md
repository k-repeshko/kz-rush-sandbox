---
name: processing-idea-backlog
description: "Processes only top-level ideas in the Todo section of features/ideas.md into separate numbered feature requests, ignoring Backlog items. Use when asked to process, drain, convert, or triage the ideas Todo section; do not use for a single raw idea or for editing a feature request."
---

# Process the Idea Backlog

Convert every top-level Markdown bullet under the `Todo` heading in `features/ideas.md` into its own feature request. Ignore the entire `Backlog` section and every other section. Treat indented bullets and other continuation lines before the next top-level bullet or section heading as details of their parent idea. Do not process nested points as separate ideas.

Use `features/ideas.md` as the source of truth. Do not fall back to `ideas.md` at the repository root or infer another backlog location.

When `Todo` is present as a Markdown heading, such as `## Todo`, claim only the lines from that section until the next heading of the same or higher level. If `Todo` is missing, create no requests. Do not use or infer a backlog location outside the named `Todo` section.

## 1. Claim the initial snapshot

From the repository root, run:

```bash
python3 .agents/skills/processing-idea-backlog/scripts/idea_backlog.py claim features/ideas.md
```

Run this before invoking `creating-feature-requests`. The command inserts temporary claim markers on every line of every initial idea in `features/ideas.md` and prints JSON containing:

- `run_id`
- `ideas`, each with an `id` and the complete original Markdown block in `text`
- `count`
- `resumed: false`

If it reports an active claim, stop without changing the file and report the interrupted run. Do not overwrite or manually remove those markers. If `count` is `0`, finish with no changes.

## 2. Create one request per claimed idea

For each item in the returned `ideas` array, invoke the `creating-feature-requests` skill with that item's complete `text`. Preserve its wording, including nested detail bullets.

Process items sequentially so each feature-number allocation and final check sees the request created by the previous item. After each invocation:

1. Confirm the expected active feature request file exists.
2. Add the idea's `id` to the handled list only after that confirmation.
3. If a request cannot be created, keep that id unhandled and continue with the remaining ideas when safe.

Do not create a feature request from an unmarked bullet added after the claim step.

## 3. Remove only handled initial ideas

Pass all successfully handled ids to the helper, for example:

```bash
python3 .agents/skills/processing-idea-backlog/scripts/idea_backlog.py finish features/ideas.md \
  --run-id RUN_ID \
  --handled 0 1 4
```

The helper atomically removes the marked lines for those ids, removes all remaining markers for the same run, and leaves unhandled or newly added lines untouched.

If no ideas were handled, finish with `--handled` and no ids:

```bash
python3 .agents/skills/processing-idea-backlog/scripts/idea_backlog.py finish features/ideas.md \
  --run-id RUN_ID \
  --handled
```

Run the finish command even after a partial failure. This releases claim markers without deleting failed ideas.

## 4. Verify and report

Read the resulting `features/ideas.md` and helper JSON:

- Every successfully handled initial idea is gone.
- Every failed or unprocessed initial idea remains without a claim marker.
- Ideas or nested details added during processing remain.
- No marker from this run remains.
- The newly created `request.md` files are all present.

Report each created feature request and list any idea left in the backlog. Do not silently drop an item.
