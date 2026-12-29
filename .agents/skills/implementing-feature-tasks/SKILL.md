---
name: implementing-feature-tasks
description: "Implements one numbered task from a feature's tasks folder in this React, TypeScript, Vite, and @kz-rush/site-ui project, verifies the change, and commits the scoped work. Use when asked to carry out, implement, or fix feature task number N for a named feature."
---

# Carry out a task from a feature's `tasks/`

Use this skill when the user asks you to carry out task #N of a feature (for example `features/backlog/#1 surveys`, task #3). Active feature folders are under `features/backlog/`; task numbers are per feature, so always confirm the feature folder. The root `AGENTS.md` is the source of truth for project conventions; inspect current source files as well, because its project-state summary can lag. This skill covers the task workflow and verification.

## 1. Find and read the task

- Find `features/backlog/#<F> <feature-name>/tasks/#N <title>.md` (the filename starts with `#N `). If the user gave only #N and it exists in more than one feature, ask which feature they mean. If it is missing, list the available task files for that feature. A feature under `features/archive/` is finished: confirm with the user before changing or reopening it.
- Read the task and `AGENTS.md` before editing.
- Read the feature docs the task links to, typically `../feature.md` and `../plan.md`, and any other referenced document (paths are relative to the task file).
- Check `git status` first and preserve unrelated local changes.

## 2. Follow project conventions

- Use `@kz-rush/site-ui` as required by `AGENTS.md`. Read `node_modules/@kz-rush/site-ui/README.md` before choosing components or props, and import only from the package root.
- Follow the app structure, code conventions, and persistence rules in `AGENTS.md`. Keep `.tsx` files declarative and put state, validation, data access, handlers, and derived values in the adjacent `.logic.ts` files.
- For English/Russian UI, follow the i18n rules in `AGENTS.md`: add every interface string to both dictionaries, never hard-code copy, and do not translate user-entered content.
- For persistence, use only the approved storage modules described in `AGENTS.md`; do not access `localStorage` directly from pages or components or add a backend.

## 3. Verify

- Check `package.json` for the configured scripts; do not invoke missing scripts or assume Prettier or a test runner exists. Match the existing style manually unless a formatter is configured. If the task adds tooling, follow any updated repository guidance.
- Run both configured checks from the repository root:

  ```sh
  npm run lint
  npm run build
  ```

- For UI behavior, use the `testing-feature-tasks` skill to verify the changed flow in Chrome through Playwright. Its browser checks complement, rather than replace, lint and build.
- Fix all lint, TypeScript, and build errors. Do not commit if either command fails.
- Before committing, re-read the relevant `AGENTS.md` sections and review the diff for violations of site-ui usage, app structure and logic separation, English/Russian copy, persistence, and code conventions. In particular, no interface copy may live outside the `en`/`ru` dictionaries, and persisted domain-data access must stay in the approved storage modules. Do not commit generated `dist/` files. Never hand-edit `package-lock.json`.
- If the task adds a script, tool, or top-level source directory, update `AGENTS.md` as required by the project instructions.

## 4. Commit and report

- The task workflow authorizes a commit. After verification passes, review `git status` and the diff, then stage only the files belonging to this task (including intended deletions). Do not use a blind `git add -A`, which can include unrelated local changes. The local `features/`, `.agents/`, and `AGENTS.md` files are gitignored and should not be staged.
- Create a Conventional Commit from the feature's short name and the task number, not the feature number: task #2 of feature #16 `survey-creation-wizard` uses `feat(survey-creation-wizard/#2): ...`; task #5 of feature #20 `component-css-encapsulation` uses `fix(component-css-encapsulation/#5): ...`. Use an appropriate commit type and a concise title.
- A verification-only task that finds no defects may need no commit; report that outcome rather than creating an empty commit.
- Report briefly what was done, which files changed, and the commit message. Do not commit when verification fails.
