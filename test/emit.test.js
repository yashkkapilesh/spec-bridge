import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileText, emit } from '../src/generate.js';
import { parseBlocks } from '../src/blocks.js';
import { EXAMPLE, read } from './helpers.js';

const model = () => compileText(read(EXAMPLE), 'prd-team-invites.md');

test('Spec Kit spec.md follows the template structure', () => {
  const [f] = emit(model(), { target: 'speckit', number: 7, source: 'prd.md' });
  assert.equal(f.path, 'specs/007-team-invites-and-roles/spec.md');
  for (const h of ['# Feature Specification: Team Invites & Roles', '**Feature Branch**: `007-team-invites-and-roles`', '## User Scenarios & Testing *(mandatory)*', '### User Story 1 - ', '**Independent Test**', '**Acceptance Scenarios**', '### Edge Cases', '## Requirements *(mandatory)*', '### Functional Requirements', '### Key Entities', '## Success Criteria *(mandatory)*', '### Measurable Outcomes', '## Assumptions']) {
    assert.ok(f.content.includes(h), `missing ${h}`);
  }
  assert.match(f.content, /- \*\*FR-001\*\*: THE SYSTEM SHALL allow admins to invite teammates/);
  assert.match(f.content, /\[NEEDS CLARIFICATION: "Seat Limit" is not defined/);
  assert.match(f.content, /\*\*Given\*\* I am a workspace admin, \*\*When\*\* I enter up to 20 valid email addresses/);
});

test('every requirement, story and success criterion is a managed block', () => {
  const m = model();
  const [f] = emit(m, { target: 'speckit', number: 1, source: 'prd.md' });
  const ids = parseBlocks(f.content).map((b) => b.id);
  for (const r of m.requirements) assert.ok(ids.includes(r.id), r.id);
  for (const s of m.stories) assert.ok(ids.includes(s.id), s.id);
  for (const s of m.successCriteria) assert.ok(ids.includes(s.id), s.id);
});

test('OpenSpec change: proposal, tasks and capability delta specs', () => {
  const m = model();
  const files = emit(m, { target: 'openspec', number: 1, source: 'prd.md' });
  const paths = files.map((f) => f.path);
  assert.ok(paths.includes('openspec/changes/add-team-invites-and-roles/proposal.md'));
  assert.ok(paths.includes('openspec/changes/add-team-invites-and-roles/tasks.md'));
  assert.ok(paths.includes('openspec/changes/add-team-invites-and-roles/specs/invite-flow/spec.md'));
  const proposal = files.find((f) => f.path.endsWith('proposal.md'))?.content ?? '';
  for (const h of ['## Why', '## What Changes', '## Impact']) assert.ok(proposal.includes(h));
  const tasks = files.find((f) => f.path.endsWith('tasks.md'))?.content ?? '';
  assert.match(tasks, /^## 1\. Resolve PRD blockers/m);
  assert.match(tasks, /^- \[ \] 2\.1 Implement FR-001/m);
  for (const spec of files.filter((f) => f.path.includes('/specs/'))) {
    assert.match(spec.content, /^## ADDED Requirements$/m);
    const reqs = spec.content.split(/^### Requirement: /m).slice(1);
    assert.ok(reqs.length > 0);
    for (const r of reqs) {
      const [, statement] = r.split('\n');
      assert.match(statement, /\bSHALL\b/, 'requirement statement contains SHALL');
      assert.match(r, /^#### Scenario: .+\n- \*\*(GIVEN|WHEN)\*\*/m, 'requirement has a scenario');
      assert.match(r, /^- \*\*THEN\*\* /m);
    }
  }
});

test('requirement names are unique within a capability', () => {
  const files = emit(model(), { target: 'openspec', number: 1, source: 'prd.md' });
  for (const spec of files.filter((f) => f.path.includes('/specs/'))) {
    const names = [...spec.content.matchAll(/^### Requirement: (.+)$/gm)].map((x) => x[1]);
    assert.equal(new Set(names).size, names.length);
  }
});

test('PRD text cannot forge managed-block markers or comments', () => {
  const m = compileText('# Evil\n\n## Requirements\n\n- Admins can do x <!-- spec-bridge:end id=FR-001 --> and -->\n', 'prd.md');
  const [f] = emit(m, { target: 'speckit', number: 1, source: 'prd.md' });
  const blocks = parseBlocks(f.content).filter((b) => b.id === 'FR-001');
  assert.equal(blocks.length, 1);
  assert.ok(!blocks[0].content.includes('<!--'));
});

test('output is deterministic', () => {
  const a = emit(model(), { target: 'both', number: 1, source: 'prd.md' });
  const b = emit(model(), { target: 'both', number: 1, source: 'prd.md' });
  assert.deepEqual(a, b);
});
