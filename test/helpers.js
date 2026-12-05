import { mkdtempSync, cpSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const EXAMPLE = join(ROOT, 'examples', 'prd-team-invites.md');
export const FIXTURES = join(ROOT, 'test', 'fixtures');

/** Fresh temp dir containing a copy of the example PRD as prd.md */
export function tmpProject() {
  const dir = mkdtempSync(join(tmpdir(), 'spec-bridge-test-'));
  cpSync(EXAMPLE, join(dir, 'prd.md'));
  return dir;
}

export const read = (/** @type {string} */ p) => readFileSync(p, 'utf8');

/** Capture CLI output. */
export function io(cwd) {
  const out = [];
  const err = [];
  return { out, err, opts: { cwd, color: false, out: (s) => out.push(s), err: (s) => err.push(s) } };
}
