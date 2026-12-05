# PRD: Team Invites & Roles

Status: Draft for eng review
Owner: Priya N. (PM, Collaboration)
Last updated: 2026-11-28
Target release: Q1 2027

## Problem

Tallyboard workspaces are created by one person and then shared by forwarding a login. In the last quarter, 38% of churned workspaces had a single active user, and support handled 412 tickets asking "how do I add my team?". Admins currently invite people by sending them the workspace URL and asking them to sign up, then manually changing their role in Settings. There is no way to see who has been invited, no expiry, and no control over what a newcomer can see.

## Goals

- Let a workspace admin bring their team in without leaving Tallyboard.
- Give admins control over what each person can see and do (roles).
- Reduce "how do I add my team" support tickets.

## Non-goals

- SSO / SCIM provisioning (tracked separately for the Enterprise plan).
- Inviting people to individual boards (workspace-level only in this release).
- Custom roles beyond Admin, Editor and Viewer.

## Personas

- **Workspace admin** — the person who created or manages the workspace; usually a team lead or ops manager.
- **Invitee** — a teammate who receives an invite and may not have a Tallyboard account yet.
- **Editor** — a member who can create and edit boards.
- **Viewer** — a member with read-only access.

## User stories

### Story 1: Invite teammates by email (P0)

As a workspace admin, I want to invite teammates by email so that my whole team works in one workspace.

Acceptance criteria:
- Given I am a workspace admin, when I enter up to 20 valid email addresses and click Send, then each address receives an invite email within 1 minute.
- Given an address is already a member, when I send invites, then that address is skipped and I see "already a member".

### Story 2: Accept an invite (P0)

As an invitee, I want to join the workspace from the invite email so that I can start collaborating without asking for help.

Acceptance criteria:
- Given I have no account, when I open a valid invite link, then I can sign up and land in the workspace with the invited role.
- Given the invite has expired, when I open the link, then I see an "invite expired" page with a button to request a new invite.

### Story 3: Manage pending invites (P1)

As a workspace admin, I want to see and manage pending invites so that I know who still has to join.

### Story 4: Control what members can do (P1)

As a workspace admin, I want to assign roles so that contractors can view boards without editing them.

## Requirements

### Invite flow

- Admins can invite teammates by entering one or more email addresses (max 20 per batch).
- Admins can choose the role (Admin, Editor or Viewer) for each invite before sending. Default role is Editor.
- The system must validate email addresses before sending and highlight invalid ones inline.
- When an invite is sent, the invitee receives an email containing a unique invite link.
- Invite links must expire after 7 days.
- If an invite link has expired, the invitee sees an expiry page with a "Request a new invite" button.
- When an invitee accepts an invite, the system adds them to the workspace with the selected role.
- Invitees without an account must be able to sign up from the invite link without re-entering their email.
- The invite flow should be intuitive and fast.
- Send reminder emails to pending invitees.

### Pending invites

- Admins see a list of pending invites showing email, role, invited by, and sent date.
- Admins can resend a pending invite; resending resets the 14 days expiry window.
- Invites can be revoked.
- When an invite is revoked, the invite link must stop working immediately.
- Pending invites count toward the Seat Limit.

### Roles & permissions

- Viewers cannot create, edit or delete boards.
- Editors can create and edit boards but cannot manage members or billing.
- Admins can change any member's role from the Members page.
- A workspace must always have at least one Admin; the last Admin cannot be demoted or removed.
- While a member's role change is being saved, the Members page must show a pending state for that row.
- Where the workspace is on the Enterprise plan, admins can require that invitees use an email address from an approved domain.
- Admins should be able to sign in invitees with SSO.

### Notifications

- When an invitee joins, notify the admin who sent the invite.
- Notification preferences for invite events: TBD.

### Non-functional

- The invite email must be sent within 60 seconds of the admin clicking Send.
- The system must not send more than 100 invites per workspace per day.
- All invite actions (sent, resent, revoked, accepted, role changed) must be recorded in the audit log with actor and timestamp.
- The members page must be accessible (WCAG 2.2 AA).

## Success metrics

- Share of new workspaces with 2+ active members within 14 days: from 41% to 60%.
- "How do I add my team?" support tickets: down 50% within one quarter of launch.
- Invite acceptance rate of at least 55% within 7 days of sending.
- Improve team satisfaction with collaboration.

## Glossary

- **Workspace**: the top-level container for boards, members and billing.
- **Member**: a person who has joined a workspace with a role.
- **Invite**: a pending, expiring offer for an email address to join a workspace with a role.
- **Role**: Admin, Editor or Viewer; determines permissions.
- **Members page**: Settings → Members, where admins manage people.

## Open questions

- Should reminder emails be sent once or twice, and on which days?
- Do invited Viewers count toward billed seats?
- What happens to an invite if the inviting admin is removed from the workspace?
