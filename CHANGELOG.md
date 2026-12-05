# Changelog

## Unreleased

- Add a script-free report section index, keyboard skip link, mobile navigation, print styles, and explicit table header scope.

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Redesigned report surfaces as an engineering drawing: the HTML gap report and the 1200x630 share card draw
  PRD sections, requirements and agent-ready / blocked as straight ribbons at true scale, with a title block.
- HTML report: finding as the title, key figures inline, blockers grouped by type, requirements grouped by PRD
  section, light and dark themes, works down to 400px. Embeds Schibsted Grotesk and JetBrains Mono (OFL).
- Terminal output for `gaps`, `convert`, `demo` and `sync` fits 80 columns: readiness by section, blockers
  grouped by type with wrapped fixes, drift grouped by file.
- Markdown gap report adds a readiness-by-section table.

## [0.1.0] - 2026-12-05

### Added

- `spec-bridge convert`: PRD (Markdown, HTML, Google Docs HTML/Markdown export, Notion Markdown export) to
  GitHub Spec Kit `specs/NNN-slug/spec.md` and OpenSpec `openspec/changes/<id>/` (proposal, tasks, capability delta specs).
- Deterministic EARS rewriting (ubiquitous, event-driven, state-driven, unwanted behaviour, optional feature, complex),
  with the original PRD sentence kept as a trace.
- Stable IDs (FR-001, US1, SC-001) that survive inserts and edits, via `.spec-bridge/lock.json`.
- Gap report with 9 pluggable rules: vague term, TBD, missing actor, missing trigger, conflicting statements,
  undefined entity, open question, unmeasurable success criterion, no acceptance criteria.
- Output formats: terminal, Markdown, JSON, self-contained HTML (strict CSP), SARIF 2.1.0, SVG share card, shields.io badge.
- `spec-bridge sync`: two-sided drift detection with managed blocks; `--write` applies PRD changes and keeps
  developer edits; conflicts with `--prefer prd|spec`; `--check` for CI.
- `spec-bridge mcp`: zero-dependency MCP server (stdio) with `convert_prd`, `gap_report`, `ears_rewrite`, `check_drift`.
- Agent Skill (`skill/spec-bridge/SKILL.md`), composite GitHub Action, keyless `demo` command.
- Optional BYOK `--llm` suggestions for blocked requirements (Anthropic, OpenAI-compatible, Ollama), clearly labelled.

[Unreleased]: https://github.com/yashkkapilesh/spec-bridge/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/yashkkapilesh/spec-bridge/releases/tag/v0.1.0
