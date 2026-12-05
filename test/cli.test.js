import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { main, parseArgs } from '../src/cli.js';
import { VERSION } from '../src/version.js';
import { ROOT, tmpProject, io, read } from './helpers.js';

test('version matches package.json; --help works', async () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(VERSION, pkg.version);
  const c = io(ROOT);
  assert.equal(await main(['--version'], c.opts), 0);
  assert.equal(c.out[0], pkg.version);
  const h = io(ROOT);
  assert.equal(await main(['--help'], h.opts), 0);
  assert.match(h.out[0], /spec-bridge convert <prd>/);
});

test('parseArgs handles flags, values and errors', () => {
  const a = parseArgs(['convert', 'p.md', '--target=openspec', '-o', 'x', '--force']);
  assert.deepEqual(a._, ['convert', 'p.md']);
  assert.equal(a.flags.target, 'openspec');
  assert.equal(a.flags.output, 'x');
  assert.equal(a.flags.force, true);
  assert.throws(() => parseArgs(['gaps', '--format']), /Missing value/);
});

test('gaps: formats and CI gates', async () => {
  const dir = tmpProject();
  const c = io(dir);
  assert.equal(await main(['gaps', 'prd.md', '--max-blockers', '20'], c.opts), 0);
  assert.match(c.out.join('\n'), /PRD → 18 agent-ready requirements, 12 blockers/);
  assert.equal(await main(['gaps', 'prd.md', '--max-blockers', '5'], io(dir).opts), 1);
  assert.equal(await main(['gaps', 'prd.md', '--min-ready', '90'], io(dir).opts), 1);
  const j = io(dir);
  assert.equal(await main(['gaps', 'prd.md', '--format', 'json'], j.opts), 0);
  assert.equal(JSON.parse(j.out[0]).summary.blockers, 12);
  assert.equal(await main(['gaps', 'prd.md', '--format', 'html', '-o', 'r.html', '--card', 'c.svg'], io(dir).opts), 0);
  assert.ok(read(join(dir, 'r.html')).startsWith('<!DOCTYPE html>'));
  assert.ok(existsSync(join(dir, 'c.svg')));
  assert.equal(await main(['gaps', 'missing.md'], io(dir).opts), 2);
  assert.equal(await main(['frobnicate'], io(dir).opts), 2);
});

test('convert writes files + lock and refuses to clobber without --force', async () => {
  const dir = tmpProject();
  assert.equal(await main(['convert', 'prd.md', '--target', 'speckit', '--report-dir', 'report'], io(dir).opts), 0);
  assert.ok(existsSync(join(dir, 'specs/001-team-invites-and-roles/spec.md')));
  assert.ok(existsSync(join(dir, '.spec-bridge/lock.json')));
  assert.ok(existsSync(join(dir, 'report/gap-report.json')));
  assert.ok(!existsSync(join(dir, 'openspec')));
  const again = io(dir);
  assert.equal(await main(['convert', 'prd.md', '--target', 'speckit'], again.opts), 2);
  assert.match(again.err.join('\n'), /sync --write/);
  assert.equal(await main(['convert', 'prd.md', '--target', 'speckit', '--force'], io(dir).opts), 0);
  const lock = JSON.parse(read(join(dir, '.spec-bridge/lock.json')));
  assert.equal(lock.sources['prd.md'].featureNumber, 1);
});

test('convert --dry-run prints files without writing', async () => {
  const dir = tmpProject();
  const c = io(dir);
  assert.equal(await main(['convert', 'prd.md', '--dry-run', '--target', 'openspec'], c.opts), 0);
  assert.match(c.out.join('\n'), /===== openspec\/changes\/add-team-invites-and-roles\/proposal\.md =====/);
  assert.ok(!existsSync(join(dir, 'openspec')));
});

test('ears command and keyless demo', async () => {
  const c = io(ROOT);
  assert.equal(await main(['ears', 'Notify the admin when an invite is accepted', 'The page should be fast'], c.opts), 0);
  assert.match(c.out[0], /WHEN an invite is accepted, THE SYSTEM SHALL notify the admin\./);
  assert.match(c.out.join('\n'), /vague-term/);
  const d = io(ROOT);
  assert.equal(await main(['demo'], d.opts), 0);
  assert.match(d.out.join('\n'), /PRD → 18 agent-ready requirements, 12 blockers/);
});
