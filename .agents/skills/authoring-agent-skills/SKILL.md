---
name: authoring-agent-skills
description: "Creates, updates, audits, or validates one or more Agent Skill packages, including SKILL.md metadata, concise instructions, progressive-disclosure references, scripts, and evaluation checks. Use when the user asks to create, write, edit, update, improve, review, audit, standardize, or validate a skill or SKILL.md."
---

# Authoring Agent Skills

Create a Skill or revise an existing one. A Skill is a directory with a required `SKILL.md` and optional `references/`, `scripts/`, and `assets/`. Apply the principles below to the Skill you are producing.

## Core principles

- **Write only missing context.** At startup only `name` and `description` are preloaded; once triggered, every line of `SKILL.md` competes with the conversation. Assume the model is capable. Omit generic explanations, definitions, and duplicated rules. Keep workflows, decisions, constraints, examples, and failure modes that the model would not know.
- **Tune freedom to fragility.** Use judgment-based guidance for open-ended work, templates or configurable scripts when a preferred pattern allows variation, and exact commands or scripts for fragile or critical steps. Give one default plus a conditional escape hatch instead of a menu of options.
- **Use progressive disclosure.** Keep `SKILL.md` as the working guide and navigation under 500 lines. Move detailed or conditional material into files linked directly from `SKILL.md` (one level deep), with content-named files and forward-slash relative links. Give each reference Markdown file over 100 lines a contents section. Say when to read each file; executable scripts should be run rather than read when their source is not needed.
- **Make guidance executable and durable.** Use ordered steps, concrete examples, one term per concept, and a validation loop when quality matters. Put time-sensitive or legacy facts in a clearly marked old-patterns section instead of the main path. State whether to run or read a script, document dependencies, handle predictable errors, and justify constants. For complex or high-stakes changes, write and validate an intermediate plan before executing it.
- **Test observed behavior.** Base content on real gaps, not speculation. Create at least three representative evaluation scenarios before writing extensive documentation, compare behavior with and without the Skill, and refine from observed misses. Test with the models and real tasks the Skill is meant for. Report only tests actually run.

## Workflow

### 1. Locate the target

- **Update:** Find the existing Skill by name or path. Read its complete `SKILL.md`, relevant linked files, scripts, and tests before editing. Preserve content outside the requested change. If several existing Skills could match, ask which one to update.
- **Update several:** Inventory every target package and its resources. Audit and edit each package separately, preserving its domain content; validate every target directory rather than only the first or last one.
- **Create:** Use the Skill root specified by the user or repository guidance. In this repository, local Skills live at `.agents/skills/<name>/`. Choose a short, specific, lowercase kebab-case name, usually a gerund (for example, `reviewing-pull-requests`). Do not reuse or rename an existing Skill unless asked.
- Read repository guidance and inspect a nearby Skill when available so structure and conventions match. Do not copy its domain content.

### 2. Define the Skill narrowly

Decide:

1. the outcome it enables;
2. concrete requests that should trigger it, and nearby requests that should not;
3. the reusable knowledge, rules, or failure modes it must add;
4. data, scripts, or templates needed only in specific branches.

Ask only if ambiguity would change the Skill's purpose or location; otherwise state the assumption briefly and proceed. Do not turn a one-off explanation into a broad reference work.

### 3. Build or revise the package

- Write frontmatter that supports discovery:
  - `name`: at most 64 characters; lowercase letters, numbers, and hyphens only; no XML tags; must not contain "anthropic" or "claude".
  - `description`: non-empty, at most 1,024 characters, no XML tags. Write in third person and include both what the Skill does and when to use it, with specific trigger terms.
  - Do not use angle-bracket placeholders such as `<feature>` in frontmatter. Validators may treat them as XML tags; name the input in prose instead.
- Put the core workflow and guardrails in the body. Use steps or checklists for multi-stage work. Link directly to deeper material only for branches that need it. Prefer conditional details to an all-purpose manual.
- Add a script when deterministic validation or transformation will be more reliable than generating steps each time. Give it a clear invocation and success/failure signal, handle predictable errors, document dependencies, and verify it works. Do not add scripts just to add weight.
- When updating, keep useful existing structure and content. Align the description with changed triggers, repair affected links, and remove instructions made obsolete by the change.

### 4. Validate and test

1. Run the bundled structural validator on every **target Skill directory**, not on this authoring Skill:
   `python3 <this-skill-dir>/scripts/validate_skill.py <target-skill-dir>`
   Fix every error; judge warnings against the checklist.
2. Read [the authoring checklist](references/authoring-checklist.md) and assess what a script cannot: trigger fit, concision, appropriate freedom, correctness, and test quality.
3. Test at least three representative prompts with a fresh agent that did not help write the Skill: a common case, a likely miss or variation, and a nearby request that should not trigger it. If the Skill itself updates existing artifacts or skills, include an update scenario. Compare with a no-Skill baseline when practical, fix observed failures, and retest. The [example evaluation cases](evals/evals.json) show one format; do not treat them as executed results.
4. If a technical fact truly needs an external source, check it while authoring and capture the stable rule in the Skill. Do not make the Skill fetch an authoring guide at runtime: the useful principles are embedded above.

## Finish

Report the Skill path, whether it was created or updated, the important changes, validation results, and tests actually run. Mention anything unverified. Do not paste the whole Skill into the response.
