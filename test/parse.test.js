import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { parsePrd, classifyHeading, parseStory, extractPriority, cleanInline } from '../src/parse.js';
import { ingestText, htmlToMarkdown } from '../src/ingest.js';
import { EXAMPLE, FIXTURES, read } from './helpers.js';

test('classifyHeading maps common PRD headings', () => {
  assert.equal(classifyHeading('Non-goals'), 'nonGoals');
  assert.equal(classifyHeading('Out of scope'), 'nonGoals');
  assert.equal(classifyHeading('Goals'), 'goals');
  assert.equal(classifyHeading('Functional Requirements'), 'requirements');
  assert.equal(classifyHeading('Non-functional requirements'), 'nfr');
  assert.equal(classifyHeading('Success metrics'), 'metrics');
  assert.equal(classifyHeading('Acceptance criteria'), 'acceptance');
  assert.equal(classifyHeading('Open questions'), 'openQuestions');
  assert.equal(classifyHeading('User stories'), 'stories');
  assert.equal(classifyHeading('Glossary'), 'entities');
});

test('parseStory and priorities', () => {
  assert.deepEqual(parseStory('As a workspace admin, I want to invite teammates so that we collaborate.'), { actor: 'workspace admin', want: 'invite teammates', soThat: 'we collaborate' });
  assert.equal(parseStory('Admins can invite'), null);
  assert.deepEqual(extractPriority('(P0) Invite by email'), { text: 'Invite by email', priority: 'P0' });
  assert.equal(extractPriority('Export CSV [Should]').priority, 'P2');
  assert.equal(cleanInline('**Bold** and [link](http://x) and `code` \\- dash'), 'Bold and link and code - dash');
});

test('example PRD: sections, stories, requirements, metrics, glossary, questions', () => {
  const prd = parsePrd(read(EXAMPLE), 'prd-team-invites.md');
  assert.equal(prd.title, 'Team Invites & Roles');
  assert.equal(prd.meta.status, 'Draft for eng review');
  assert.equal(prd.stories.length, 4);
  assert.equal(prd.stories[0].criteria.length, 2);
  assert.equal(prd.requirements.length, 28);
  assert.equal(prd.requirements[0].group, 'Invite flow');
  assert.equal(prd.requirements[0].line, 61);
  assert.equal(prd.requirements.filter((r) => r.category === 'non-functional').length, 4);
  assert.equal(prd.metrics.length, 4);
  assert.equal(prd.entities.length, 5);
  assert.equal(prd.openQuestions.length, 3);
  assert.equal(prd.nonGoals.length, 3);
});

test('tables with ID/priority columns (Notion export) and explicit FR ids', () => {
  const name = 'Billing Alerts 0123456789abcdef0123456789abcdef.md';
  const prd = parsePrd(read(join(FIXTURES, name)), name);
  assert.equal(prd.format, 'notion-markdown');
  assert.equal(prd.requirements.length, 3);
  assert.equal(prd.requirements[0].explicitId, 'FR-001');
  assert.equal(prd.requirements[0].priority, 'P0');
  assert.match(prd.requirements[1].text, /^When spend reaches 80%/);
});

test('HTML / Google Doc export: headings, flat nested lists, tables, scripts stripped, line map', () => {
  const html = read(join(FIXTURES, 'gdoc-export.html'));
  const ing = ingestText(html, 'gdoc-export.html');
  assert.equal(ing.format, 'google-doc-html');
  assert.ok(!ing.lines.join('\n').includes("alert('x')"), 'script content removed');
  const prd = parsePrd(html, 'gdoc-export.html');
  assert.equal(prd.title, 'Saved Searches');
  assert.equal(prd.requirements.length, 4);
  assert.equal(prd.requirements[1].criteria.length, 1, 'level-1 lst-kix list nests under previous item');
  assert.equal(prd.requirements[0].line, 8, 'line numbers point into the original HTML');
  assert.deepEqual(prd.metrics.map((m) => m.text), ['Daily saved-search opens: 500 within 30 days']);
});

test('htmlToMarkdown decodes entities and keeps headings', () => {
  const { lines } = htmlToMarkdown('<h2>A &amp; B</h2><p>x&nbsp;y &#8594; z</p><ul><li>one</li><li>two</li></ul>');
  assert.deepEqual(lines, ['## A & B', '', 'x y → z', '', '- one', '- two']);
});

test('Google Docs Markdown escapes do not create bullets', () => {
  const prd = parsePrd(read(join(FIXTURES, 'gdoc-export.md')), 'gdoc-export.md');
  assert.equal(prd.format, 'google-doc-markdown');
  assert.equal(prd.requirements.length, 3);
  assert.equal(prd.requirements[0].text, 'While the device is offline, the app must queue edits locally.');
});

test('rejects oversized input', () => {
  assert.throws(() => ingestText('x'.repeat(2 * 1024 * 1024 + 1)), /too large/);
});
