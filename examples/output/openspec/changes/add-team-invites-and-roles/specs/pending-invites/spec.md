# Delta for Pending Invites

## ADDED Requirements

<!-- spec-bridge:begin id=FR-011 -->
### Requirement: See a List of Pending Invites
THE SYSTEM SHALL allow admins to see a list of pending invites showing email, role, invited by, and sent date.

*Trace*: FR-011 · PRD line 74 · "Admins see a list of pending invites showing email, role, invited by, and sent date."

#### Scenario: See a List of Pending Invites
- **WHEN** admins see a list of pending invites showing email, role, invited by, and sent date
- **THEN** the system permits the action

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-011 -->

<!-- spec-bridge:begin id=FR-012 -->
### Requirement: Resend a Pending Invite
THE SYSTEM SHALL allow admins to resend a pending invite and ensure that resending resets the 14 days expiry window.

> **Blocked**: [NEEDS CLARIFICATION: conflicts with FR-005 (7 days vs 14 days) - which is correct?]

*Trace*: FR-012 · PRD line 75 · "Admins can resend a pending invite; resending resets the 14 days expiry window."

#### Scenario: Resend a Pending Invite
- **WHEN** admins resend a pending invite
- **THEN** resending resets the 14 days expiry window

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-012 -->

<!-- spec-bridge:begin id=FR-013 -->
### Requirement: Invites Can Be Revoked
THE SYSTEM SHALL ensure that invites can be revoked.

> **Blocked**: [NEEDS CLARIFICATION: who can revoke? - permission not specified]

*Trace*: FR-013 · PRD line 76 · "Invites can be revoked."

#### Scenario: Invites Can Be Revoked
- **WHEN** the behaviour is exercised
- **THEN** invites can be revoked

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-013 -->

<!-- spec-bridge:begin id=FR-014 -->
### Requirement: The Invite Link Stops Working Immediately
WHEN an invite is revoked, THE SYSTEM SHALL ensure that the invite link stops working immediately.

> **Blocked**: [NEEDS CLARIFICATION: "immediately" is not measurable - specify a threshold or observable behaviour]

*Trace*: FR-014 · PRD line 77 · "When an invite is revoked, the invite link must stop working immediately."

#### Scenario: The Invite Link Stops Working Immediately
- **WHEN** an invite is revoked
- **THEN** the invite link stops working immediately

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-014 -->

<!-- spec-bridge:begin id=FR-015 -->
### Requirement: Pending Invites Count Toward the Seat Limit
THE SYSTEM SHALL ensure that pending invites count toward the Seat Limit.

> **Blocked**: [NEEDS CLARIFICATION: "Seat Limit" is not defined - what is it?] [NEEDS CLARIFICATION: open question: Do invited Viewers count toward billed seats?]

*Trace*: FR-015 · PRD line 78 · "Pending invites count toward the Seat Limit."

#### Scenario: Pending Invites Count Toward the Seat Limit
- **WHEN** the behaviour is exercised
- **THEN** pending invites count toward the Seat Limit

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-015 -->
