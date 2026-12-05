import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toEars, conjugate, parseGwt, buildScenarios, requirementName, splitCondition } from '../src/ears.js';

test('ubiquitous: actor capability becomes "allow <actor> to"', () => {
  const e = toEars('Admins can invite teammates by email');
  assert.equal(e.pattern, 'ubiquitous');
  assert.equal(e.ears, 'THE SYSTEM SHALL allow admins to invite teammates by email.');
  assert.equal(e.actor, 'admins');
});

test('event-driven: leading and trailing WHEN clauses', () => {
  assert.equal(toEars('When an invite is accepted, notify the admin.').ears, 'WHEN an invite is accepted, THE SYSTEM SHALL notify the admin.');
  const t = toEars('Notify the admin when an invite is accepted');
  assert.equal(t.pattern, 'event');
  assert.equal(t.ears, 'WHEN an invite is accepted, THE SYSTEM SHALL notify the admin.');
});

test('state-driven WHILE, unwanted IF/THEN, optional WHERE', () => {
  assert.equal(toEars('While the device is offline, the app must queue edits locally').ears, 'WHILE the device is offline, THE SYSTEM SHALL queue edits locally.');
  const u = toEars('If the invite email bounces, show an error to the admin');
  assert.equal(u.pattern, 'unwanted');
  assert.equal(u.ears, 'IF the invite email bounces, THEN THE SYSTEM SHALL show an error to the admin.');
  const o = toEars('Where SSO is enabled, invitees must sign in with SSO');
  assert.equal(o.pattern, 'optional');
  assert.match(o.ears, /^WHERE SSO is enabled, THE SYSTEM SHALL require invitees to sign in with SSO\.$/);
});

test('complex: WHILE + WHEN', () => {
  const e = toEars('While offline, when the user edits a card, the app must save the edit locally');
  assert.equal(e.pattern, 'complex');
  assert.equal(e.ears, 'WHILE offline, WHEN the user edits a card, THE SYSTEM SHALL save the edit locally.');
});

test('already-EARS input is kept and classified', () => {
  const e = toEars('WHEN a user clicks Save, THE SYSTEM SHALL persist the draft.');
  assert.equal(e.pattern, 'event');
  assert.equal(e.ears, 'WHEN a user clicks Save, THE SYSTEM SHALL persist the draft.');
});

test('subject agreement, negation and compound clauses', () => {
  assert.equal(toEars('The invite must expire after 7 days').response, 'ensure that the invite expires after 7 days');
  assert.equal(toEars('Invite links must expire after 7 days').response, 'ensure that invite links expire after 7 days');
  assert.equal(toEars('Guests cannot view billing information').response, 'not allow guests to view billing information');
  assert.equal(
    toEars('Editors can create and edit boards but cannot manage members or billing').response,
    'allow editors to create and edit boards and not allow editors to manage members or billing',
  );
  assert.equal(toEars('Bulk invite via CSV upload').response, 'provide bulk invite via CSV upload');
  assert.equal(toEars('It should be possible to export the member list').response, 'allow users to export the member list');
});

test('deterministic: same input, same output', () => {
  const a = toEars('Send reminder emails to pending invitees 3 days after the invite is sent');
  const b = toEars('Send reminder emails to pending invitees 3 days after the invite is sent');
  assert.deepEqual(a, b);
});

test('conjugate handles irregulars and endings', () => {
  assert.equal(conjugate('be'), 'is');
  assert.equal(conjugate('match'), 'matches');
  assert.equal(conjugate('carry'), 'carries');
  assert.equal(conjugate('expire'), 'expires');
  assert.equal(conjugate('expire', true), 'expire');
});

test('splitCondition finds no condition in plain statements', () => {
  assert.equal(splitCondition('Admins see a list of pending invites').pattern, 'ubiquitous');
});

test('parseGwt and scenarios', () => {
  assert.deepEqual(parseGwt('Given I am an admin, when I click Send, then invites go out'), { given: 'I am an admin', when: 'I click Send', then: 'invites go out' });
  assert.equal(parseGwt('Invites go out'), null);
  const e = toEars('When an invite is revoked, the link must stop working');
  const derived = buildScenarios(e, []);
  assert.equal(derived.length, 1);
  assert.equal(derived[0].derived, true);
  assert.equal(derived[0].when, 'an invite is revoked');
  const given = buildScenarios(e, [{ text: 'Given a revoked invite, when the link is opened, then a 410 page is shown', line: 3 }]);
  assert.equal(given[0].derived, false);
  assert.equal(given[0].then, 'a 410 page is shown');
});

test('requirement names are short and clause-trimmed', () => {
  assert.equal(requirementName('allow admins to resend a pending invite and ensure that resending resets the window'), 'Resend a Pending Invite');
  assert.equal(requirementName('not allow guests to view billing information'), 'Guests Cannot View Billing Information');
});
