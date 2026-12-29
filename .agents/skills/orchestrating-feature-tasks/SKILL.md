---
name: orchestrating-feature-tasks
description: "Coordinates delivery and review of one or more numbered tasks from a feature's tasks folder via subagents, using implementing-feature-tasks, testing-feature-tasks, and acceptance gates. Use when the user asks to orchestrate or delegate several feature tasks, or explicitly asks to delegate task number N."
---

# Orchestrate Numbered Tasks

Use this skill as the `lead` when the user asks for more than one numbered task, or explicitly asks to delegate task #N. It coordinates this project's task skills; it does not replace them. `AGENTS.md` remains the source of truth for project conventions.

This skill does not create specifications, plans, or task files. Use
`planning-feature-implementation` and `adding-feature-tasks` for those phases.
Once implementation tasks exist, this skill owns their subagent delegation and
acceptance review.

## 1. Establish the scope and baseline

- **Mandatory delegation gate:** before editing any numbered task implementation, start a subagent for that task. The lead must not open an editor or apply source patches for numbered implementation tasks. Direct implementation is a workflow violation even for a task that appears small.
- **Subagent follow-up:** use a separate subagent for a task when it changes UI behavior and `testing-feature-tasks` is required. A subagent may be reused only for a same-task follow-up, never for a different task.
- Run only the tasks the user asked for. Do not assume an open-ended request means every remaining task.
- Task numbers are per feature: identify an active task by `features/backlog/#<F> <feature-name>/tasks/#N <title>.md`. If the user gives only #N and it exists in more than one feature, ask which feature they mean. Never mix numbers or task files between features.
- Archived features under `features/archive/` are finished. Do not start new work on one unless the user explicitly asks to reopen it; archiving itself belongs to `developing-features` and happens only after the whole feature is verified.
- Read `AGENTS.md`, the requested task files, and the feature's `../feature.md` and `../plan.md` that they link to. The specs are a dependency-ordered sequence: later tasks build on earlier routes, storage APIs, i18n, and components. The task files have no status field, so use their acceptance criteria and existing commits such as `feat(surveys): ...` to identify work that is already done.
- Check `git status --short` before delegating. Do not start over unrelated uncommitted tracked changes; preserve them or ask the user. Record the starting SHA so you can review the worker's commits afterward.
- Work on one task at a time, in ascending order. Do not run task implementations concurrently in the shared working tree; they would interfere with each other's changes and commits.
- `features/`, `.agents/`, and `AGENTS.md` are local and gitignored. They must not be included in task commits. (`implementing-feature-tasks` may still update `AGENTS.md` when a task adds a script, tool, or top-level source directory.)

## 2. Choose delegation settings

- For worker subagents, rely on runtime defaults: do not set `model`, `reasoning_effort`, or `context_tier` unless the user explicitly requests one of them for this task.
- Do not call model-discovery tools (for example `list_subagent_models`) as part of normal orchestration; this workflow is provider-agnostic and should stay portable across agent runtimes.
- If the user explicitly names a model, pass only that requested `model` value and leave other overrides unset unless the user also asked for them.

## 3. Build a self-contained handoff

Each subagent starts with a clean context. Use `subagent` for the worker and put every fact it needs in the prompt:

1. Tell it to read `AGENTS.md`, the exact feature and task file (`features/backlog/#<F> <feature-name>/tasks/#N <title>.md`), and the `feature.md` and `plan.md` that task links to before editing.
2. Tell it to load the local `implementing-feature-tasks` skill before editing. If the task changes UI behavior or calls for verification, tell it to load and follow `testing-feature-tasks` as well; lint and build do not verify browser behavior.
3. State the feature folder name, feature number, task number, and strict scope. It must implement only that task, not later tasks, and must follow `implementing-feature-tasks`'s verification and commit rules. Preserve unrelated local changes and do not modify the task specs, `feature.md`, or `plan.md`.
4. Include the accepted commit and concise handoff facts from previous tasks: actual routes, i18n hook/API and key conventions, storage exports and keys, shared components, and helper signatures. Describe what exists, not an invented target API. Only carry forward facts you confirmed while reviewing the previous task.

Ask the worker to return:

- the commit hash and subject (or explain why there is no commit, as can be valid for a verification-only task with no fixes);
- changed files;
- the exact `npm run lint` and `npm run build` results;
- the browser checks performed and their results for UI work;
- any unresolved issue or unverified requirement;
- concise handoff notes for the next task.

## 4. Review before starting the next task

Treat the worker's summary as a claim to check, not proof.

- Confirm the worker's commit(s) are based on the accepted baseline and that no tracked changes were left uncommitted:

  ```sh
  git status --short
  git log --oneline <baseline>..HEAD
  git diff --stat <baseline>..HEAD
  git diff <baseline>..HEAD
  ```

- Read the actual diff against every acceptance criterion in the task. Check that implementation commits use `type(feature-short-name): ...` and omit the task number. For example, task #4 of feature #16 `survey-creation-wizard` uses `feat(survey-creation-wizard): ...`. A verification-only task such as #6 may legitimately have no commit when it found no defects; do not ask for an empty commit.
- Check the project rules in `AGENTS.md` and the existing skills. In particular, look for out-of-scope work, committed ignored/generated files, a backend or proxy, direct domain persistence outside `src/storage/` (the language preference belongs to the i18n layer), interface copy missing from either `src/i18n/en.ts` or `src/i18n/ru.ts`, logic left in `.tsx` files, missing folder barrels, or hand-built UI where `@kz-rush/site-ui` has an equivalent.
- Require real verification evidence. `implementing-feature-tasks` requires passing lint and build; UI behavior must also be checked with `testing-feature-tasks` in Chrome through Playwright, not inferred from a successful build. Re-run `npm run lint` and `npm run build`, and the relevant browser check when practical, if the report is missing, inconsistent, or you are unsure.
- If a requirement fails or the change is out of scope, do not start the next task. Send specific findings to the worker and have it make a scoped follow-up (or start a new worker with the same task constraints if needed). Re-review the resulting commit(s). If the blocker persists, stop and report it rather than marking the task done.
- After accepting the task, record its accepted commit and only the verified handoff facts needed by the next worker.

## 5. Report

Report each accepted task with its numbered feature folder and task number (for example `#1 surveys`, task #3), its commit, what verification actually passed, and anything left unverified or deferred. Do not present a task as complete when its review gate or required checks did not pass.
