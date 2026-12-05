# spec-bridge

Compile a PRD into GitHub Spec Kit and OpenSpec specs with EARS acceptance criteria, and see exactly what a coding agent would trip on. For product managers whose teams build with Claude Code, Codex, Cursor or Copilot.

![spec-bridge share card: 18 of 28 requirements are agent-ready, 12 blockers](examples/output/card.svg)

[![CI](https://github.com/yashkkapilesh/spec-bridge/actions/workflows/ci.yml/badge.svg)](https://github.com/yashkkapilesh/spec-bridge/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-339933)
![zero dependencies](https://img.shields.io/badge/dependencies-0-success)

The HTML gap report draws the PRD as an engineering sheet: sections flow into requirements, and requirements into agent-ready or blocked, each band one requirement wide ([open the example](examples/output/gap-report.html)).

![spec-bridge HTML gap report for the example PRD](docs/gap-report.png)

## What's New

- **v0.1.0** (2026-12-05): first release. PRD → Spec Kit `spec.md` + OpenSpec change folder, deterministic EARS rewriting, a gap report with 9 blocker rules (terminal, Markdown, JSON, HTML, SARIF), an SVG share card, two-way drift detection with `sync`, an MCP server, an Agent Skill and a GitHub Action.

## Why

PM documents and agent specs live in separate worlds. [GitHub Spec Kit](https://github.com/github/spec-kit) and [OpenSpec](https://github.com/Fission-AI/OpenSpec) give coding agents precise, checkable specs, but they are built for developers. The PRD your team signed off stays in Google Docs or Notion, and an agent gets a paraphrase.

spec-bridge closes that gap:

1. **Convert**: a Markdown PRD (or an HTML / Google Doc / Notion export) becomes `specs/NNN-feature/spec.md` (Spec Kit) and `openspec/changes/<id>/` (OpenSpec). Each requirement is rewritten in [EARS](https://alistairmavin.com/ears/) (`WHEN …, THE SYSTEM SHALL …`), gets an ID and a scenario, and keeps a trace back to its PRD line.
2. **Gaps**: spec-bridge flags what an agent would have to guess: vague terms, TBDs, missing actors and triggers, conflicting statements, undefined entities, unmeasurable success criteria and open questions. Each one becomes a `[NEEDS CLARIFICATION: …]` marker in the spec, with its PRD line number.
3. **Sync**: a lock file records content hashes. When the PRD changes, or a developer hand-edits the generated spec, `spec-bridge sync` shows a drift table. `--write` applies PRD changes and never silently overwrites a developer's edit.

## Quickstart

```bash
# no install, no API key: run on the bundled example PRD
npx spec-bridge demo

# your own PRD
npx spec-bridge gaps prd.md                         # gap report in the terminal
npx spec-bridge convert prd.md --target both        # write Spec Kit + OpenSpec files
npx spec-bridge sync                                # later: what drifted on either side?
```

From source:

```bash
git clone https://github.com/yashkkapilesh/spec-bridge && cd spec-bridge
node bin/spec-bridge.js demo          # zero dependencies, so no npm install needed
npm test                              # 78 tests, node --test
```

Keyless demo that also writes every artifact (specs, gap report HTML/MD/JSON, share card):

```bash
npx spec-bridge demo --out ./demo-out
```

## Sample output

Real output of `npx spec-bridge demo` on [`examples/prd-team-invites.md`](examples/prd-team-invites.md) (a fictional "Team Invites & Roles" PRD):

```text
spec-bridge  Team Invites & Roles
examples/prd-team-invites.md, markdown

PRD → 18 agent-ready requirements, 12 blockers
18 of 28 requirements are agent-ready (64%). 25 warnings, 28 scenarios, 4 user
stories, 4 success criteria.

  Section              Ready  Blocked
  Invite flow              7        3   ███████░░░
  Pending invites          1        4   █░░░░
  Roles & permissions      5        2   █████░░
  Notifications            1        1   █░
  Non-functional           4        0   ████
  ───────────────────────────────────
  Total                   18       10   1 block = 1 requirement

Blockers  12

  Open question  3
    FR-010  L119   Open question: "Should reminder emails be sent once or twice,
                   and on which days?"
                   Fix: Answer it in the PRD (and delete it from Open Questions)
                   before handing off to an agent.
    FR-015  L120   Open question: "Do invited Viewers count toward billed
                   seats?"
                   Fix: Answer it in the PRD (and delete it from Open Questions)
                   before handing off to an agent.
    FR-019  L121   Open question: "What happens to an invite if the inviting
                   admin is removed from the workspace?"
                   Fix: Answer it in the PRD (and delete it from Open Questions)
                   before handing off to an agent.

  ...

Warnings  25  No acceptance criteria 25. Add --verbose to list them.
EARS          21 ubiquitous, 4 event-driven, 1 optional feature, 1 state-driven
              and 1 unwanted behaviour.
```

The generated Spec Kit requirement (from [`examples/output/specs/…/spec.md`](examples/output/specs/001-team-invites-and-roles/spec.md)):

```markdown
<!-- spec-bridge:begin id=FR-012 -->
- **FR-012**: THE SYSTEM SHALL allow admins to resend a pending invite and ensure that resending resets the 14 days expiry window. [NEEDS CLARIFICATION: conflicts with FR-005 (7 days vs 14 days) - which is correct?]
  - *Source*: PRD line 75 - "Admins can resend a pending invite; resending resets the 14 days expiry window."
  - *EARS*: ubiquitous · *Story*: US3 · *Status*: blocked
<!-- spec-bridge:end id=FR-012 -->
```

The same requirement family in OpenSpec (from [`examples/output/openspec/…/pending-invites/spec.md`](examples/output/openspec/changes/add-team-invites-and-roles/specs/pending-invites/spec.md)):

```markdown
### Requirement: Invites Can Be Revoked
THE SYSTEM SHALL ensure that invites can be revoked.

> **Blocked**: [NEEDS CLARIFICATION: who can revoke? - permission not specified]

*Trace*: FR-013 · PRD line 76 · "Invites can be revoked."

#### Scenario: Invites Can Be Revoked
- **WHEN** the behaviour is exercised
- **THEN** invites can be revoked
```

Drift after the PM changes two lines and a developer edits FR-003 in the spec (`spec-bridge sync`):

```text
6 drifted blocks, 36 in sync, 0 conflicts

PRD changes since last generation
  FR-005  modified  L65   Invite links must expire after 14 days.
  FR-013  modified  L76   Admins can revoke a pending invite.

specs/001-team-invites-and-roles/spec.md
  gap-summary  PRD changed    update (dry run)
  FR-003       spec edited    keep spec           PRD line 63
  FR-005       PRD changed    update (dry run)    PRD line 65
  FR-012       PRD changed    update (dry run)    PRD line 75
  FR-013       PRD changed    update (dry run)    PRD line 76
  checklist    PRD changed    update (dry run)

Run spec-bridge sync --write to apply the PRD-side changes. Spec-side edits are
kept.
keep spec: a developer edited the generated spec. Consider back-porting the
change to the PRD.
```

The conflict on FR-012 disappears once FR-005 says 14 days, so FR-012 is regenerated as well.

Every committed artifact is in [`examples/output/`](examples/output): [Spec Kit spec](examples/output/specs/001-team-invites-and-roles/spec.md), [OpenSpec proposal](examples/output/openspec/changes/add-team-invites-and-roles/proposal.md), [tasks](examples/output/openspec/changes/add-team-invites-and-roles/tasks.md), [gap report (MD)](examples/output/gap-report.md), [HTML](examples/output/gap-report.html), [JSON](examples/output/gap-report.json), [SARIF](examples/output/gap-report.sarif), [share card](examples/output/card.svg) and the [lock file](examples/output/.spec-bridge/lock.json). [`examples/output-html/`](examples/output-html) shows the same pipeline on a Google Docs HTML export.

## Why not ChatPRD / Copilot / "just ask the agent"?

ChatPRD and similar tools help you *write* a PRD. Spec Kit's `/specify` and OpenSpec's `/openspec-propose` help a *developer* write a spec from a prompt. Nothing compiles the PRD your stakeholders approved into those formats, keeps a line-level trace back to it, and tells you, before the agent starts, which sentences it will have to guess at. If you ask an LLM, you get a different answer each time and no audit trail. spec-bridge is deterministic: the same PRD always gives the same IDs, EARS text, blockers and score. It runs locally, has zero dependencies and needs no API key. An LLM is optional, and its output is always labelled.

## How it works

1. **Ingest**: Markdown as-is. HTML and Google Docs HTML exports (flat `lst-kix` lists, tables, entities) are converted with a small safe converter that keeps a map to the original line numbers. Notion exports (`<aside>` callouts, ID-suffixed filenames, property lines) and Google Docs Markdown escapes (`\-`, `\.`) are normalised.
2. **Parse**: headings are classified heuristically into problem, goals, non-goals, personas, user stories, requirements, non-functional requirements, acceptance criteria, metrics, glossary, edge cases and open questions. Sub-headings and bold labels become groups, and groups become OpenSpec capabilities. List items, tables (`ID | Requirement | Priority`), sentences with "must/should/can" and nested criteria are all supported.
3. **Normalise and rewrite to EARS**: priority tags (`P0`, `[Must]`) and explicit IDs (`FR-12:`) are extracted. Each requirement is rewritten deterministically:

| EARS pattern | Triggered by | Example output |
| --- | --- | --- |
| Ubiquitous | plain statement | `THE SYSTEM SHALL allow admins to invite teammates by email.` |
| Event-driven | when / whenever / once / upon / after, leading or trailing | `WHEN an invite is accepted, THE SYSTEM SHALL notify the admin.` |
| State-driven | while / during / as long as | `WHILE the device is offline, THE SYSTEM SHALL queue edits locally.` |
| Unwanted behaviour | if / in case of + failure words (fails, invalid, expired …) | `IF sync fails 3 times, THEN THE SYSTEM SHALL show a "Sync failed" banner.` |
| Optional feature | where / if + plan, tier, enabled, flag … | `WHERE the workspace is on the Enterprise plan, THE SYSTEM SHALL …` |
| Complex | while + when | `WHILE offline, WHEN the user edits a card, THE SYSTEM SHALL save the edit locally.` |

   Actor phrasing is normalised ("Admins can X" → "allow admins to X", "Guests cannot X" → "not allow guests to X", "The invite must expire" → "ensure that the invite expires"). The original sentence is always kept as the trace.

4. **IDs and mapping**: `FR-001…`, `US1…`, `SC-001…`. IDs stay stable across edits: the lock file matches by hash, then by similarity, so inserting a requirement does not renumber the rest. Requirements are linked to user stories, and stand-alone acceptance criteria are attached to the best-matching requirement.
5. **Gap rules** (each in its own file in [`src/rules/`](src/rules)):

| Rule | Default | Flags | Example |
| --- | --- | --- | --- |
| `vague-term` | blocker | unmeasurable words (always: intuitive, seamless, user-friendly, etc; unless quantified: fast, quickly, immediately, scalable …) | "The invite flow should be intuitive and fast." |
| `tbd` | blocker | TBD/TBC/TODO, `???`, "to be decided", a requirement that is a question | "Notification preferences: TBD." |
| `missing-actor` | blocker | passive permissions with no actor, "it should be possible to …" | "Invites can be revoked." |
| `missing-trigger` | blocker | reminders, notifications, expiry, automation with no event or schedule | "Send reminder emails to pending invitees." |
| `conflicting-statements` | blocker | same subject with different numbers or opposite polarity; a requirement that contradicts a non-goal | 7 days vs 14 days; SSO is a non-goal but required |
| `undefined-entity` | blocker | Title Case domain terms not in the Glossary/Entities/Personas | "count toward the Seat Limit" |
| `open-question` | blocker if linked to a requirement, else warning | items under "Open questions" | "Do invited Viewers count toward billed seats?" |
| `unmeasurable-success-criterion` | blocker | metrics with no target number | "Improve team satisfaction." |
| `no-acceptance-criteria` | warning (blocker with `--strict`) | requirement has no PRD criteria, so a scenario was derived | |

   A requirement is **agent-ready** when it has no blocker. Readiness = agent-ready / total. The headline is `PRD → <agent-ready> agent-ready requirements, <blockers> blockers`.

6. **Emit**: Spec Kit `spec.md` follows `templates/spec-template.md` (User Scenarios & Testing with P1/P2/P3 stories, independent tests, Given/When/Then scenarios, Edge Cases, Functional Requirements, Key Entities, Success Criteria, Assumptions). OpenSpec gets `proposal.md` (Why / What Changes / Impact), `tasks.md` (blockers first, then one numbered section per capability) and `specs/<capability>/spec.md` with `## ADDED Requirements`, `### Requirement:` (a SHALL statement) and `#### Scenario:` (`- **WHEN**` / `- **THEN**`).

### Sync and drift

`convert` writes `.spec-bridge/lock.json`. It holds a content hash and source lines for every requirement, story and success criterion, plus a hash of every managed block in every generated file. Generated content sits between markers:

```markdown
<!-- spec-bridge:begin id=FR-001 -->
...managed...
<!-- spec-bridge:end id=FR-001 -->
```

`spec-bridge sync` compares three versions of each block: the lock (base), the current file (spec side) and a fresh render of the current PRD (PRD side).

| PRD side | Spec side | `sync --write` does |
| --- | --- | --- |
| changed / added / removed | unchanged | updates / inserts (after its PRD predecessor) / deletes the block |
| unchanged | edited or deleted | keeps the developer's version and keeps reporting it (back-port it to the PRD) |
| changed | edited | **conflict**: untouched, exit 1. Use `--prefer prd` or `--prefer spec` |
| only PRD line numbers moved | unchanged | refreshes line refs silently (no false drift) |

Anything outside the markers (your notes, extra sections) is never touched. A deleted generated file is recreated. `sync --check` exits 1 on any drift, for CI.

## Usage

```text
spec-bridge convert <prd> [--target speckit|openspec|both] [--out DIR] [--number N] [--name SLUG]
                          [--report-dir DIR] [--force] [--dry-run] [--strict] [--llm]
spec-bridge gaps <prd>    [--format terminal|md|json|html|sarif] [-o FILE] [--card card.svg]
                          [--badge] [--max-blockers N] [--min-ready PCT] [--strict] [--verbose]
spec-bridge sync          [--dir DIR] [--write] [--prefer prd|spec] [--check] [--format terminal|md|json]
spec-bridge ears "<requirement>" ...      # rewrite single sentences
spec-bridge demo [--out DIR]              # keyless demo on the bundled example
spec-bridge mcp                           # MCP server on stdio
```

Exit codes: `0` ok · `1` gate failed (`--max-blockers`, `--min-ready`), drift with `--check`, or conflicts on `sync --write` · `2` usage or input error.

Share card and badge:

```bash
npx spec-bridge gaps prd.md --card card.svg --badge
# Badge: ![spec-bridge](https://img.shields.io/badge/spec--bridge-18%2F28%20agent--ready%2C%2012%20blockers-orange)
```

## Install for your agent harness

**Claude Code (Agent Skill)**: copy the skill folder:

```bash
mkdir -p ~/.claude/skills && cp -r skill/spec-bridge ~/.claude/skills/
```

Then ask: *"turn docs/prd.md into a Spec Kit spec"* or *"what would an agent trip on in this PRD?"*. The skill runs the CLI (deterministic), then writes commentary.

**Codex, Cursor, Gemini CLI**: point the tool at the same [`skill/spec-bridge/SKILL.md`](skill/spec-bridge/SKILL.md) (for example, reference it from `AGENTS.md`, `.cursor/rules`, or `GEMINI.md`).

### MCP server

`spec-bridge mcp` speaks MCP over stdio (JSON-RPC 2.0, zero dependencies) and exposes four tools:

| Tool | Does |
| --- | --- |
| `convert_prd` | PRD text or path → Spec Kit / OpenSpec file contents + summary (does not write) |
| `gap_report` | blockers and readiness as Markdown or JSON |
| `ears_rewrite` | one or more sentences → EARS + blockers |
| `check_drift` | dry-run `sync` against `.spec-bridge/lock.json` |

File paths passed to tools must be inside the server's working directory.

Claude Code:

```bash
claude mcp add spec-bridge -- npx -y spec-bridge mcp
```

Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "spec-bridge": { "command": "npx", "args": ["-y", "spec-bridge", "mcp"] }
  }
}
```

Cursor (`.cursor/mcp.json` in your repo, or `~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "spec-bridge": { "command": "npx", "args": ["-y", "spec-bridge", "mcp"] }
  }
}
```

From a clone, use `"command": "node", "args": ["/path/to/spec-bridge/bin/spec-bridge.js", "mcp"]`.

## GitHub Action

Gate PRs that touch the PRD, upload blockers to code scanning, and fail when specs drift:

```yaml
# .github/workflows/prd.yml
name: PRD readiness
on:
  pull_request:
    paths: ['docs/prd/**', 'specs/**', 'openspec/**']
permissions:
  contents: read
  security-events: write
jobs:
  spec-bridge:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
      - uses: yashkkapilesh/spec-bridge@v0.1.0
        with:
          prd: docs/prd/team-invites.md
          max-blockers: '0'
          sync-check: 'true'
          sarif: spec-bridge.sarif
      - uses: github/codeql-action/upload-sarif@ff0a06e83cb2de871e5a09832bc6a81e7276941f # v3.28.18
        if: always()
        with:
          sarif_file: spec-bridge.sarif
```

See [`action.yml`](action.yml) and [`examples/github-workflow.yml`](examples/github-workflow.yml).

## Privacy

- **Local-first**: parsing, EARS rewriting, gap rules, reports and sync all run on your machine. No telemetry, no login, and no network calls by default.
- **Optional LLM (`--llm`, BYOK)**: off unless you pass `--llm` *and* set a key. Only **blocked** requirements are sent (max 25). For each one the request contains exactly three things: the requirement's PRD sentence, spec-bridge's deterministic EARS draft, and that requirement's blocker messages. Nothing else from the PRD is sent: no title, problem statement, names or other requirements. `--llm --dry-run` prints the exact payloads instead of sending them. The reply is validated (it must be EARS with `SHALL`) and stored as a separate, labelled *LLM suggestion (unverified)*. It never replaces the deterministic text.
- API keys are read from env vars only and are never written to disk or logs. Remote endpoints must be HTTPS, requests time out after 30 seconds.

## Configuration

Optional `.spec-bridge.json` in the working directory (or `--config file`):

```json
{
  "target": "both",
  "strict": false,
  "vagueTerms": ["blazing", "snappy"],
  "ignoreTerms": ["immediately", "Seat Limit"],
  "severity": { "undefined-entity": "warning", "no-acceptance-criteria": "off" }
}
```

LLM environment variables:

| Variable | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Anthropic (default provider) |
| `OPENAI_API_KEY`, `OPENAI_BASE_URL` | OpenAI or any OpenAI-compatible endpoint |
| `OLLAMA_HOST` | local Ollama (e.g. `localhost:11434`) |
| `SPEC_BRIDGE_LLM` | force `anthropic`, `openai` or `ollama` |
| `SPEC_BRIDGE_MODEL` | override the model name |
| `NO_COLOR` | disable colours |

## Library use

```js
import { compileText, emit, toMarkdown } from 'spec-bridge';
const model = compileText(prdMarkdown, 'prd.md');
console.log(model.summary.agentReady, model.summary.blockers);
const files = emit(model, { target: 'openspec', number: 1, source: 'prd.md' });
```

## Roadmap

- `MODIFIED` / `REMOVED` OpenSpec deltas against an existing `openspec/specs/` baseline
- Back-port helper: turn `keep-spec` drift into a suggested PRD diff
- `design.md` stub for OpenSpec, and Spec Kit `plan.md` hand-off notes
- Direct Notion / Google Docs fetch (opt-in, token via env)
- More rules: missing error behaviour, unspecified data retention, i18n/a11y gaps
- PNG share card

## Contributing

Rules are pluggable: one file per rule in `src/rules/`, registered in `src/rules/index.js`. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, tests, and how to add a rule, a section classifier or an input format. To record a terminal demo, run `vhs docs/demo.tape` ([vhs](https://github.com/charmbracelet/vhs)). Please read the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).

## Part of the PM tools family

Small, local-first, deterministic tools for product managers:

- [momtest-lint](https://github.com/yashkkapilesh/momtest-lint): grades the interviewer, not the interview: a deterministic Interviewer Score for customer-interview transcripts
- [contradiction-miner](https://github.com/yashkkapilesh/contradiction-miner): research synthesis that surfaces disagreement (tensions backed by verified quotes) instead of averaging it away
- [pulse](https://github.com/yashkkapilesh/pulse): what the internet said about your product in the last 30 days, as a weekly digest
- [churn-autopsy](https://github.com/yashkkapilesh/churn-autopsy): a cause-of-death certificate and coroner's report for every customer you lost
- [interview-copilot](https://github.com/yashkkapilesh/interview-copilot): a quiet Chrome side-panel co-pilot for live interviews, with a coverage heatmap
- [prdroast](https://github.com/yashkkapilesh/prdroast): roast my PRD: a deterministic 12-dimension critic with a shareable score card
- [reqlint](https://github.com/yashkkapilesh/reqlint): ESLint for requirements: 25 EARS/INCOSE rules, SARIF, GitHub Action and VS Code extension
- [spec-bridge](https://github.com/yashkkapilesh/spec-bridge): **this repo**
- [receipts](https://github.com/yashkkapilesh/receipts): an evidence-graded PRD: every claim tagged Evidence / Assumption / Opinion and linked to its source
- [edge-oracle](https://github.com/yashkkapilesh/edge-oracle): the unhappy-path generator: turns a user story into a ranked edge-case matrix and Gherkin
- [rice-calibrate](https://github.com/yashkkapilesh/rice-calibrate): a forecasting score for PMs
- [hippo-detector](https://github.com/yashkkapilesh/hippo-detector): roadmap provenance for PMs and product ops: tags every roadmap item by where it came from (customer evidence, product data, exec request, competitor parity, tech debt, unknown) with a confidence and the reason, then prints your Roadmap DNA: '38% HiPPO'
- [roadmap-timemachine](https://github.com/yashkkapilesh/roadmap-timemachine): churn analytics for roadmaps
- [statusd](https://github.com/yashkkapilesh/statusd): cross-tool status diffs for PMs and TPMs
- [trace-graph](https://github.com/yashkkapilesh/trace-graph): why does this feature exist?
- [premortem](https://github.com/yashkkapilesh/premortem): A red-team panel for product bets
- [spec-drift](https://github.com/yashkkapilesh/spec-drift): did we build what we specified?
- [decision-ledger](https://github.com/yashkkapilesh/decision-ledger): product decisions vanish into Slack
- [meeting-receipt](https://github.com/yashkkapilesh/meeting-receipt): the cost and outcome of every meeting
- [launch-gate](https://github.com/yashkkapilesh/launch-gate): launch readiness in CI
- [alignment-radar](https://github.com/yashkkapilesh/alignment-radar): do we actually agree?
- [exec-lens](https://github.com/yashkkapilesh/exec-lens): read any PRD or spec through three lenses: a 3-line exec brief, a sales FAQ and a legal/risk view, each line linked to its source paragraph
- [ab-sanity](https://github.com/yashkkapilesh/ab-sanity): would your A/B test survive a stats reviewer?
- [metric-tree](https://github.com/yashkkapilesh/metric-tree): north-star decomposition for PMs
- [post-launch-review](https://github.com/yashkkapilesh/post-launch-review): the post-launch review nobody runs, in one command
- [track-audit](https://github.com/yashkkapilesh/track-audit): tracking plan vs code
- [uat-runner](https://github.com/yashkkapilesh/uat-runner): from acceptance criteria to a recorded UAT run
- [screen2process](https://github.com/yashkkapilesh/screen2process): as-is processes from screen recordings and click logs
- [rules-archaeologist](https://github.com/yashkkapilesh/rules-archaeologist): business rules dug out of legacy code
- [change-impact](https://github.com/yashkkapilesh/change-impact): diff two versions of a BRD or PRD and see which Jira/Linear stories, tests and API endpoints the change reaches
- [pm-wrapped](https://github.com/yashkkapilesh/pm-wrapped): your year in product as eight bold story cards
- [pm-bench](https://github.com/yashkkapilesh/pm-bench): an open benchmark of LLMs on real PM work: 100 tasks across PRD critique, prioritisation, synthesis faithfulness, metric reasoning and requirement quality
- [product-sense-daily](https://github.com/yashkkapilesh/product-sense-daily): A daily product-sense puzzle for PMs
- [pm-interview-gym](https://github.com/yashkkapilesh/pm-interview-gym): mock PM interviews scored like a boxing judge
- [product-md](https://github.com/yashkkapilesh/product-md): product.md: an open standard for a /product/ folder (product, personas, metrics, strategy, decisions) that every agent and PM tool can read

If spec-bridge saved your team a round of "what did the PRD mean here?", a star helps other PMs find it. Thank you!

## License

[MIT](LICENSE) © 2026 yashkkapilesh

The HTML report and share card embed two fonts under the SIL Open Font License 1.1: [Schibsted Grotesk](src/assets/fonts/OFL-SchibstedGrotesk.txt) and [JetBrains Mono](src/assets/fonts/OFL-JetBrainsMono.txt). The subset files and their licences live in `src/assets/fonts/`.
