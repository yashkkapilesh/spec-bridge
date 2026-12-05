import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileText } from '../src/generate.js';
import { earsWithFindings } from '../src/mcp.js';
import { RULES } from '../src/rules/index.js';

const rulesOf = (/** @type {string} */ t) => earsWithFindings(t).findings.map((f) => f.rule);

test('vague-term: flags unquantified adjectives, accepts thresholds', () => {
  assert.deepEqual(rulesOf('The invite page should load quickly'), ['vague-term']);
  assert.deepEqual(rulesOf('The invite page should load within 2 seconds at p95'), []);
  assert.deepEqual(rulesOf('The flow must be intuitive (under 3 clicks)'), ['vague-term'], 'always-vague words are flagged even with numbers');
});

test('tbd: placeholders and trailing questions', () => {
  assert.deepEqual(rulesOf('Retention period: TBD'), ['tbd']);
  assert.deepEqual(rulesOf('Max file size is to be confirmed with legal'), ['tbd']);
  assert.deepEqual(rulesOf('Should guests see comments?'), ['tbd']);
});

test('missing-actor: passive permissions and actor-less ability', () => {
  assert.deepEqual(rulesOf('Invites can be revoked'), ['missing-actor']);
  assert.deepEqual(rulesOf('Invites can be revoked by workspace admins'), []);
  assert.deepEqual(rulesOf('It should be possible to export members'), ['missing-actor']);
});

test('missing-trigger: reminders / notifications without timing', () => {
  assert.deepEqual(rulesOf('Send reminder emails to pending invitees'), ['missing-trigger']);
  assert.deepEqual(rulesOf('Send reminder emails to pending invitees 3 days after the invite is sent'), []);
  assert.deepEqual(rulesOf('Users can configure notification preferences'), []);
});

const doc = (/** @type {string} */ body) => compileText(`# Feature\n\n${body}`, 'prd.md');

test('conflicting-statements: numbers, polarity and non-goals', () => {
  const m = doc('## Requirements\n\n- Invite links must expire after 7 days.\n- Resent invite links expire after 14 days.\n\n## Non-goals\n\n- SSO login.\n\n## More requirements\n\n- Admins can enforce SSO for invitees.\n');
  const conflicts = m.findings.filter((f) => f.rule === 'conflicting-statements');
  assert.equal(conflicts.length, 2);
  assert.match(conflicts[0].message, /7 days vs 14 days/);
  assert.deepEqual(conflicts[0].related, ['FR-001']);
  assert.equal(m.requirements[0].status, 'blocked', 'both sides of a conflict are blocked');
  assert.match(conflicts[1].message, /non-goal/);
});

test('undefined-entity: Title Case terms missing from the glossary', () => {
  const m = doc('## Requirements\n\n- Pending invites count toward the Seat Limit.\n- Admins see the Members Page.\n\n## Glossary\n\n- **Members page**: settings page.\n');
  const ents = m.findings.filter((f) => f.rule === 'undefined-entity');
  assert.deepEqual(ents.map((f) => f.excerpt), ['Seat Limit']);
});

test('open-question: linked questions block the related requirement; unlinked ones warn', () => {
  const m = doc('## Requirements\n\n- Send reminder emails to pending invitees after 3 days.\n- Admins can export members as CSV.\n\n## Open questions\n\n- How many reminder emails should pending invitees get?\n- What is our launch date?\n');
  const q = m.findings.filter((f) => f.rule === 'open-question');
  assert.equal(q.length, 2);
  assert.equal(q[0].itemId, 'FR-001');
  assert.equal(q[0].severity, 'blocker');
  assert.equal(q[1].severity, 'warning');
});

test('unmeasurable-success-criterion and no-acceptance-criteria (--strict)', () => {
  const m = compileText('# F\n\n## Requirements\n\n- Admins can export members as CSV.\n\n## Success metrics\n\n- Improve satisfaction.\n- 30% of admins export within 30 days.\n', 'prd.md', { strict: true });
  assert.deepEqual(m.successCriteria.map((s) => s.status), ['blocked', 'ready']);
  const noac = m.findings.filter((f) => f.rule === 'no-acceptance-criteria');
  assert.equal(noac[0].severity, 'blocker');
});

test('config: severity overrides and ignored terms', () => {
  const m = compileText('# F\n\n## Requirements\n\n- The page should load quickly.\n- Invites can be revoked.\n', 'prd.md', { config: { ignoreTerms: ['quickly'], severity: { 'missing-actor': 'warning' } } });
  assert.equal(m.summary.blockers, 0);
  assert.equal(m.findings.find((f) => f.rule === 'missing-actor')?.severity, 'warning');
});

test('every rule is documented with id, title, severity and scope', () => {
  for (const r of RULES) {
    assert.match(r.id, /^[a-z-]+$/);
    assert.ok(r.title && r.description);
    assert.ok(['blocker', 'warning'].includes(r.severity));
    assert.ok(['requirement', 'story', 'metric', 'document'].includes(r.scope));
  }
});
