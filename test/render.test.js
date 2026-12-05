import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileText } from '../src/generate.js';
import { toSvg, toHtml, toTerminal, cardText, formatSyncTerminal } from '../src/report/index.js';
import { textWidth, truncate, wrap, fit } from '../src/report/text.js';
import { flowLayout, sectionsOf, spread } from '../src/report/flow.js';
import { finding, lede } from '../src/report/finding.js';
import { EXAMPLE, read } from './helpers.js';

const example = () => compileText(read(EXAMPLE), 'prd.md');
const visible = (/** @type {string} */ s) => s.replace(/\x1b\[[0-9;]*m/g, '');

test('text width estimates grow with length and weight', () => {
  assert.ok(textWidth('abc', 20) < textWidth('abcd', 20));
  assert.ok(textWidth('abc', 20, 400) < textWidth('abc', 20, 800));
  assert.ok(textWidth('iii', 20) < textWidth('WWW', 20));
});

test('truncate adds an ellipsis only when needed', () => {
  assert.equal(truncate('Short', 200, 16), 'Short');
  const t = truncate('A very long project title that will never fit here', 120, 16);
  assert.ok(t.endsWith('…'));
  assert.ok(textWidth(t, 16) <= 120);
});

test('wrap keeps to max lines and fit shrinks before truncating', () => {
  const w = wrap('one two three four five six seven eight nine ten', 80, 16, 400, 2);
  assert.equal(w.lines.length, 2);
  assert.ok(w.overflow);
  assert.ok(w.lines[1].endsWith('…'));
  for (const l of w.lines) assert.ok(textWidth(l, 16) <= 80);
  const f = fit('18 of 28 requirements are agent-ready', { maxWidth: 528, max: 60, min: 44 });
  assert.equal(f.lines.length, 2);
  assert.ok(f.size >= 44 && f.size <= 60);
  assert.ok(!f.lines.join(' ').includes('…'));
});

test('card text never overflows its column, even with hostile, huge titles', () => {
  const m = example();
  m.title = '<b>&"</b> ' + 'Extremely long feature title '.repeat(10);
  const t = cardText(m);
  assert.ok(textWidth(t.meta, 22) <= t.colW);
  for (const l of t.head.lines) assert.ok(textWidth(l, t.head.size, 800) <= t.colW);
  const svg = toSvg(m);
  assert.ok(!svg.includes('<b>'));
  assert.ok(svg.includes('&lt;b&gt;&amp;&quot;'));
});

test('flow layout draws true quantities', () => {
  const m = example();
  const secs = sectionsOf(m);
  assert.deepEqual(secs.map((s) => s.reqs.length), [10, 5, 7, 2, 4]);
  const L = flowLayout(secs, { unit: 10, gapA: 12, gapB: 4, gapC: 20 });
  assert.equal(L.B.length, 28);
  assert.equal(L.C.ready.a1 - L.C.ready.a0, 18 * 10);
  assert.equal(L.C.blocked.a1 - L.C.blocked.a0, 10 * 10);
  for (const [i, a] of L.A.entries()) assert.equal(a.a1 - a.a0, secs[i].reqs.length * 10);
  // every requirement ribbon lands in its own slot
  const slots = new Set(L.ribbonsBC.map((r) => r.to.a0));
  assert.equal(slots.size, 28);
  assert.equal(sectionsOf(m, 3).length, 3);
  assert.equal(sectionsOf(m, 3)[2].reqs.length, 13);
});

test('spread keeps labels apart and inside bounds', () => {
  const p = spread([10, 11, 12, 100], 20, 0, 100);
  for (let i = 1; i < p.length; i++) assert.ok(p[i] - p[i - 1] >= 20 - 1e-9);
  assert.ok(p[0] >= 0 && p[p.length - 1] <= 100);
});

test('finding wording covers empty, clean and blocked PRDs', () => {
  const base = { requirements: 0, agentReady: 0, blocked: 0, blockers: 0, warnings: 0 };
  assert.equal(finding(/** @type {any} */ (base)), 'No requirements found in this PRD');
  assert.equal(finding(/** @type {any} */ ({ ...base, requirements: 5, agentReady: 5 })), 'All 5 requirements are agent-ready');
  assert.equal(finding(/** @type {any} */ ({ ...base, requirements: 5, agentReady: 4, blocked: 1, blockers: 1 })), '4 of 5 requirements are agent-ready');
  assert.match(lede(/** @type {any} */ ({ ...base, requirements: 5, agentReady: 4, blocked: 1, blockers: 1 })), /^1 blocker holds back the remaining one\. Resolve it/);
});

test('empty PRD still renders every surface', () => {
  const m = compileText('# Nothing here\n\nJust prose.\n', 'empty.md');
  assert.match(toHtml(m, 'empty.md'), /No requirements found in this PRD/);
  assert.match(toSvg(m), /No requirements to draw/);
  assert.match(toTerminal(m, 'empty.md'), /spec-bridge/);
});

test('terminal output fits 80 columns and colours only when asked', () => {
  const m = example();
  for (const verbose of [false, true]) {
    const out = toTerminal(m, 'examples/prd-team-invites.md', { color: true, verbose });
    for (const line of visible(out).split('\n')) assert.ok([...line].length <= 80, `too wide: ${line}`);
  }
  assert.ok(toTerminal(m, 'x', { color: true }).includes('\x1b[1m'));
  assert.ok(!toTerminal(m, 'x', { color: false }).includes('\x1b['));
});

test('sync terminal output groups by file and fits 80 columns', () => {
  const long = 'openspec/changes/add-a-very-long-change-identifier-for-testing/specs/some-capability-name/spec.md';
  const r = {
    rows: [
      { source: 'prd.md', file: long, id: 'FR-002', prd: 'changed', spec: 'unchanged', action: 'update', applied: false, detail: 'PRD line 62' },
      { source: 'prd.md', file: long, id: 'FR-003', prd: 'unchanged', spec: 'edited', action: 'keep-spec', applied: false, detail: 'PRD line 63' },
    ],
    prdChanges: [{ id: 'FR-002', change: 'modified', line: 62, text: 'x'.repeat(200) }],
    inSync: 70, refreshed: 0, conflicts: 0, wrote: false, written: [], errors: [],
  };
  const out = formatSyncTerminal(/** @type {any} */ (r));
  assert.match(out, /^2 drifted blocks, 70 in sync, 0 conflicts/);
  assert.match(out, /update \(dry run\)/);
  for (const line of out.split('\n')) assert.ok([...line].length <= 80, `too wide: ${line}`);
});
