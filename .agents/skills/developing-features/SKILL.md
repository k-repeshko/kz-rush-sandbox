---
name: developing-features
description: "Runs the KZ-Rush feature pipeline from raw request through specification, implementation planning, task execution, verification, and archival. Auto mode is the default and self-reviews the specification and plan gates; interactive mode, requested by the user, stops at them. Use when the user wants a new feature or substantial feature change delivered end to end."
---

# Developing Features Workflow

This workflow coordinates this project's existing feature and task skills. Load each named skill before its phase and follow it. `AGENTS.md` remains the source of truth for project policy.

Every active feature lives in its own numbered folder under `features/backlog/`, for example `features/backlog/#1 surveys/`, mirroring task filenames. Its files are `request.md` (the raw request), `feature.md` (the approved specification), `plan.md` (the implementation plan), and `tasks/` (numbered tasks for that feature only). A finished feature is moved unchanged to `features/archive/#<F> <feature-name>/`; `features/factory/` is reserved for local factory state.

## Run mode

`developing-features` has two modes: **auto** (the default) and **interactive**.

- Run in auto mode unless the user explicitly requests interactive mode for this run — for example `/developing-features interactive`, "run developing-features interactively", or "stop at the specification and plan gates for my approval". A general go-ahead, urgency, or approval of an earlier artifact does not request interactive mode. If the request is ambiguous, use auto. If the user explicitly requests a mode during a run, honor it from the next gate.
- The mode applies to this invocation only. Do not persist it in feature files or carry it into a later invocation; later work (including a factory resume) starts in auto again unless interactive mode is requested again. Waiting for a gate approval within the same interactive invocation does not change its mode.
- **Auto (default):** complete each gate's artifact, self-review it against the request, spec, and project rules, then continue without an approval wait. The Gate 2 self-review is the go-ahead to execute that plan's task range. Auto waives only the two approval waits; it never skips request capture, specification, planning, task review, lint/build, browser verification, or archive checks.
- **Interactive:** stop at Gate 1 and Gate 2 and wait for explicit user approval. Self-review does not substitute for that approval.
- In either mode, stop and ask when a blocking product, scope, API-contract, or persistence decision is not settled by the request and existing artifacts. Auto does not authorize making those decisions for the user. Report persistent blockers and failed verification instead of continuing.

## Phase 1: Capture the request (`creating-feature-requests`)

1. Load and follow `creating-feature-requests`.
2. If the request already exists in `features/backlog/#<F> <feature-name>/request.md`, use it instead of creating a duplicate folder.
3. Produce `features/backlog/#<F> <feature-name>/request.md` with a short kebab-case feature name derived from the request.

## Phase 2: Specification (`writing-feature-specs`)

1. Load and follow `writing-feature-specs` for that feature folder.
2. Read its `request.md` and existing notes, and reconcile them with the request. Do not replace confirmed decisions or duplicate work already represented by tasks or commits.
3. Produce a plan-ready `features/backlog/#<F> <feature-name>/feature.md` with FRs, NFRs, edge cases, and resolved decisions.

**[GATE 1 — spec approval]:** Link `feature.md`, summarize its scope and decisions, and call out every unresolved item. In auto mode (the default), self-review `feature.md` against `request.md` and `AGENTS.md`, then continue. In interactive mode, wait for explicit approval before planning; if the user requests changes, update `feature.md` and ask again. Do not create `plan.md` or tasks until this gate passes.

## Phase 3: Architecture & Task Breakdown (`planning-feature-implementation`)

1. Load and follow `planning-feature-implementation` using the approved `feature.md`.
2. Produce `features/backlog/#<F> <feature-name>/plan.md` and create the ordered task files in `features/backlog/#<F> <feature-name>/tasks/` via `adding-feature-tasks`. Task numbers are per feature.
3. Verify that the plan covers the approved spec and that every task file links to both `../feature.md` and `../plan.md`.

**[GATE 2 — plan approval]:** Link `plan.md`, list the newly assigned task numbers and titles for this feature, and summarize the implementation order and verification expected. In auto mode (the default), self-review the plan and task files against `feature.md` and `AGENTS.md`, then continue. In interactive mode, wait for the user's go-ahead before any implementation. Do not invoke task execution before this gate passes.

## Phase 4: Execution & Verification (`orchestrating-feature-tasks`)

1. Load and follow `orchestrating-feature-tasks` for only the approved feature and task range, in dependency order.
2. Its delegation rules are mandatory, not optional: do not implement numbered task files directly. Delegate each implementation task to a fresh subagent with `implementing-feature-tasks`, and delegate UI verification to `testing-feature-tasks` when the task changes UI behavior. Review every worker commit and diff before starting the next task.
3. Identify tasks by feature and task number (for example feature `#1 surveys`, task `#2`); commit subjects use the feature short name as the Conventional Commit scope and omit the task number, for example `feat(surveys): ...`. Report each accepted commit, the verification actually performed, and anything left unverified or deferred.
4. **Archive the finished feature.** When every task in the approved feature is accepted and verified — including the final acceptance task — move the whole feature folder from `features/backlog/#<F> <feature-name>/` to `features/archive/#<F> <feature-name>/`, keeping its number and name. Create `features/archive/` if needed. Do not archive while any task is unfinished, failed, blocked, or unverified, or when the user asked for only part of the plan: leave the feature active and report what remains. Include the archive path in the final report. State the run mode; for an auto run, say that Gates 1 and 2 passed by self-review. If the local factory's independent finish review finds a material defect, that review may reopen the archive: move the feature back to `features/backlog/`, fix and verify it through the relevant task workflow, then archive it again. No other reopening happens without an explicit user request.

## Guardrails

- Auto is the default. The user must explicitly request interactive mode to require Gate 1 and Gate 2 approval waits. Auto never skips the phases, task review, verification, or archive checks.
- In either mode, if a new requirement, data-contract decision, or scope change appears, stop and resolve it with the user before changing the accepted spec or plan or starting more work.
- Existing requests, specs, plans, task numbers, and implemented work are state: inspect them instead of starting the pipeline from scratch.
- The feature folder name and number are assigned once by `creating-feature-requests`; later phases work inside it and never rename it or change its number. Do not reuse a feature number, including numbers in `features/archive/`.
- Archiving happens only at the end of a completed developing-features run. The local factory's independent finish review may reopen it for a material defect as described above. `orchestrating-feature-tasks` and partial task runs do not archive a feature.
