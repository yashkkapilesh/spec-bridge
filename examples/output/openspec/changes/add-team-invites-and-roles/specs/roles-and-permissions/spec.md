# Delta for Roles and Permissions

## ADDED Requirements

<!-- spec-bridge:begin id=FR-016 -->
### Requirement: Viewers Cannot Create
THE SYSTEM SHALL not allow viewers to create, edit or delete boards.

*Trace*: FR-016 · PRD line 82 · "Viewers cannot create, edit or delete boards."

#### Scenario: Viewers Cannot Create
- **WHEN** the behaviour is exercised
- **THEN** the system does not allow viewers to create, edit or delete boards

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-016 -->

<!-- spec-bridge:begin id=FR-017 -->
### Requirement: Create
THE SYSTEM SHALL allow editors to create and edit boards and not allow editors to manage members or billing.

*Trace*: FR-017 · PRD line 83 · "Editors can create and edit boards but cannot manage members or billing."

#### Scenario: Create
- **WHEN** editors create and edit boards and not allow editors to manage members or billing
- **THEN** the system permits the action

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-017 -->

<!-- spec-bridge:begin id=FR-018 -->
### Requirement: Change Any Member's Role
THE SYSTEM SHALL allow admins to change any member's role from the Members page.

*Trace*: FR-018 · PRD line 84 · "Admins can change any member's role from the Members page."

#### Scenario: Change Any Member's Role
- **WHEN** admins change any member's role from the Members page
- **THEN** the system permits the action

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-018 -->

<!-- spec-bridge:begin id=FR-019 -->
### Requirement: A Workspace Always Has at Least One
THE SYSTEM SHALL ensure that a workspace always has at least one Admin and not allow the last Admin to be demoted or removed.

> **Blocked**: [NEEDS CLARIFICATION: open question: What happens to an invite if the inviting admin is removed from the workspace?]

*Trace*: FR-019 · PRD line 85 · "A workspace must always have at least one Admin; the last Admin cannot be demoted or removed."

#### Scenario: A Workspace Always Has at Least One
- **WHEN** the behaviour is exercised
- **THEN** a workspace always has at least one Admin and not allow the last Admin to be demoted or removed

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-019 -->

<!-- spec-bridge:begin id=FR-020 -->
### Requirement: The Members Page Shows a Pending State
WHILE a member's role change is being saved, THE SYSTEM SHALL ensure that the Members page shows a pending state for that row.

*Trace*: FR-020 · PRD line 86 · "While a member's role change is being saved, the Members page must show a pending state for that row."

#### Scenario: The Members Page Shows a Pending State
- **WHEN** a member's role change is being saved
- **THEN** the Members page shows a pending state for that row

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-020 -->

<!-- spec-bridge:begin id=FR-021 -->
### Requirement: Require That Invitees Use an Email Address
WHERE the workspace is on the Enterprise plan, THE SYSTEM SHALL allow admins to require that invitees use an email address from an approved domain.

*Trace*: FR-021 · PRD line 87 · "Where the workspace is on the Enterprise plan, admins can require that invitees use an email address from an approved domain."

#### Scenario: Require That Invitees Use an Email Address
- **WHEN** the workspace is on the Enterprise plan
- **THEN** the system allows admins to require that invitees use an email address from an approved domain

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-021 -->

<!-- spec-bridge:begin id=FR-022 -->
### Requirement: Sign in Invitees
THE SYSTEM SHALL allow admins to sign in invitees with SSO.

> **Blocked**: [NEEDS CLARIFICATION: contradicts non-goal "SSO / SCIM provisioning (tracked separately for the Enterpri" (line 20) - in or out of scope?]

*Trace*: FR-022 · PRD line 88 · "Admins should be able to sign in invitees with SSO."

#### Scenario: Sign in Invitees
- **WHEN** admins sign in invitees with SSO
- **THEN** the system permits the action

*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*
<!-- spec-bridge:end id=FR-022 -->
