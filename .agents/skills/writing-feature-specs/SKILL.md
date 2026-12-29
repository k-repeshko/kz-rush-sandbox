---
name: writing-feature-specs
description: "Turns a numbered feature's request.md into a plan-ready feature.md with testable functional requirements, non-functional requirements, edge cases, and resolved decisions. Use after a feature request is captured and before implementation planning or task breakdown."
---

# Feature Specification

Create an implementation-neutral, testable specification in `features/backlog/#<F> <feature-name>/feature.md`. Leave architecture, component choices, and task breakdown to `planning-feature-implementation`.

## 1. Gather context

- Read `AGENTS.md` for project policy. Also inspect the actual app (routing, layout, i18n, API/storage, and related feature files) and recent commits: the summary of current app state in `AGENTS.md` can lag behind the code. Extend the foundations already present rather than duplicating them.
- Read `features/backlog/#<F> <feature-name>/request.md` first: it is the source feature request. If it is missing, tell the user to run `creating-feature-requests` (or ask which existing feature folder to use); do not create a new feature folder here — `creating-feature-requests` owns the name.
- Read the other notes in that feature folder, especially API contracts, entity definitions, an existing `feature.md` or `plan.md`, and any existing tasks. Keep the request intact; if a specification exists, reconcile the new request with its confirmed decisions instead of silently rewriting them.
- Check `features/backlog/#<F> <feature-name>/tasks/` and recent task commits for relevant work already implemented or planned. A missing `tasks/` folder is normal.
- The numbered feature folder and its name were already chosen by `creating-feature-requests`. Work in that folder; do not rename it or change its number. If the user names no feature and several active features exist, ask which one to use. A feature under `features/archive/` is finished; only reopen or edit it if the user explicitly asks.

## 2. Apply the project constraints

- This is a front-end-only React + TypeScript + Vite app using React Router and `@kz-rush/site-ui`; it has no backend, database, API routes, or proxy. KZ-Rush site endpoints and their contract are agreed outside this repository. Do not invent an endpoint, response shape, or server behavior.
- Local persistence is not the default. Data may be persisted in the browser only through an approved module under `src/storage/`; the existing surveys storage is approved for that feature, not a precedent for every new feature. If the data source or persistence approach is not confirmed, record it as a spec decision or blocker.
- Capture relevant project requirements as NFRs: site-ui-first UI, complete English and Russian interface copy, untranslated user content, accessible controls, resilient loading/empty/error/validation states, and no unnecessary dependencies or unapproved data stores.
- Consider every user role and surface named in the request (for example admin/creator, public participant, or compact widget), and state what is explicitly out of scope.

## 3. Write `features/backlog/#<F> <feature-name>/feature.md`

Keep it concise and free of implementation code. Use sections that fit the feature, covering:

1. **Goal & scope:** the user problem, intended outcome, and explicit non-goals.
2. **Functional requirements (`FR-1`, ...):** testable user-visible behavior: actors, routes if applicable, inputs, validation, state transitions, and observable outcomes.
3. **Data & integration contract:** known data sources, links to agreed API/entity contracts, ownership, and missing contract details. State the persistence need; do not prescribe storage keys or module internals.
4. **Non-functional requirements (`NFR-1`, ...):** the relevant project constraints above and any feature-specific quality requirements.
5. **Edge cases & failure modes:** loading/empty/not-found states, invalid input, API failures/retries, missing records, cancellation/navigation, language switching, and malformed/quota persistence only where the feature uses persistence.
6. **Decisions & contradictions:** each conflict or underspecified behavior with a proposed default or the user's resolution. Keep unresolved, plan-blocking questions visibly separate.

## 4. Resolve blocking questions and hand off

- Ask only questions whose answers change user-visible scope, data ownership/contract, or persistence. Offer a recommended default. Do not ask the user to decide details already settled by the project rules or approved defaults.
- Before finishing, resolve critical ambiguities or leave them clearly marked as blockers. Every functional requirement should be specific enough to become acceptance checks and browser verification later.
- Finish with the Gate 1 handoff for `feature.md` before `planning-feature-implementation` creates a plan or tasks. When loaded by `developing-features`, follow that run's mode: interactive mode presents the spec and waits for human approval; auto mode self-reviews it and continues. Do not write `plan.md`, implementation code, component/file plans, or task numbers here.
