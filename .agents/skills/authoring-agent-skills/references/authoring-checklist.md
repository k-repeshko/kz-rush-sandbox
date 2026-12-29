# Authoring checklist

Use this after drafting or editing. The structural validator covers metadata limits, line budgets, and local links; judge the rest from the target Skill's real purpose.

## Discovery

- [ ] The `description` states what the Skill does and when to use it, uses third person, and includes specific trigger terms.
- [ ] The name and directory are specific and consistent, not generic like `helper`, `utils`, or `tools`.
- [ ] The trigger is broad enough for natural phrasing but not so broad that nearby tasks load it.
- [ ] At least one nearby non-matching request is known; discovery-sensitive Skills have positive and negative test prompts.

## Context and structure

- [ ] Every paragraph adds non-obvious context, a decision rule, a concrete recipe, or a check.
- [ ] No generic explanation, duplicated rule, or unexplained list of alternatives. A default and conditional escape hatch are clear.
- [ ] `SKILL.md` remains the working guide and stays under 500 lines.
- [ ] Detailed or conditional material lives in separate content-named files linked directly from `SKILL.md`.
- [ ] Reference files over 100 lines have a contents section. Local links are relative, use forward slashes, and resolve.
- [ ] Terms are consistent, examples are concrete, and no time-sensitive fact sits on the main path.

## Instructions and code

- [ ] The level of freedom matches the task: judgment for open-ended work, templates for flexible patterns, exact commands or scripts for fragile or critical steps.
- [ ] Multi-stage work has ordered steps; quality-critical work has a validation loop. Complex or high-stakes changes use plan, validate, then execute.
- [ ] Scripts state whether to run or read them, handle predictable errors, justify constants, document dependencies, and were actually executed.
- [ ] Do not assume packages or tools are installed. MCP tools use their fully qualified `ServerName:tool_name` form.
- [ ] The Skill does not require a network fetch of its own authoring guidance; essential rules are captured in the package.

## Updates and tests

- [ ] An updated Skill was read before editing; unrelated content was preserved and stale instructions or links were removed.
- [ ] At least three representative evaluations exist: a common case, a likely miss or variation, and a nearby non-triggering request. Include an update case when the Skill supports updating existing artifacts or Skills.
- [ ] Behavior was compared with a no-Skill baseline where practical, observed misses drove revisions, and the tests were rerun after changes.
- [ ] The report gives only tests actually run and states what remains unverified. Structural validation is not behavioral proof.

These checks distill the Claude Platform Agent Skills authoring best-practices guide reviewed on 2026-12-27. They are embedded so authoring does not require fetching that page again.
