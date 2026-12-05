import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { main } from '../src/cli.js';
import { sync, readLock, writeLock, safeJoin } from '../src/sync.js';
import { tmpProject, read, io } from './helpers.js';

const SPEC = 'specs/001-team-invites-and-roles/spec.md';
const OS_FLOW = 'openspec/changes/add-team-invites-and-roles/specs/invite-flow/spec.md';

async function setup() {
  const dir = tmpProject();
  const c = io(dir);
  assert.equal(await main(['convert', 'prd.md', '--target', 'both'], c.opts), 0);
  return dir;
}
const edit = (/** @type {string} */ p, /** @type {(s:string)=>string} */ fn) => writeFileSync(p, fn(read(p)));

test('no drift right after convert', async () => {
  const dir = await setup();
  const r = sync(dir);
  assert.equal(r.rows.length, 0);
  assert.equal(r.prdChanges.length, 0);
  assert.ok(r.inSync > 50);
});

test('PRD edit is detected and --write regenerates only that block', async () => {
  const dir = await setup();
  edit(join(dir, 'prd.md'), (s) => s.replace('validate email addresses before sending', 'validate email addresses (RFC 5322) before sending'));
  const dry = sync(dir);
  assert.deepEqual(dry.prdChanges.map((c) => `${c.id}:${c.change}`), ['FR-003:modified']);
  const row = dry.rows.find((x) => x.id === 'FR-003' && x.file === SPEC);
  assert.equal(row?.prd, 'changed');
  assert.equal(row?.spec, 'unchanged');
  assert.equal(row?.action, 'update');
  assert.ok(!read(join(dir, SPEC)).includes('RFC 5322'), 'dry run does not write');
  const w = sync(dir, { write: true });
  assert.ok(w.written.includes(SPEC));
  assert.ok(read(join(dir, SPEC)).includes('RFC 5322'));
  assert.ok(read(join(dir, OS_FLOW)).includes('RFC 5322'));
  assert.equal(sync(dir).rows.length, 0, 'in sync after write');
});

test('spec-side manual edits inside a block are reported and kept; edits outside blocks are untouched', async () => {
  const dir = await setup();
  edit(join(dir, SPEC), (s) => s.replace('highlight invalid ones inline.', 'highlight invalid ones inline (dev note).') + '\nHand-written section outside blocks.\n');
  edit(join(dir, 'prd.md'), (s) => s.replace('Default role is Editor.', 'Default role is Viewer.'));
  const r = sync(dir, { write: true });
  const kept = r.rows.find((x) => x.id === 'FR-003' && x.file === SPEC);
  assert.equal(kept?.spec, 'edited');
  assert.equal(kept?.action, 'keep-spec');
  const out = read(join(dir, SPEC));
  assert.ok(out.includes('(dev note)'), 'manual edit inside block kept');
  assert.ok(out.includes('Hand-written section outside blocks.'), 'content outside blocks preserved');
  assert.ok(out.includes('Default role is Viewer'), 'PRD change applied');
  const again = sync(dir);
  assert.deepEqual(again.rows.map((x) => `${x.id}:${x.action}`), ['FR-003:keep-spec'], 'spec edit keeps being reported until back-ported');
});

test('both sides changed = conflict; not overwritten unless --prefer prd', async () => {
  const dir = await setup();
  edit(join(dir, SPEC), (s) => s.replace('highlight invalid ones inline.', 'highlight invalid ones inline (dev).'));
  edit(join(dir, 'prd.md'), (s) => s.replace('highlight invalid ones inline.', 'highlight invalid ones in red.'));
  const r = sync(dir, { write: true });
  assert.equal(r.conflicts, 1);
  assert.ok(read(join(dir, SPEC)).includes('(dev)'));
  const c = io(dir);
  assert.equal(await main(['sync', '--write'], c.opts), 1, 'conflict exits 1');
  const p = sync(dir, { write: true, prefer: 'prd' });
  assert.equal(p.rows.find((x) => x.id === 'FR-003' && x.file === SPEC)?.action, 'overwrite');
  const out = read(join(dir, SPEC));
  assert.ok(out.includes('in red') && !out.includes('(dev)'));
});

test('added and removed requirements are inserted at the right place and deleted', async () => {
  const dir = await setup();
  edit(join(dir, 'prd.md'), (s) => s.replace('- Invites can be revoked.\n', '- Invites can be revoked.\n- Admins can copy an invite link to share it manually.\n').replace('- Send reminder emails to pending invitees.\n', ''));
  const r = sync(dir, { write: true });
  const added = r.prdChanges.find((c) => c.change === 'added');
  const removed = r.prdChanges.find((c) => c.change === 'removed');
  assert.equal(added?.id, 'FR-029', 'new requirement gets a fresh ID; existing IDs stay stable');
  assert.equal(removed?.id, 'FR-010');
  const out = read(join(dir, SPEC));
  assert.ok(!out.includes('id=FR-010 '), 'removed block deleted');
  const i13 = out.indexOf('begin id=FR-013 ');
  const i29 = out.indexOf('begin id=FR-029 ');
  const i14 = out.indexOf('begin id=FR-014 ');
  assert.ok(i13 < i29 && i29 < i14, 'inserted after its PRD predecessor');
  assert.equal(sync(dir).rows.length, 0);
});

test('inserting a PRD line only refreshes line numbers (no false drift)', async () => {
  const dir = await setup();
  edit(join(dir, 'prd.md'), (s) => s.replace('Target release: Q1 2027\n', 'Target release: Q1 2027\nReviewers: Ana, Ben\n'));
  const r = sync(dir);
  assert.equal(r.rows.length, 0);
  const w = sync(dir, { write: true });
  assert.ok(w.refreshed > 0);
  assert.match(read(join(dir, SPEC)), /FR-001[\s\S]*?PRD line 62 /);
});

test('deleted generated file is recreated; --check gates CI', async () => {
  const dir = await setup();
  rmSync(join(dir, OS_FLOW));
  const c = io(dir);
  assert.equal(await main(['sync', '--check'], c.opts), 1);
  sync(dir, { write: true });
  assert.ok(existsSync(join(dir, OS_FLOW)));
  assert.equal(await main(['sync', '--check'], io(dir).opts), 0);
});

test('crafted lock file paths cannot escape the output directory', async () => {
  const dir = await setup();
  assert.throws(() => safeJoin(dir, '../evil.md'), /outside/);
  assert.throws(() => safeJoin(dir, '/etc/passwd'), /outside/);
  const lock = readLock(dir);
  const src = Object.keys(lock.sources)[0];
  lock.sources[src].files['../../evil.md'] = { blocks: {} };
  writeLock(dir, lock);
  assert.throws(() => sync(dir), /outside/);
});
