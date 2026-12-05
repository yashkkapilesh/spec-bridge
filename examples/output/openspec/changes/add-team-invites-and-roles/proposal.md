# Change: Team Invites & Roles

<!-- spec-bridge:begin id=proposal-why -->
## Why

Tallyboard workspaces are created by one person and then shared by forwarding a login. In the last quarter, 38% of churned workspaces had a single active user, and support handled 412 tickets asking "how do I add my team?". Admins currently invite people by sending them the workspace URL and asking them to sign up, then manually changing their role in Settings. There is no way to see who has been invited, no expiry, and no control over what a newcomer can see.
<!-- spec-bridge:end id=proposal-why -->

<!-- spec-bridge:begin id=proposal-what -->
## What Changes

- **invite-flow**: ADDED 10 requirements (FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007, FR-008, FR-009, FR-010)
- **pending-invites**: ADDED 5 requirements (FR-011, FR-012, FR-013, FR-014, FR-015)
- **roles-and-permissions**: ADDED 7 requirements (FR-016, FR-017, FR-018, FR-019, FR-020, FR-021, FR-022)
- **notifications**: ADDED 2 requirements (FR-023, FR-024)
- **non-functional**: ADDED 4 requirements (FR-025, FR-026, FR-027, FR-028)

Goals from the PRD:
- Let a workspace admin bring their team in without leaving Tallyboard.
- Give admins control over what each person can see and do (roles).
- Reduce "how do I add my team" support tickets.
<!-- spec-bridge:end id=proposal-what -->

<!-- spec-bridge:begin id=proposal-impact -->
## Impact

- Affected specs: `invite-flow`, `pending-invites`, `roles-and-permissions`, `notifications`, `non-functional`
- Affected code: not specified in the PRD (to be determined during design)
- Readiness: 18 of 28 requirements agent-ready; 12 blockers to resolve first (tasks section 1)
- Out of scope: SSO / SCIM provisioning (tracked separately for the Enterprise plan).
- Out of scope: Inviting people to individual boards (workspace-level only in this release).
- Out of scope: Custom roles beyond Admin, Editor and Viewer.
- Source: PRD `../prd-team-invites.md` (compiled by spec-bridge)
<!-- spec-bridge:end id=proposal-impact -->
