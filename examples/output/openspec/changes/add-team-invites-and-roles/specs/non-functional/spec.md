# Delta for Non Functional

## ADDED Requirements

<!-- spec-bridge:begin id=FR-025 -->
### Requirement: The Invite Email Is Sent Within 60
THE SYSTEM SHALL ensure that the invite email is sent within 60 seconds of the admin clicking Send.

*Trace*: FR-025 · PRD line 97 · "The invite email must be sent within 60 seconds of the admin clicking Send."

#### Scenario: I Enter Up to 20 Valid Email
- **GIVEN** I am a workspace admin
- **WHEN** I enter up to 20 valid email addresses and click Send
- **THEN** each address receives an invite email within 1 minute
<!-- spec-bridge:end id=FR-025 -->

<!-- spec-bridge:begin id=FR-026 -->
### Requirement: Do Not Send More Than 100 Invites
THE SYSTEM SHALL not send more than 100 invites per workspace per day.

*Trace*: FR-026 · PRD line 98 · "The system must not send more than 100 invites per workspace per day."

#### Scenario: Do Not Send More Than 100 Invites
- **WHEN** the behaviour is exercised
- **THEN** the system does not send more than 100 invites per workspace per day

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-026 -->

<!-- spec-bridge:begin id=FR-027 -->
### Requirement: All Invite Actions
THE SYSTEM SHALL ensure that all invite actions (sent, resent, revoked, accepted, role changed) are recorded in the audit log with actor and timestamp.

*Trace*: FR-027 · PRD line 99 · "All invite actions (sent, resent, revoked, accepted, role changed) must be recorded in the audit log with actor and timestamp."

#### Scenario: All Invite Actions
- **WHEN** the behaviour is exercised
- **THEN** all invite actions (sent, resent, revoked, accepted, role changed) are recorded in the audit log with actor and timestamp

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-027 -->

<!-- spec-bridge:begin id=FR-028 -->
### Requirement: The Members Page Is Accessible
THE SYSTEM SHALL ensure that the members page is accessible (WCAG 2.2 AA).

*Trace*: FR-028 · PRD line 100 · "The members page must be accessible (WCAG 2.2 AA)."

#### Scenario: The Members Page Is Accessible
- **WHEN** the behaviour is exercised
- **THEN** the members page is accessible (WCAG 2.2 AA)

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-028 -->
