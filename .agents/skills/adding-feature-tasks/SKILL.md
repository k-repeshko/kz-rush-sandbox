---
name: adding-feature-tasks
description: "Adds the next numbered task file to an existing numbered feature's tasks folder from the user's description, choosing a concise title without implementing the work. Use when the user asks to add, create, or record a feature task or task spec rather than carry out an existing task."
---

# Adding a task to a feature

Every task belongs to one active feature and lives in `features/backlog/#<F> <feature-name>/tasks/`. Use this skill only to write the task file; do not implement the work.

1. **Choose the feature.** Use the feature the user named or the feature clearly in context. If it is unclear and exactly one active feature folder exists under `features/backlog/` (ignore `features/archive/` and `features/factory/`), use that one; otherwise list the active feature folders and ask which feature the task is for. Archived features are finished: do not add tasks to them unless the user explicitly asks to reopen one. If no feature exists yet, do not create a feature folder yourself: tell the user to run `creating-feature-requests` first. Read the feature's `feature.md` and `plan.md` when present so the task fits the feature without contradicting or expanding it.
2. **Allocate the next number for that feature.** Inspect only files directly in its `tasks/` folder whose names match `#<N> <title>.md`. Find the largest number `N`, add 1, and start at 1 when there are none. Numbers are per feature: ignore other folders, other filenames, subdirectories, file counts, and alphabetical order. Numbers can have gaps and multiple digits. Recheck before writing and recalculate if that number has appeared.
3. **Choose a concise title.** Usually 1–5 words, matching the language and style of existing task titles. Describe the task's essence rather than repeating its opening words. Do not include the number, the word "task", a date, or `.md`; use only filename-safe characters.
4. **Create the task file.** The path is `features/backlog/#<F> <feature-name>/tasks/#<N> <Title>.md`; create `tasks/` if needed. Inside, write:

   ```markdown
   # <Title>

   <task description>
   ```

   Base the file on the user's description and preserve every requirement and constraint. You may format it with Markdown, but do not add requirements or change the user's meaning. Do not edit `feature.md` or `plan.md`.
5. **Report the result.** Give the feature folder name, task number, title, and created file path (for example `#1 surveys`, task #3). Do not retell the task's content.

If the user did not include a task description, ask for one. If the description is ambiguous but can be saved as is, do not ask clarifying questions — come up with a title yourself.
