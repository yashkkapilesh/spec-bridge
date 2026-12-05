# Feature Specification: Team Invites & Roles

**Feature Branch**: `001-team-invites-and-roles`

**Created**: 2026-12-05

**Status**: Draft

**Input**: PRD `../prd-team-invites.md` (compiled by spec-bridge)

<!-- spec-bridge:begin id=gap-summary -->
> **spec-bridge**: 18 of 28 requirements agent-ready, 12 blockers (25 warnings). Blockers appear as `[NEEDS CLARIFICATION: ...]`. Text between `spec-bridge:begin/end` markers is managed: `spec-bridge sync` reports edits there as drift and never overwrites them silently. Edit freely outside the markers.
<!-- spec-bridge:end id=gap-summary -->

## User Scenarios & Testing *(mandatory)*

<!-- spec-bridge:begin id=US1 -->
### User Story 1 - Invite teammates by email (Priority: P1)

As a workspace admin, I want to invite teammates by email so that my whole team works in one workspace.

**Why this priority**: Marked P0 in the PRD (P1 on the Spec Kit scale); benefit: "my whole team works in one workspace".

**Independent Test**: Can be fully tested by having a workspace admin invite teammates by email, and delivers the stated benefit "so that my whole team works in one workspace".

**Acceptance Scenarios**:

1. **Given** I am a workspace admin, **When** I enter up to 20 valid email addresses and click Send, **Then** each address receives an invite email within 1 minute
2. **Given** an address is already a member, **When** I send invites, **Then** that address is skipped and I see "already a member"

**Requirements**: FR-001, FR-010, FR-021, FR-026
<!-- spec-bridge:end id=US1 -->

---

<!-- spec-bridge:begin id=US2 -->
### User Story 2 - Accept an invite (Priority: P1)

As an invitee, I want to join the workspace from the invite email so that I can start collaborating without asking for help.

**Why this priority**: Marked P0 in the PRD (P1 on the Spec Kit scale); benefit: "I can start collaborating without asking for help".

**Independent Test**: Can be fully tested by having an invitee join the workspace from the invite email, and delivers the stated benefit "so that I can start collaborating without asking for help".

**Acceptance Scenarios**:

1. **Given** I have no account, **When** I open a valid invite link, **Then** I can sign up and land in the workspace with the invited role
2. **Given** the invite has expired, **When** I open the link, **Then** I see an "invite expired" page with a button to request a new invite

**Requirements**: FR-007, FR-008
<!-- spec-bridge:end id=US2 -->

---

<!-- spec-bridge:begin id=US3 -->
### User Story 3 - Manage pending invites (Priority: P2)

As a workspace admin, I want to see and manage pending invites so that I know who still has to join.

**Why this priority**: Marked P1 in the PRD (P2 on the Spec Kit scale); benefit: "I know who still has to join".

**Independent Test**: Can be fully tested by having a workspace admin see and manage pending invites, and delivers the stated benefit "so that I know who still has to join".

**Acceptance Scenarios**:

1. [NEEDS CLARIFICATION: the PRD gives no acceptance criteria for this story]

**Requirements**: FR-006, FR-011, FR-012, FR-013, FR-014, FR-015, FR-023
<!-- spec-bridge:end id=US3 -->

---

<!-- spec-bridge:begin id=US4 -->
### User Story 4 - Control what members can do (Priority: P2)

As a workspace admin, I want to assign roles so that contractors can view boards without editing them.

**Why this priority**: Marked P1 in the PRD (P2 on the Spec Kit scale); benefit: "contractors can view boards without editing them".

**Independent Test**: Can be fully tested by having a workspace admin assign roles, and delivers the stated benefit "so that contractors can view boards without editing them".

**Acceptance Scenarios**:

1. [NEEDS CLARIFICATION: the PRD gives no acceptance criteria for this story]

**Requirements**: FR-017, FR-018
<!-- spec-bridge:end id=US4 -->

---

### Edge Cases

<!-- spec-bridge:begin id=edge-cases -->
- What happens when an invite link has expired? See FR-006.
<!-- spec-bridge:end id=edge-cases -->

## Requirements *(mandatory)*

### Functional Requirements

#### Invite flow

<!-- spec-bridge:begin id=FR-001 -->
- **FR-001**: THE SYSTEM SHALL allow admins to invite teammates by entering one or more email addresses (max 20 per batch).
  - *Source*: PRD line 61 - "Admins can invite teammates by entering one or more email addresses (max 20 per batch)."
  - *EARS*: ubiquitous · *Story*: US1 · *Status*: agent-ready
<!-- spec-bridge:end id=FR-001 -->

<!-- spec-bridge:begin id=FR-002 -->
- **FR-002**: THE SYSTEM SHALL allow admins to choose the role (Admin, Editor or Viewer) for each invite before sending and ensure that default role is Editor.
  - *Source*: PRD line 62 - "Admins can choose the role (Admin, Editor or Viewer) for each invite before sending. Default role is Editor."
  - *EARS*: ubiquitous · *Status*: agent-ready
<!-- spec-bridge:end id=FR-002 -->

<!-- spec-bridge:begin id=FR-003 -->
- **FR-003**: THE SYSTEM SHALL validate email addresses before sending and highlight invalid ones inline.
  - *Source*: PRD line 63 - "The system must validate email addresses before sending and highlight invalid ones inline."
  - *EARS*: ubiquitous · *Status*: agent-ready
<!-- spec-bridge:end id=FR-003 -->

<!-- spec-bridge:begin id=FR-004 -->
- **FR-004**: WHEN an invite is sent, THE SYSTEM SHALL ensure that the invitee receives an email containing a unique invite link.
  - *Source*: PRD line 64 - "When an invite is sent, the invitee receives an email containing a unique invite link."
  - *EARS*: event · *Status*: agent-ready
<!-- spec-bridge:end id=FR-004 -->

<!-- spec-bridge:begin id=FR-005 -->
- **FR-005**: THE SYSTEM SHALL ensure that invite links expire after 7 days. [NEEDS CLARIFICATION: conflicts with FR-005 (7 days vs 14 days) - which is correct?]
  - *Source*: PRD line 65 - "Invite links must expire after 7 days."
  - *EARS*: ubiquitous · *Status*: blocked
<!-- spec-bridge:end id=FR-005 -->

<!-- spec-bridge:begin id=FR-006 -->
- **FR-006**: IF an invite link has expired, THEN THE SYSTEM SHALL ensure that the invitee sees an expiry page with a "Request a new invite" button.
  - *Source*: PRD line 66 - "If an invite link has expired, the invitee sees an expiry page with a "Request a new invite" button."
  - *EARS*: unwanted · *Story*: US3 · *Status*: agent-ready
  - *Acceptance*: **Given** the invite has expired, **When** I open the link, **Then** I see an "invite expired" page with a button to request a new invite
<!-- spec-bridge:end id=FR-006 -->

<!-- spec-bridge:begin id=FR-007 -->
- **FR-007**: WHEN an invitee accepts an invite, THE SYSTEM SHALL add them to the workspace with the selected role.
  - *Source*: PRD line 67 - "When an invitee accepts an invite, the system adds them to the workspace with the selected role."
  - *EARS*: event · *Story*: US2 · *Status*: agent-ready
<!-- spec-bridge:end id=FR-007 -->

<!-- spec-bridge:begin id=FR-008 -->
- **FR-008**: THE SYSTEM SHALL allow invitees without an account to sign up from the invite link without re-entering their email.
  - *Source*: PRD line 68 - "Invitees without an account must be able to sign up from the invite link without re-entering their email."
  - *EARS*: ubiquitous · *Story*: US2 · *Status*: agent-ready
  - *Acceptance*: **Given** I have no account, **When** I open a valid invite link, **Then** I can sign up and land in the workspace with the invited role
<!-- spec-bridge:end id=FR-008 -->

<!-- spec-bridge:begin id=FR-009 -->
- **FR-009**: THE SYSTEM SHALL ensure that the invite flow is intuitive and fast. [NEEDS CLARIFICATION: "intuitive", "fast" is not measurable - specify a threshold or observable behaviour]
  - *Source*: PRD line 69 - "The invite flow should be intuitive and fast."
  - *EARS*: ubiquitous · *Status*: blocked
<!-- spec-bridge:end id=FR-009 -->

<!-- spec-bridge:begin id=FR-010 -->
- **FR-010**: THE SYSTEM SHALL send reminder emails to pending invitees. [NEEDS CLARIFICATION: when does "reminder" happen? - trigger/schedule not specified] [NEEDS CLARIFICATION: open question: Should reminder emails be sent once or twice, and on which days?]
  - *Source*: PRD line 70 - "Send reminder emails to pending invitees."
  - *EARS*: ubiquitous · *Story*: US1 · *Status*: blocked
<!-- spec-bridge:end id=FR-010 -->

#### Pending invites

<!-- spec-bridge:begin id=FR-011 -->
- **FR-011**: THE SYSTEM SHALL allow admins to see a list of pending invites showing email, role, invited by, and sent date.
  - *Source*: PRD line 74 - "Admins see a list of pending invites showing email, role, invited by, and sent date."
  - *EARS*: ubiquitous · *Story*: US3 · *Status*: agent-ready
<!-- spec-bridge:end id=FR-011 -->

<!-- spec-bridge:begin id=FR-012 -->
- **FR-012**: THE SYSTEM SHALL allow admins to resend a pending invite and ensure that resending resets the 14 days expiry window. [NEEDS CLARIFICATION: conflicts with FR-005 (7 days vs 14 days) - which is correct?]
  - *Source*: PRD line 75 - "Admins can resend a pending invite; resending resets the 14 days expiry window."
  - *EARS*: ubiquitous · *Story*: US3 · *Status*: blocked
<!-- spec-bridge:end id=FR-012 -->

<!-- spec-bridge:begin id=FR-013 -->
- **FR-013**: THE SYSTEM SHALL ensure that invites can be revoked. [NEEDS CLARIFICATION: who can revoke? - permission not specified]
  - *Source*: PRD line 76 - "Invites can be revoked."
  - *EARS*: ubiquitous · *Story*: US3 · *Status*: blocked
<!-- spec-bridge:end id=FR-013 -->

<!-- spec-bridge:begin id=FR-014 -->
- **FR-014**: WHEN an invite is revoked, THE SYSTEM SHALL ensure that the invite link stops working immediately. [NEEDS CLARIFICATION: "immediately" is not measurable - specify a threshold or observable behaviour]
  - *Source*: PRD line 77 - "When an invite is revoked, the invite link must stop working immediately."
  - *EARS*: event · *Story*: US3 · *Status*: blocked
<!-- spec-bridge:end id=FR-014 -->

<!-- spec-bridge:begin id=FR-015 -->
- **FR-015**: THE SYSTEM SHALL ensure that pending invites count toward the Seat Limit. [NEEDS CLARIFICATION: "Seat Limit" is not defined - what is it?] [NEEDS CLARIFICATION: open question: Do invited Viewers count toward billed seats?]
  - *Source*: PRD line 78 - "Pending invites count toward the Seat Limit."
  - *EARS*: ubiquitous · *Story*: US3 · *Status*: blocked
<!-- spec-bridge:end id=FR-015 -->

#### Roles & permissions

<!-- spec-bridge:begin id=FR-016 -->
- **FR-016**: THE SYSTEM SHALL not allow viewers to create, edit or delete boards.
  - *Source*: PRD line 82 - "Viewers cannot create, edit or delete boards."
  - *EARS*: ubiquitous · *Status*: agent-ready
<!-- spec-bridge:end id=FR-016 -->

<!-- spec-bridge:begin id=FR-017 -->
- **FR-017**: THE SYSTEM SHALL allow editors to create and edit boards and not allow editors to manage members or billing.
  - *Source*: PRD line 83 - "Editors can create and edit boards but cannot manage members or billing."
  - *EARS*: ubiquitous · *Story*: US4 · *Status*: agent-ready
<!-- spec-bridge:end id=FR-017 -->

<!-- spec-bridge:begin id=FR-018 -->
- **FR-018**: THE SYSTEM SHALL allow admins to change any member's role from the Members page.
  - *Source*: PRD line 84 - "Admins can change any member's role from the Members page."
  - *EARS*: ubiquitous · *Story*: US4 · *Status*: agent-ready
<!-- spec-bridge:end id=FR-018 -->

<!-- spec-bridge:begin id=FR-019 -->
- **FR-019**: THE SYSTEM SHALL ensure that a workspace always has at least one Admin and not allow the last Admin to be demoted or removed. [NEEDS CLARIFICATION: open question: What happens to an invite if the inviting admin is removed from the workspace?]
  - *Source*: PRD line 85 - "A workspace must always have at least one Admin; the last Admin cannot be demoted or removed."
  - *EARS*: ubiquitous · *Status*: blocked
<!-- spec-bridge:end id=FR-019 -->

<!-- spec-bridge:begin id=FR-020 -->
- **FR-020**: WHILE a member's role change is being saved, THE SYSTEM SHALL ensure that the Members page shows a pending state for that row.
  - *Source*: PRD line 86 - "While a member's role change is being saved, the Members page must show a pending state for that row."
  - *EARS*: state · *Status*: agent-ready
<!-- spec-bridge:end id=FR-020 -->

<!-- spec-bridge:begin id=FR-021 -->
- **FR-021**: WHERE the workspace is on the Enterprise plan, THE SYSTEM SHALL allow admins to require that invitees use an email address from an approved domain.
  - *Source*: PRD line 87 - "Where the workspace is on the Enterprise plan, admins can require that invitees use an email address from an approved domain."
  - *EARS*: optional · *Story*: US1 · *Status*: agent-ready
<!-- spec-bridge:end id=FR-021 -->

<!-- spec-bridge:begin id=FR-022 -->
- **FR-022**: THE SYSTEM SHALL allow admins to sign in invitees with SSO. [NEEDS CLARIFICATION: contradicts non-goal "SSO / SCIM provisioning (tracked separately for the Enterpri" (line 20) - in or out of scope?]
  - *Source*: PRD line 88 - "Admins should be able to sign in invitees with SSO."
  - *EARS*: ubiquitous · *Status*: blocked
<!-- spec-bridge:end id=FR-022 -->

#### Notifications

<!-- spec-bridge:begin id=FR-023 -->
- **FR-023**: WHEN an invitee joins, THE SYSTEM SHALL notify the admin who sent the invite.
  - *Source*: PRD line 92 - "When an invitee joins, notify the admin who sent the invite."
  - *EARS*: event · *Story*: US3 · *Status*: agent-ready
<!-- spec-bridge:end id=FR-023 -->

<!-- spec-bridge:begin id=FR-024 -->
- **FR-024**: THE SYSTEM SHALL provide notification preferences for invite events: TBD. [NEEDS CLARIFICATION: undecided (TBD) - decide before implementation]
  - *Source*: PRD line 93 - "Notification preferences for invite events: TBD."
  - *EARS*: ubiquitous · *Status*: blocked
<!-- spec-bridge:end id=FR-024 -->

#### Non-functional

<!-- spec-bridge:begin id=FR-025 -->
- **FR-025**: THE SYSTEM SHALL ensure that the invite email is sent within 60 seconds of the admin clicking Send.
  - *Source*: PRD line 97 - "The invite email must be sent within 60 seconds of the admin clicking Send."
  - *EARS*: ubiquitous · *Status*: agent-ready
  - *Acceptance*: **Given** I am a workspace admin, **When** I enter up to 20 valid email addresses and click Send, **Then** each address receives an invite email within 1 minute
<!-- spec-bridge:end id=FR-025 -->

<!-- spec-bridge:begin id=FR-026 -->
- **FR-026**: THE SYSTEM SHALL not send more than 100 invites per workspace per day.
  - *Source*: PRD line 98 - "The system must not send more than 100 invites per workspace per day."
  - *EARS*: ubiquitous · *Story*: US1 · *Status*: agent-ready
<!-- spec-bridge:end id=FR-026 -->

<!-- spec-bridge:begin id=FR-027 -->
- **FR-027**: THE SYSTEM SHALL ensure that all invite actions (sent, resent, revoked, accepted, role changed) are recorded in the audit log with actor and timestamp.
  - *Source*: PRD line 99 - "All invite actions (sent, resent, revoked, accepted, role changed) must be recorded in the audit log with actor and timestamp."
  - *EARS*: ubiquitous · *Status*: agent-ready
<!-- spec-bridge:end id=FR-027 -->

<!-- spec-bridge:begin id=FR-028 -->
- **FR-028**: THE SYSTEM SHALL ensure that the members page is accessible (WCAG 2.2 AA).
  - *Source*: PRD line 100 - "The members page must be accessible (WCAG 2.2 AA)."
  - *EARS*: ubiquitous · *Status*: agent-ready
<!-- spec-bridge:end id=FR-028 -->

### Key Entities *(include if feature involves data)*

<!-- spec-bridge:begin id=entities -->
- **Workspace**: the top-level container for boards, members and billing.
- **Member**: a person who has joined a workspace with a role.
- **Invite**: a pending, expiring offer for an email address to join a workspace with a role.
- **Role**: Admin, Editor or Viewer; determines permissions.
- **Members page**: Settings → Members, where admins manage people.
- **Seat Limit**: [NEEDS CLARIFICATION: "Seat Limit" is not defined - what is it?] *(used in FR-015)*
<!-- spec-bridge:end id=entities -->

## Success Criteria *(mandatory)*

### Measurable Outcomes

<!-- spec-bridge:begin id=SC-001 -->
- **SC-001**: Share of new workspaces with 2+ active members within 14 days: from 41% to 60%.
<!-- spec-bridge:end id=SC-001 -->

<!-- spec-bridge:begin id=SC-002 -->
- **SC-002**: "How do I add my team?" support tickets: down 50% within one quarter of launch.
<!-- spec-bridge:end id=SC-002 -->

<!-- spec-bridge:begin id=SC-003 -->
- **SC-003**: Invite acceptance rate of at least 55% within 7 days of sending.
<!-- spec-bridge:end id=SC-003 -->

<!-- spec-bridge:begin id=SC-004 -->
- **SC-004**: Improve team satisfaction with collaboration. [NEEDS CLARIFICATION: no measurable target - add baseline, target and time window]
<!-- spec-bridge:end id=SC-004 -->

## Assumptions

<!-- spec-bridge:begin id=assumptions -->
- Out of scope: SSO / SCIM provisioning (tracked separately for the Enterprise plan).
- Out of scope: Inviting people to individual boards (workspace-level only in this release).
- Out of scope: Custom roles beyond Admin, Editor and Viewer.
- Primary users: Workspace admin; Invitee; Editor; Viewer
<!-- spec-bridge:end id=assumptions -->

## Open Questions (from PRD)

<!-- spec-bridge:begin id=open-questions -->
- [NEEDS CLARIFICATION: Should reminder emails be sent once or twice, and on which days?] *(PRD line 119, blocks FR-010)*
- [NEEDS CLARIFICATION: Do invited Viewers count toward billed seats?] *(PRD line 120, blocks FR-015)*
- [NEEDS CLARIFICATION: What happens to an invite if the inviting admin is removed from the workspace?] *(PRD line 121, blocks FR-019)*
<!-- spec-bridge:end id=open-questions -->

## Review & Acceptance Checklist

<!-- spec-bridge:begin id=checklist -->
- [ ] No `[NEEDS CLARIFICATION]` markers remain (12 open)
- [ ] Every requirement has PRD acceptance criteria (25 derived by spec-bridge)
- [ ] Success criteria are measurable
- [ ] Requirements are testable and unambiguous (human review)
- [ ] Scope is clearly bounded (human review)
<!-- spec-bridge:end id=checklist -->
