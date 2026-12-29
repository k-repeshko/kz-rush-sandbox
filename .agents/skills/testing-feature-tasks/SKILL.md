---
name: testing-feature-tasks
description: "Verifies an implemented numbered feature task in real Chrome through Playwright, checking its acceptance criteria, UI behavior, and regressions. Use when asked to test or validate a feature task, its UI, or its acceptance criteria; complements lint, build, and implementation work."
---

# Test a task with Playwright

Use this after a task has been implemented, or when the user asks what still fails. It verifies the task in a browser; it does not replace the lint, build, and commit steps in `implementing-feature-tasks`.

## 1. Turn the task into checks

- Read `features/backlog/#<F> <feature-name>/tasks/#N <title>.md` (or the same path under `features/archive/` for an archived feature), the `feature.md` and `plan.md` it links to, and the relevant sections of `AGENTS.md`. Task numbers are per feature: if the feature or task number is unclear (for example #N exists in more than one feature), ask rather than guessing.
- Check `git status` first and preserve unrelated local changes.
- Write a short checklist that maps each requirement to a user-visible scenario and its expected outcome. Cover the relevant happy path, validation, empty/error state, language switch, and persistence. Derive expectations from the task, not from what the current UI happens to do.
- Treat behavior outside the task or its plan as a note, not a failure.

## 2. Start a clean copy of the app

- Run the app from the repository root in the background on a dedicated port so an existing dev server is not reused or disturbed:

  ```sh
  npm run dev -- --host 127.0.0.1 --port 4173 --strictPort
  ```

- Wait for `http://127.0.0.1:4173` to respond, and stop the server when the test is finished.
- Use a fresh browser context with no reused cookies or storage. Create persisted data through the UI, reload, and verify it. Only for required malformed-storage or setup cases, use the real key and shape from the approved module in `src/storage/` to arrange browser storage; do not bypass the action being tested.
- This repository has no backend. If the task calls an external API, intercept it with Playwright's `page.route` only as needed and keep the agreed response shape. Never add a backend, proxy, or test-only application path to make a test pass.

## 3. Run Playwright without adding it to the repository

- Check whether the project already resolves `@playwright/test`. If it does not, follow [temporary Playwright setup](references/playwright-setup.md) to install the package and write a throwaway config and spec outside the repository. Do not change `package.json`, the lockfile, or add test files to the repository unless the user asked for that.
- Use the installed Google Chrome (`channel: 'chrome'`, `headless: true`) so no browser download is needed. If Chrome is unavailable, install Playwright's Chromium and drop `channel`.

- Prefer accessible, user-facing locators: `getByRole`, `getByLabel`, and visible text from the active EN/RU dictionary. Do not use brittle CSS/XPath selectors or screenshot coordinates. Use unique test data, explicit viewports, and web-first assertions instead of fixed sleeps. A screenshot is evidence, not an assertion.
- Listen for `pageerror`, console errors, and failed requests before navigating. Investigate every one; report a failure rather than hiding it.
- When a check fails, capture a full-page screenshot and include the exact action sequence, expected versus actual result, and the failing assertion or log.

## 4. Check the task thoroughly

- Exercise each checklist item through the UI and assert its result. For example, an implemented survey flow should cover create → list → edit → reload, invalid submissions, a missing survey, malformed storage, and any unsaved-changes guard that is in scope.
- Test both EN and RU when copy is involved, including that changing the language updates the UI and does not translate user-entered content.
- Check keyboard focus and accessible names for new controls. Check that an invalid submit writes nothing and that Cancel or navigating away does not persist partial data.
- Reload after saving and verify persistence. Also check the console, page errors, and failed requests after the complete flow.

## 5. Report and handle defects

- Report the checklist results as passed or failed, state what was actually exercised, and list anything that could not be verified. Do not call a task verified based only on lint or a build.
- If a requirement fails, report the failing requirement, repro steps, expected versus actual behavior, logs, and the screenshot or trace path. Do not weaken an assertion or change the expected result merely to get a pass.
- If the user only asked you to test, do not silently fix or commit. If they also asked for fixes, or you are closing a task, keep fixes scoped to the task, follow `AGENTS.md` and `implementing-feature-tasks`, rerun the failing browser scenario, and run `npm run lint` and `npm run build` before committing. Use the implementing skill's commit format: feature short name as the Conventional Commit scope, with no task number.
- Clean up the dev server and temporary files when finished, but keep failure evidence long enough to give the user its path.
