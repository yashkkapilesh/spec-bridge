# Tasks

<!-- spec-bridge:begin id=tasks-blockers -->
## 1. Resolve PRD blockers (before implementation)
- [ ] 1.1 FR-009: "intuitive", "fast" is not measurable; an agent will guess what it means. (PRD line 69)
- [ ] 1.2 FR-010: "reminder" implies something happens at a point in time, but no trigger or schedule is given. (PRD line 70)
- [ ] 1.3 FR-012: Conflicts with FR-005 (line 65): 7 days vs 14 days. (PRD line 75)
- [ ] 1.4 FR-013: Passive "can be revoked" hides who is allowed to do it; an agent will invent the permission model. (PRD line 76)
- [ ] 1.5 FR-014: "immediately" is not measurable; an agent will guess what it means. (PRD line 77)
- [ ] 1.6 FR-015: "Seat Limit" is used but never defined. (PRD line 78)
- [ ] 1.7 FR-022: Contradicts non-goal at line 20: "SSO / SCIM provisioning (tracked separately for the Enterprise plan)". (PRD line 88)
- [ ] 1.8 FR-024: Requirement contains "TBD"; the decision has not been made. (PRD line 93)
- [ ] 1.9 SC-004: Success criterion has no target number, so "done" cannot be verified. (PRD line 107)
- [ ] 1.10 FR-010: Open question: "Should reminder emails be sent once or twice, and on which days?" (PRD line 119)
- [ ] 1.11 FR-015: Open question: "Do invited Viewers count toward billed seats?" (PRD line 120)
- [ ] 1.12 FR-019: Open question: "What happens to an invite if the inviting admin is removed from the workspace?" (PRD line 121)
<!-- spec-bridge:end id=tasks-blockers -->

<!-- spec-bridge:begin id=tasks-invite-flow -->
## 2. Invite Flow
- [ ] 2.1 Implement FR-001: Invite Teammates
- [ ] 2.2 Implement FR-002: Choose the Role
- [ ] 2.3 Implement FR-003: Validate Email Addresses Before Sending
- [ ] 2.4 Implement FR-004: The Invitee Receives an Email
- [ ] 2.5 Implement FR-005: Invite Links Expire After 7 Days (blocked)
- [ ] 2.6 Implement FR-006: The Invitee Sees an Expiry Page
- [ ] 2.7 Implement FR-007: Add Them to the Workspace
- [ ] 2.8 Implement FR-008: Sign Up
- [ ] 2.9 Implement FR-009: The Invite Flow Is Intuitive (blocked)
- [ ] 2.10 Implement FR-010: Send Reminder Emails to Pending Invitees (blocked)
- [ ] 2.11 Add tests for every scenario in `specs/invite-flow/spec.md`
<!-- spec-bridge:end id=tasks-invite-flow -->

<!-- spec-bridge:begin id=tasks-pending-invites -->
## 3. Pending Invites
- [ ] 3.1 Implement FR-011: See a List of Pending Invites
- [ ] 3.2 Implement FR-012: Resend a Pending Invite (blocked)
- [ ] 3.3 Implement FR-013: Invites Can Be Revoked (blocked)
- [ ] 3.4 Implement FR-014: The Invite Link Stops Working Immediately (blocked)
- [ ] 3.5 Implement FR-015: Pending Invites Count Toward the Seat Limit (blocked)
- [ ] 3.6 Add tests for every scenario in `specs/pending-invites/spec.md`
<!-- spec-bridge:end id=tasks-pending-invites -->

<!-- spec-bridge:begin id=tasks-roles-and-permissions -->
## 4. Roles and Permissions
- [ ] 4.1 Implement FR-016: Viewers Cannot Create
- [ ] 4.2 Implement FR-017: Create
- [ ] 4.3 Implement FR-018: Change Any Member's Role
- [ ] 4.4 Implement FR-019: A Workspace Always Has at Least One (blocked)
- [ ] 4.5 Implement FR-020: The Members Page Shows a Pending State
- [ ] 4.6 Implement FR-021: Require That Invitees Use an Email Address
- [ ] 4.7 Implement FR-022: Sign in Invitees (blocked)
- [ ] 4.8 Add tests for every scenario in `specs/roles-and-permissions/spec.md`
<!-- spec-bridge:end id=tasks-roles-and-permissions -->

<!-- spec-bridge:begin id=tasks-notifications -->
## 5. Notifications
- [ ] 5.1 Implement FR-023: Notify the Admin Who Sent the Invite
- [ ] 5.2 Implement FR-024: Notification Preferences (blocked)
- [ ] 5.3 Add tests for every scenario in `specs/notifications/spec.md`
<!-- spec-bridge:end id=tasks-notifications -->

<!-- spec-bridge:begin id=tasks-non-functional -->
## 6. Non Functional
- [ ] 6.1 Implement FR-025: The Invite Email Is Sent Within 60
- [ ] 6.2 Implement FR-026: Do Not Send More Than 100 Invites
- [ ] 6.3 Implement FR-027: All Invite Actions
- [ ] 6.4 Implement FR-028: The Members Page Is Accessible
- [ ] 6.5 Add tests for every scenario in `specs/non-functional/spec.md`
<!-- spec-bridge:end id=tasks-non-functional -->

<!-- spec-bridge:begin id=tasks-verify -->
## 7. Verify success criteria
- [ ] 7.1 SC-001: Share of new workspaces with 2+ active members within 14 days: from 41% to 60%.
- [ ] 7.2 SC-002: "How do I add my team?" support tickets: down 50% within one quarter of launch.
- [ ] 7.3 SC-003: Invite acceptance rate of at least 55% within 7 days of sending.
- [ ] 7.4 SC-004: Improve team satisfaction with collaboration. (not measurable yet)
<!-- spec-bridge:end id=tasks-verify -->
