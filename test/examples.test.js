// The committed example outputs must match what the current code generates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildExamples } from '../scripts/build-examples.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

test('committed examples are up to date (run: npm run examples)', () => {
  const files = buildExamples({ write: false });
  assert.ok(files.length > 5);
  for (const f of files) {
    const committed = readFileSync(join(ROOT, f.path), 'utf8');
    assert.equal(committed, f.content, `${f.path} is stale; run npm run examples`);
  }
});
