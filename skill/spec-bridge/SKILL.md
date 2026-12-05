---
name: spec-bridge
description: Compile a PM's PRD into agent-ready specs (GitHub Spec Kit spec.md and/or OpenSpec change files) with EARS requirements, plus a gap report of what a coding agent would trip on, and detect drift between the PRD and generated specs. Use when someone says "turn this PRD into a spec", "convert PRD to Spec Kit / OpenSpec", "make this PRD agent-ready", "what would an agent trip on in this PRD", "EARS requirements", "check spec drift", or wants to hand a PRD to Claude Code, Codex, Cursor or another coding agent.
---

# spec-bridge: PRD → Spec Kit / OpenSpec

spec-bridge is a deterministic CLI. Run it first, then add your judgement on top. Never invent the
numbers it reports.

## 1. Run the CLI (deterministic)

Prefer the installed CLI. Otherwise use npx (zero dependencies, no API key):

```bash
npx -y spec-bridge gaps <prd-file> --format md          # gap report (blockers first)
npx -y spec-bridge convert <prd-file> --target both      # writes specs/NNN-slug/spec.md + openspec/changes/<id>/
npx -y spec-bridge sync                                   # drift between PRD and generated specs (dry run)
npx -y spec-bridge ears "Invites can be revoked"          # rewrite a single sentence
```

- Ask which target the team uses (`speckit`, `openspec` or `both`) if it isn't clear from the repo
  (`.specify/` or `specs/` suggests Spec Kit, `openspec/` suggests OpenSpec).
- Inputs: `.md`, `.html` (Google Docs "Download → Web page"), Notion Markdown exports.
- If generated files already exist, do **not** use `--force`. Run `spec-bridge sync` and then
  `spec-bridge sync --write`. It applies PRD changes and keeps developers' manual edits.
- For CI gating, use `gaps --max-blockers N` or `sync --check` (exit code 1 = gate failed).
- Only use `--llm` if the user asks for it. It sends blocked requirement sentences to their configured LLM provider.

## 2. Write commentary (your judgement)

After the CLI output:

1. Lead with the headline exactly as printed, e.g. "PRD → 18 agent-ready requirements, 12 blockers".
2. List the blockers by impact. For each one, propose the concrete PRD wording that would unblock it
   (a number, a role, a trigger, a definition). Phrase it as a question for the PM where a decision is needed.
3. Point out blockers that cluster (e.g. several around permissions → the PRD needs a roles table).
4. Never remove `[NEEDS CLARIFICATION: …]` markers yourself. They are resolved by changing the PRD and
   re-running `sync --write`.
5. Do not invent technical design. The spec is the *what*, not the *how*.

## Fallback (CLI unavailable)

If neither `spec-bridge` nor `npx` can run, do the work by hand in the same shape:

- Extract requirements and rewrite each one in EARS: `THE SYSTEM SHALL …`, `WHEN <trigger>, THE SYSTEM SHALL …`,
  `WHILE <state>, …`, `IF <unwanted condition>, THEN THE SYSTEM SHALL …`, `WHERE <feature>, …`.
  Number them FR-001…, keep the original sentence as a trace, and give each one a WHEN/THEN scenario.
- Flag blockers: vague terms (fast, intuitive, seamless), TBD/TODO, missing actor ("can be revoked" by whom?),
  missing trigger (reminders/notifications with no timing), conflicting numbers or non-goals, undefined
  Title Case terms, unmeasurable success metrics, open questions. Put each one inline as
  `[NEEDS CLARIFICATION: …]`.
- Spec Kit layout: `specs/NNN-slug/spec.md` with User Scenarios & Testing (P1/P2 stories, Given/When/Then),
  Edge Cases, Functional Requirements, Key Entities, Success Criteria (SC-001…), Assumptions.
- OpenSpec layout: `openspec/changes/<change-id>/proposal.md` (Why / What Changes / Impact), `tasks.md`,
  `specs/<capability>/spec.md` with `## ADDED Requirements`, `### Requirement: <name>` (a SHALL statement) and
  `#### Scenario: <name>` with `- **WHEN** … - **THEN** …`.
- Say clearly that the result was produced without the deterministic tool.
