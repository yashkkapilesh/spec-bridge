# Gap report: Team Invites & Roles

**18 of 28 requirements are agent-ready.** 12 blockers hold back the other 10. Resolve them in the PRD before a coding agent starts.

Source `examples/prd-team-invites.md` (markdown), compiled by spec-bridge 0.1.0.

| Agent-ready | Blocked | Blockers | Warnings | Stories | Success criteria | Scenarios (derived) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 18 of 28 (64%) | 10 | 12 | 25 | 4 | 4 | 28 (25) |

## Readiness by PRD section

| Section | Requirements | Agent-ready | Blocked |
| --- | ---: | ---: | ---: |
| Invite flow | 10 | 7 | 3 |
| Pending invites | 5 | 1 | 4 |
| Roles & permissions | 7 | 5 | 2 |
| Notifications | 2 | 1 | 1 |
| Non-functional | 4 | 4 | 0 |
| **Total** | **28** | **18** | **10** |

## Blockers (12)

| Ref | Item | Line | Type | Problem | Fix |
| --- | --- | --- | --- | --- | --- |
| G-001 | FR-009 | 69 | Vague term | "intuitive", "fast" is not measurable; an agent will guess what it means. | Replace with a threshold or observable behaviour (e.g. "within 2 seconds at p95", "in at most 3 clicks"). |
| G-002 | FR-010 | 70 | Missing trigger / timing | "reminder" implies something happens at a point in time, but no trigger or schedule is given. | Add the trigger: "WHEN &lt;event>" or a schedule ("3 days after the invite is sent, max 2 reminders"). |
| G-003 | FR-012 | 75 | Conflicting statements | Conflicts with FR-005 (line 65): 7 days vs 14 days. | Pick one; delete or reword the other (FR-005: "Invite links must expire after 7 days."). |
| G-004 | FR-013 | 76 | Missing actor / permission | Passive "can be revoked" hides who is allowed to do it; an agent will invent the permission model. | State the actor: "&lt;role> can revoke ..." and what happens for other roles. |
| G-005 | FR-014 | 77 | Vague term | "immediately" is not measurable; an agent will guess what it means. | Replace with a threshold or observable behaviour (e.g. "within 2 seconds at p95", "in at most 3 clicks"). |
| G-006 | FR-015 | 78 | Undefined entity / term | "Seat Limit" is used but never defined. | Add "Seat Limit" to a Glossary/Key Entities section: what it is, key attributes, who owns it. |
| G-007 | FR-022 | 88 | Conflicting statements | Contradicts non-goal at line 20: "SSO / SCIM provisioning (tracked separately for the Enterprise plan)". | Either remove the requirement or update the Non-goals section. |
| G-008 | FR-024 | 93 | TBD / placeholder | Requirement contains "TBD"; the decision has not been made. | Decide the value/behaviour or move it to Open Questions and out of scope for this change. |
| G-009 | SC-004 | 107 | Unmeasurable success criterion | Success criterion has no target number, so "done" cannot be verified. | Add a baseline, target and time window, e.g. "from 41% to 60% within 30 days of launch". |
| G-010 | FR-010 | 119 | Open question | Open question: "Should reminder emails be sent once or twice, and on which days?" | Answer it in the PRD (and delete it from Open Questions) before handing off to an agent. |
| G-011 | FR-015 | 120 | Open question | Open question: "Do invited Viewers count toward billed seats?" | Answer it in the PRD (and delete it from Open Questions) before handing off to an agent. |
| G-012 | FR-019 | 121 | Open question | Open question: "What happens to an invite if the inviting admin is removed from the workspace?" | Answer it in the PRD (and delete it from Open Questions) before handing off to an agent. |

### Blockers by type

- **Vague term**: 2
- **Missing trigger / timing**: 1
- **Conflicting statements**: 2
- **Missing actor / permission**: 1
- **Undefined entity / term**: 1
- **TBD / placeholder**: 1
- **Unmeasurable success criterion**: 1
- **Open question**: 3

## Warnings (25)

- **No acceptance criteria** (25): FR-001, FR-002, FR-003, FR-004, FR-005, FR-007, FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-015, FR-016, FR-017, FR-018, FR-019, FR-020, FR-021, FR-022, FR-023, FR-024, FR-026, FR-027, FR-028

## Requirements

| ID | Status | EARS | Pattern | PRD line |
| --- | --- | --- | --- | --- |
| FR-001 | agent-ready | THE SYSTEM SHALL allow admins to invite teammates by entering one or more email addresses (max 20 per batch). | ubiquitous | 61 |
| FR-002 | agent-ready | THE SYSTEM SHALL allow admins to choose the role (Admin, Editor or Viewer) for each invite before sending and ensure that default role is Editor. | ubiquitous | 62 |
| FR-003 | agent-ready | THE SYSTEM SHALL validate email addresses before sending and highlight invalid ones inline. | ubiquitous | 63 |
| FR-004 | agent-ready | WHEN an invite is sent, THE SYSTEM SHALL ensure that the invitee receives an email containing a unique invite link. | event | 64 |
| FR-005 | **blocked** | THE SYSTEM SHALL ensure that invite links expire after 7 days. | ubiquitous | 65 |
| FR-006 | agent-ready | IF an invite link has expired, THEN THE SYSTEM SHALL ensure that the invitee sees an expiry page with a "Request a new invite" button. | unwanted | 66 |
| FR-007 | agent-ready | WHEN an invitee accepts an invite, THE SYSTEM SHALL add them to the workspace with the selected role. | event | 67 |
| FR-008 | agent-ready | THE SYSTEM SHALL allow invitees without an account to sign up from the invite link without re-entering their email. | ubiquitous | 68 |
| FR-009 | **blocked** | THE SYSTEM SHALL ensure that the invite flow is intuitive and fast. | ubiquitous | 69 |
| FR-010 | **blocked** | THE SYSTEM SHALL send reminder emails to pending invitees. | ubiquitous | 70 |
| FR-011 | agent-ready | THE SYSTEM SHALL allow admins to see a list of pending invites showing email, role, invited by, and sent date. | ubiquitous | 74 |
| FR-012 | **blocked** | THE SYSTEM SHALL allow admins to resend a pending invite and ensure that resending resets the 14 days expiry window. | ubiquitous | 75 |
| FR-013 | **blocked** | THE SYSTEM SHALL ensure that invites can be revoked. | ubiquitous | 76 |
| FR-014 | **blocked** | WHEN an invite is revoked, THE SYSTEM SHALL ensure that the invite link stops working immediately. | event | 77 |
| FR-015 | **blocked** | THE SYSTEM SHALL ensure that pending invites count toward the Seat Limit. | ubiquitous | 78 |
| FR-016 | agent-ready | THE SYSTEM SHALL not allow viewers to create, edit or delete boards. | ubiquitous | 82 |
| FR-017 | agent-ready | THE SYSTEM SHALL allow editors to create and edit boards and not allow editors to manage members or billing. | ubiquitous | 83 |
| FR-018 | agent-ready | THE SYSTEM SHALL allow admins to change any member's role from the Members page. | ubiquitous | 84 |
| FR-019 | **blocked** | THE SYSTEM SHALL ensure that a workspace always has at least one Admin and not allow the last Admin to be demoted or removed. | ubiquitous | 85 |
| FR-020 | agent-ready | WHILE a member's role change is being saved, THE SYSTEM SHALL ensure that the Members page shows a pending state for that row. | state | 86 |
| FR-021 | agent-ready | WHERE the workspace is on the Enterprise plan, THE SYSTEM SHALL allow admins to require that invitees use an email address from an approved domain. | optional | 87 |
| FR-022 | **blocked** | THE SYSTEM SHALL allow admins to sign in invitees with SSO. | ubiquitous | 88 |
| FR-023 | agent-ready | WHEN an invitee joins, THE SYSTEM SHALL notify the admin who sent the invite. | event | 92 |
| FR-024 | **blocked** | THE SYSTEM SHALL provide notification preferences for invite events: TBD. | ubiquitous | 93 |
| FR-025 | agent-ready | THE SYSTEM SHALL ensure that the invite email is sent within 60 seconds of the admin clicking Send. | ubiquitous | 97 |
| FR-026 | agent-ready | THE SYSTEM SHALL not send more than 100 invites per workspace per day. | ubiquitous | 98 |
| FR-027 | agent-ready | THE SYSTEM SHALL ensure that all invite actions (sent, resent, revoked, accepted, role changed) are recorded in the audit log with actor and timestamp. | ubiquitous | 99 |
| FR-028 | agent-ready | THE SYSTEM SHALL ensure that the members page is accessible (WCAG 2.2 AA). | ubiquitous | 100 |

## Success criteria

| ID | Status | Criterion | PRD line |
| --- | --- | --- | --- |
| SC-001 | measurable | Share of new workspaces with 2+ active members within 14 days: from 41% to 60%. | 104 |
| SC-002 | measurable | "How do I add my team?" support tickets: down 50% within one quarter of launch. | 105 |
| SC-003 | measurable | Invite acceptance rate of at least 55% within 7 days of sending. | 106 |
| SC-004 | **not measurable** | Improve team satisfaction with collaboration. | 107 |
