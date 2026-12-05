import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileText } from '../src/generate.js';
import { assignIds, headline } from '../src/model.js';
import { hash } from '../src/util.js';
import { EXAMPLE, read } from './helpers.js';

test('example PRD headline and summary are stable', () => {
  const m = compileText(read(EXAMPLE), 'prd-team-invites.md');
  assert.equal(headline(m), 'PRD → 18 agent-ready requirements, 12 blockers');
  assert.equal(m.summary.requirements, 28);
  assert.equal(m.summary.stories, 4);
  assert.deepEqual(Object.keys(m.summary.byRule).sort(), ['conflicting-statements', 'missing-actor', 'missing-trigger', 'open-question', 'tbd', 'undefined-entity', 'unmeasurable-success-criterion', 'vague-term']);
  assert.ok(m.requirements.every((r) => /SHALL/.test(r.ears.ears)));
  assert.ok(m.requirements.every((r) => r.scenarios.length >= 1), 'every requirement has at least one scenario');
});

test('stories: P0 in the PRD maps to Spec Kit P1 and requirements are linked', () => {
  const m = compileText(read(EXAMPLE), 'prd-team-invites.md');
  assert.deepEqual(m.stories.map((s) => s.priority), ['P1', 'P1', 'P2', 'P2']);
  assert.ok(m.stories[0].requirementIds.includes('FR-001'));
  assert.ok(m.requirements.find((r) => r.id === 'FR-001')?.storyIds.includes('US1'));
});

test('assignIds keeps IDs stable when a requirement is inserted in the middle', () => {
  const before = [{ text: 'Admins can invite by email' }, { text: 'Invite links expire after 7 days' }, { text: 'Admins can revoke invites' }];
  const ids1 = assignIds(before, [], (n) => `FR-${String(n).padStart(3, '0')}`);
  assert.deepEqual(ids1, ['FR-001', 'FR-002', 'FR-003']);
  const prior = before.map((b, i) => ({ id: ids1[i], text: b.text, hash: hash(b.text.toLowerCase()) }));
  const after = [{ text: 'Admins can invite by email' }, { text: 'Admins can copy an invite link' }, { text: 'Invite links expire after 14 days' }, { text: 'Admins can revoke invites' }];
  const ids2 = assignIds(after, prior, (n) => `FR-${String(n).padStart(3, '0')}`);
  assert.deepEqual(ids2, ['FR-001', 'FR-004', 'FR-002', 'FR-003'], 'edited requirement keeps its ID, new one gets the next free ID');
});

test('explicit FR ids in the PRD win', () => {
  const ids = assignIds([{ text: 'a', explicitId: 'FR-010' }, { text: 'b' }], [], (n) => `FR-${String(n).padStart(3, '0')}`);
  assert.deepEqual(ids, ['FR-010', 'FR-011']);
});
