---
name: planning-feature-implementation
description: "Turns an approved numbered feature specification into an implementation plan and an ordered set of atomic task files for that feature. Use after the feature spec is approved and before task delegation or execution, when a numbered feature needs a plan or task breakdown."
---

# Feature Implementation Plan

Turn the approved feature specification into concrete implementation decisions and a reviewable sequence of task specs. Plan only: do not implement code, start task execution, or change the approved requirements here.

## 1. Load the baseline

- Read `features/backlog/#<F> <feature-name>/feature.md`, `features/backlog/#<F> <feature-name>/request.md`, `AGENTS.md`, and any API/schema notes linked from the spec. If `feature.md` is missing, has not passed the Gate 1 review, or contains a blocking decision, return to the `writing-feature-specs` skill and apply the active run's mode to that gate. The feature number is fixed; work inside its numbered folder and never rename it. A feature under `features/archive/` is finished; only plan work for it if the user explicitly asks to reopen it.
- Load `adding-feature-tasks`, `implementing-feature-tasks`, `testing-feature-tasks`, and `orchestrating-feature-tasks`: the plan must produce task files that fit their numbering, scope, verification, and review process.
- Inspect the real repository rather than relying on summaries: `git status`, `git log`, routing, layout, i18n dictionaries, storage/API code, relevant feature files, and `features/backlog/#<F> <feature-name>/tasks/`. Read `AGENTS.md` for policy, but trust current source files when its project-state notes lag. Reuse foundations already present rather than recreating them. Task files have no status field, so use the code and task commits to identify completed work.
- Read `node_modules/@kz-rush/site-ui/README.md` and verify the exports and props used in the plan. Site-ui is the standard UI and layout library.
- Look at existing plans and recent task files for style, but do not modify completed specs or tasks or duplicate their scope. Tasks belong to one feature; never reuse or renumber another feature's tasks.

## 2. Write `features/backlog/#<F> <feature-name>/plan.md`

Document only decisions implementers need. Omit irrelevant sections, but cover:
1. **Scope & routes:** what already exists and is reused, exact new URL paths and page components, and how routes fit the existing router/layout and not-found handling.
2. **Data & integration:** exact app field names, types, nullability, validation, normalization, and serialization; link the agreed API contract and specify endpoint mapping and the single `src/api/` module or the approved `src/storage/` module involved. External HTTP calls belong in one API module; components must not call `fetch` directly. Do not invent endpoints or add a backend/proxy. Use browser persistence only when the spec requires it and the storage module is approved; specify a versioned key, malformed-data handling, and quota/write failure handling. The surveys store is not a default for new features. Where useful, distinguish the saved record from temporary working-copy fields and state ordering rules explicitly. App models use the repo's snake_case convention (as in survey types), with API casing mapped at the boundary.
3. **File structure & reuse:** exact paths consistent with `AGENTS.md`: pages and app components with `.tsx`, `.logic.ts` where needed, and `index.ts`; shared logic in established shared locations; relative imports with explicit extensions and imports through barrels. Put state, handlers, validation, and data access in logic files, not `.tsx`. Reuse existing site-ui and app components before adding components.
4. **UI & i18n mapping:** for each screen/state, name the specific site-ui components from the README, loading/empty/error/validation presentation, navigation actions, and accessibility requirements. Interface text goes into both `src/i18n/en.ts` and `src/i18n/ru.ts`; format dates/times with site-ui's `FormattedDateTime`; never translate user-entered content. Do not plan raw HTML/CSS where a site-ui primitive exists.
5. **Decisions & boundaries:** restate the confirmed choices and what is deferred. If planning uncovers a new product, UX, or API-contract decision, resolve it with the user before treating it as locked or creating tasks. Do not silently change the spec.

## 3. Split the plan into numbered tasks with `adding-feature-tasks`

- Load `adding-feature-tasks` and follow its numbering and file-format rules for this feature. Never calculate or hard-code the next number yourself: let `adding-feature-tasks` derive it from the largest existing `features/backlog/#<F> <feature-name>/tasks/#<N> ...md` and check for collisions. Numbers are per feature and start again at 1 in a new feature's `tasks/` folder. Use one task per coherent, independently verifiable increment, not one file per task.
- Use the approved `feature.md` and plan as the task description. Do not add requirements the user did not approve. Put tasks in dependency order, adapting the order when the feature is not a CRUD form:
  1. only the still-missing foundation (types, routes/i18n/layout), then
  2. domain models, API client, storage, parsing/validation/serialization/fixtures as relevant, then
  3. read/list views and empty/error states, then
  4. create/write flows and shared forms, then
  5. edit/delete and remaining cross-cutting flows, then
  6. final acceptance verification.
- Every task file must link to both `../feature.md` and `../plan.md` (relative to the feature's `tasks/` folder); state its scope and acceptance criteria, relevant files, dependencies, and what later tasks own so a worker does not over-build. Link other feature-folder docs by their relative path too. Include expected verification: `npm run lint` and `npm run build` for implementation tasks, and `testing-feature-tasks` in real Chrome via Playwright for every task that changes UI behavior. There is no permanent test runner; do not plan adding one unless the approved work requires it.
- Each implementation task must leave the app buildable and lint-clean. End every feature plan with an acceptance task that checks all FRs and relevant NFRs. For a UI feature it covers both languages, happy paths, validation, error/empty states, persistence or mocked API behavior, and reload. It should fix in-scope defects found while verifying; a clean verification-only task may have no commit under the task workflow.
- After creating the tasks, record their assigned numbers, titles, and dependency order in the plan. Finish with the Gate 2 handoff: interactive mode presents the plan and task list and waits; auto mode self-reviews them and continues. Then let `orchestrating-feature-tasks` handle execution and review gates; do not implement here.
