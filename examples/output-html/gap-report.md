# Gap report: Saved Searches

**3 of 4 requirements are agent-ready.** 1 blocker holds back the remaining one. Resolve it in the PRD before a coding agent starts.

Source `examples/prd-saved-searches.html` (google-doc-html), compiled by spec-bridge 0.1.0.

| Agent-ready | Blocked | Blockers | Warnings | Stories | Success criteria | Scenarios (derived) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3 of 4 (75%) | 1 | 1 | 3 | 0 | 1 | 4 (3) |

## Readiness by PRD section

| Section | Requirements | Agent-ready | Blocked |
| --- | ---: | ---: | ---: |
| Requirements | 4 | 3 | 1 |
| **Total** | **4** | **3** | **1** |

## Blockers (1)

| Ref | Item | Line | Type | Problem | Fix |
| --- | --- | --- | --- | --- | --- |
| G-001 | FR-003 | 15 | Vague term | "quickly" is not measurable; an agent will guess what it means. | Replace with a threshold or observable behaviour (e.g. "within 2 seconds at p95", "in at most 3 clicks"). |

### Blockers by type

- **Vague term**: 1

## Warnings (3)

- **No acceptance criteria** (3): FR-001, FR-003, FR-004

## Requirements

| ID | Status | EARS | Pattern | PRD line |
| --- | --- | --- | --- | --- |
| FR-001 | agent-ready | THE SYSTEM SHALL allow users to save the current search with a name. | ubiquitous | 8 |
| FR-002 | agent-ready | WHEN a saved search is opened, THE SYSTEM SHALL restore all filters. | event | 9 |
| FR-003 | **blocked** | THE SYSTEM SHALL ensure that saved searches load quickly. | ubiquitous | 15 |
| FR-004 | agent-ready | IF a saved search refers to a deleted field, THEN THE SYSTEM SHALL show a warning and open the search without that filter. | unwanted | 16 |

## Success criteria

| ID | Status | Criterion | PRD line |
| --- | --- | --- | --- |
| SC-001 | measurable | Daily saved-search opens: 500 within 30 days | 19 |
