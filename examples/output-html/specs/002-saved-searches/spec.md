# Feature Specification: Saved Searches

**Feature Branch**: `002-saved-searches`

**Created**: 2026-12-05

**Status**: Draft

**Input**: PRD `../prd-saved-searches.html` (compiled by spec-bridge)

<!-- spec-bridge:begin id=gap-summary -->
> **spec-bridge**: 3 of 4 requirements agent-ready, 1 blocker (3 warnings). Blockers appear as `[NEEDS CLARIFICATION: ...]`. Text between `spec-bridge:begin/end` markers is managed: `spec-bridge sync` reports edits there as drift and never overwrites them silently. Edit freely outside the markers.
<!-- spec-bridge:end id=gap-summary -->

## User Scenarios & Testing *(mandatory)*

<!-- spec-bridge:begin id=stories -->
[NEEDS CLARIFICATION: the PRD contains no user stories ("As a ..., I want ... so that ...")]
<!-- spec-bridge:end id=stories -->

### Edge Cases

<!-- spec-bridge:begin id=edge-cases -->
- What happens when a saved search refers to a deleted field? See FR-004.
<!-- spec-bridge:end id=edge-cases -->

## Requirements *(mandatory)*

### Functional Requirements

<!-- spec-bridge:begin id=FR-001 -->
- **FR-001**: THE SYSTEM SHALL allow users to save the current search with a name.
  - *Source*: PRD line 8 - "Users can save the current search with a name."
  - *EARS*: ubiquitous · *Status*: agent-ready
<!-- spec-bridge:end id=FR-001 -->

<!-- spec-bridge:begin id=FR-002 -->
- **FR-002**: WHEN a saved search is opened, THE SYSTEM SHALL restore all filters.
  - *Source*: PRD line 9 - "When a saved search is opened, the system must restore all filters."
  - *EARS*: event · *Status*: agent-ready
  - *Acceptance*: **Given** a saved search, **When** I open it, **Then** all filters are applied
<!-- spec-bridge:end id=FR-002 -->

<!-- spec-bridge:begin id=FR-003 -->
- **FR-003**: THE SYSTEM SHALL ensure that saved searches load quickly. [NEEDS CLARIFICATION: "quickly" is not measurable - specify a threshold or observable behaviour]
  - *Source*: PRD line 15 - "Saved searches should load quickly."
  - *EARS*: ubiquitous · *Status*: blocked
<!-- spec-bridge:end id=FR-003 -->

<!-- spec-bridge:begin id=FR-004 -->
- **FR-004**: IF a saved search refers to a deleted field, THEN THE SYSTEM SHALL show a warning and open the search without that filter.
  - *Source*: PRD line 16 - "If a saved search refers to a deleted field, the system must show a warning and open the search without that filter."
  - *EARS*: unwanted · *Status*: agent-ready
<!-- spec-bridge:end id=FR-004 -->

### Key Entities *(include if feature involves data)*

<!-- spec-bridge:begin id=entities -->
- [NEEDS CLARIFICATION: the PRD defines no entities/glossary]
<!-- spec-bridge:end id=entities -->

## Success Criteria *(mandatory)*

### Measurable Outcomes

<!-- spec-bridge:begin id=SC-001 -->
- **SC-001**: Daily saved-search opens: 500 within 30 days
<!-- spec-bridge:end id=SC-001 -->

## Assumptions

<!-- spec-bridge:begin id=assumptions -->
- None stated in the PRD.
<!-- spec-bridge:end id=assumptions -->

## Review & Acceptance Checklist

<!-- spec-bridge:begin id=checklist -->
- [ ] No `[NEEDS CLARIFICATION]` markers remain (1 open)
- [ ] Every requirement has PRD acceptance criteria (3 derived by spec-bridge)
- [x] Success criteria are measurable
- [ ] Requirements are testable and unambiguous (human review)
- [ ] Scope is clearly bounded (human review)
<!-- spec-bridge:end id=checklist -->
