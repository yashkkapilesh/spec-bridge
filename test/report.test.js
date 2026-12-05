import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileText } from '../src/generate.js';
import { toHtml, toSvg, toSarif, toJson, toMarkdown, toTerminal, badge } from '../src/report/index.js';
import { EXAMPLE, read } from './helpers.js';

const evil = compileText('# Feature\n\n## Requirements\n\n- Admins can see the list quickly.\n', 'prd.md');
// Simulate hostile text reaching the renderers (the parser already strips tags; renderers must escape anyway).
evil.title = '<script>alert(1)</script> Feature';
evil.requirements[0].text = 'Admins can see "<img src=x onerror=alert(1)>" quickly.';
evil.requirements[0].ears.ears = 'THE SYSTEM SHALL show <img src=x onerror=alert(1)>.';

test('HTML report is self-contained, has a strict CSP and escapes PRD text', () => {
  const html = toHtml(evil, 'prd.md');
  assert.match(html, /Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:"/);
  assert.ok(!html.includes('<script>alert'), 'no raw script');
  assert.ok(!html.includes('<img src=x'), 'no raw img');
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('&lt;img src=x'));
  assert.ok(!/<script|<link|https?:\/\//.test(html), 'no scripts or external resources');
});

test('SVG card escapes text and uses no external resources', () => {
  const svg = toSvg(evil);
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(!svg.includes('<script'));
  assert.ok(!/href=|@import|url\(http/.test(svg));
  const card = toSvg(compileText(read(EXAMPLE), 'prd.md'));
  assert.match(card, /width="1200" height="630" viewBox="0 0 1200 630"/);
  assert.match(card, /18 of 28 requirements/);
  assert.match(card, />12</);
  assert.match(card, /@font-face\{font-family:"Schibsted Grotesk"/);
});

test('SARIF, JSON, Markdown and terminal outputs', () => {
  const m = compileText(read(EXAMPLE), 'prd.md');
  const sarif = toSarif(m, 'examples/prd.md');
  assert.equal(sarif.version, '2.1.0');
  assert.equal(sarif.runs[0].results.length, m.findings.length);
  assert.equal(sarif.runs[0].results[0].level, 'error');
  assert.equal(sarif.runs[0].results[0].locations[0].physicalLocation.region.startLine, m.findings[0].line);
  const json = toJson(m, 'prd.md');
  assert.equal(json.headline, 'PRD → 18 agent-ready requirements, 12 blockers');
  assert.equal(json.requirements.length, 28);
  const md = toMarkdown(m, 'prd.md');
  assert.match(md, /^## Blockers \(12\)$/m);
  const term = toTerminal(m, 'prd.md', { color: false });
  assert.ok(!term.includes('\x1b['), 'no ANSI when color is off');
  assert.match(badge(m).url, /^https:\/\/img\.shields\.io\/badge\/spec--bridge-/);
});
