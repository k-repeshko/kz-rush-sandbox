---
name: creating-feature-requests
description: "Creates a new globally numbered feature folder and its request.md from a raw feature idea, allocating the next number and deriving a short kebab-case name. Use when the user describes a new feature idea or asks to record or start a feature request, before specification or implementation."
---

# Create a Feature Request

Capture the user's raw feature request in the feature workflow. This skill only creates the feature folder and `request.md`; it does not write `feature.md`, `plan.md`, or tasks, and it does not implement anything.

Feature folders are numbered like task files: `features/backlog/#<F> <feature-name>/` (for example `features/backlog/#1 surveys/`), where `<F>` is the feature number. Feature numbers are global across features and are never reused, including numbers in `features/archive/`.

## 1. Get the request

- If the user did not provide a feature request description, ask for one.
- Preserve their wording and requirements. Do not add requirements, change their meaning, or turn it into a specification.

## 2. Choose the feature folder name

- Look at matching numbered folders under `features/backlog/` and `features/archive/`; ignore `features/factory/` and other entries.
- **Allocate the next feature number.** Find the largest `F` among folders named `#<F> <feature-name>` in both places and add 1. If there are no numbered feature folders yet, start at `1`. Do not use the number of folders or alphabetical sorting; numbers can have multiple digits and can have gaps. Never reuse a number, including one that now lives in `features/archive/`. Before creating the folder, re-check that the number is still free.
- Derive a short, descriptive kebab-case feature name from the request: lowercase letters, digits, and hyphens, usually 1–4 words (for example `surveys` or `user-profiles`).
- The feature folder name is `#<F> <feature-name>`, for example `#1 surveys`.
- Use a name that is not already owned by another feature. If the request clearly belongs to an existing feature, do not create a duplicate: tell the user which feature you found and ask whether to add to its `request.md` instead.
- Ask the user only when the feature's intent is too unclear to name. Otherwise pick the name yourself.

## 3. Create the folder and `request.md`

- Create `features/backlog/#<F> <feature-name>/` (and `features/backlog/` if needed). Do not create anything under `features/archive/` or `features/factory/` here.
- Write `features/backlog/#<F> <feature-name>/request.md` with the user's request. You may add a short `# <Feature title>` heading and convenient Markdown, but preserve all their requirements and constraints and do not add new ones.
- Never overwrite an existing `request.md`. If the user confirmed an existing feature, read its `request.md` first and reconcile the new request with it instead of replacing confirmed content.
- Do not create `feature.md`, `plan.md`, or `tasks/`. Do not implement the feature.

## 4. Report

Report the chosen feature number, name, and the path to the created `features/backlog/#<F> <feature-name>/request.md`. Tell the user the next step is the `writing-feature-specs` skill.
