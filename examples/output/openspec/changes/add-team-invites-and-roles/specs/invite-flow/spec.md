# Delta for Invite Flow

## ADDED Requirements

<!-- spec-bridge:begin id=FR-001 -->
### Requirement: Invite Teammates
THE SYSTEM SHALL allow admins to invite teammates by entering one or more email addresses (max 20 per batch).

*Trace*: FR-001 · PRD line 61 · "Admins can invite teammates by entering one or more email addresses (max 20 per batch)."

#### Scenario: Invite Teammates
- **WHEN** admins invite teammates by entering one or more email addresses (max 20 per batch)
- **THEN** the system permits the action

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-001 -->

<!-- spec-bridge:begin id=FR-002 -->
### Requirement: Choose the Role
THE SYSTEM SHALL allow admins to choose the role (Admin, Editor or Viewer) for each invite before sending and ensure that default role is Editor.

*Trace*: FR-002 · PRD line 62 · "Admins can choose the role (Admin, Editor or Viewer) for each invite before sending. Default role is Editor."

#### Scenario: Choose the Role
- **WHEN** admins choose the role (Admin, Editor or Viewer) for each invite before sending
- **THEN** default role is Editor

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-002 -->

<!-- spec-bridge:begin id=FR-003 -->
### Requirement: Validate Email Addresses Before Sending
THE SYSTEM SHALL validate email addresses before sending and highlight invalid ones inline.

*Trace*: FR-003 · PRD line 63 · "The system must validate email addresses before sending and highlight invalid ones inline."

#### Scenario: Validate Email Addresses Before Sending
- **WHEN** the behaviour is exercised
- **THEN** the system validates email addresses before sending and highlight invalid ones inline

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-003 -->

<!-- spec-bridge:begin id=FR-004 -->
### Requirement: The Invitee Receives an Email
WHEN an invite is sent, THE SYSTEM SHALL ensure that the invitee receives an email containing a unique invite link.

*Trace*: FR-004 · PRD line 64 · "When an invite is sent, the invitee receives an email containing a unique invite link."

#### Scenario: The Invitee Receives an Email
- **WHEN** an invite is sent
- **THEN** the invitee receives an email containing a unique invite link

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-004 -->

<!-- spec-bridge:begin id=FR-005 -->
### Requirement: Invite Links Expire After 7 Days
THE SYSTEM SHALL ensure that invite links expire after 7 days.

> **Blocked**: [NEEDS CLARIFICATION: conflicts with FR-005 (7 days vs 14 days) - which is correct?]

*Trace*: FR-005 · PRD line 65 · "Invite links must expire after 7 days."

#### Scenario: Invite Links Expire After 7 Days
- **WHEN** the behaviour is exercised
- **THEN** invite links expire after 7 days

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-005 -->

<!-- spec-bridge:begin id=FR-006 -->
### Requirement: The Invitee Sees an Expiry Page
IF an invite link has expired, THEN THE SYSTEM SHALL ensure that the invitee sees an expiry page with a "Request a new invite" button.

*Trace*: FR-006 · PRD line 66 · "If an invite link has expired, the invitee sees an expiry page with a "Request a new invite" button."

#### Scenario: I Open the Link
- **GIVEN** the invite has expired
- **WHEN** I open the link
- **THEN** I see an "invite expired" page with a button to request a new invite
<!-- spec-bridge:end id=FR-006 -->

<!-- spec-bridge:begin id=FR-007 -->
### Requirement: Add Them to the Workspace
WHEN an invitee accepts an invite, THE SYSTEM SHALL add them to the workspace with the selected role.

*Trace*: FR-007 · PRD line 67 · "When an invitee accepts an invite, the system adds them to the workspace with the selected role."

#### Scenario: Add Them to the Workspace
- **WHEN** an invitee accepts an invite
- **THEN** the system adds them to the workspace with the selected role

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-007 -->

<!-- spec-bridge:begin id=FR-008 -->
### Requirement: Sign Up
THE SYSTEM SHALL allow invitees without an account to sign up from the invite link without re-entering their email.

*Trace*: FR-008 · PRD line 68 · "Invitees without an account must be able to sign up from the invite link without re-entering their email."

#### Scenario: I Open a Valid Invite Link
- **GIVEN** I have no account
- **WHEN** I open a valid invite link
- **THEN** I can sign up and land in the workspace with the invited role
<!-- spec-bridge:end id=FR-008 -->

<!-- spec-bridge:begin id=FR-009 -->
### Requirement: The Invite Flow Is Intuitive
THE SYSTEM SHALL ensure that the invite flow is intuitive and fast.

> **Blocked**: [NEEDS CLARIFICATION: "intuitive", "fast" is not measurable - specify a threshold or observable behaviour]

*Trace*: FR-009 · PRD line 69 · "The invite flow should be intuitive and fast."

#### Scenario: The Invite Flow Is Intuitive
- **WHEN** the behaviour is exercised
- **THEN** the invite flow is intuitive and fast

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-009 -->

<!-- spec-bridge:begin id=FR-010 -->
### Requirement: Send Reminder Emails to Pending Invitees
THE SYSTEM SHALL send reminder emails to pending invitees.

> **Blocked**: [NEEDS CLARIFICATION: when does "reminder" happen? - trigger/schedule not specified] [NEEDS CLARIFICATION: open question: Should reminder emails be sent once or twice, and on which days?]

*Trace*: FR-010 · PRD line 70 · "Send reminder emails to pending invitees."

#### Scenario: Send Reminder Emails to Pending Invitees
- **WHEN** the behaviour is exercised
- **THEN** the system sends reminder emails to pending invitees

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-010 -->
