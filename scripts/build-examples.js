#!/usr/bin/env node
// Regenerates the committed example outputs in examples/. `npm run examples`
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compileText, emit } from '../src/generate.js';
import { makeEntry, lockJson } from '../src/sync.js';
import { toMarkdown, toJson, toHtml, toSvg, toSarif } from '../src/report/index.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * @param {{write?: boolean}} [o]
 * @returns {{path:string, content:string}[]}
 */
export function buildExamples(o = {}) {
  process.env.SPEC_BRIDGE_DATE = '2026-12-05';
  /** @type {{path:string, content:string}[]} */ const out = [];

  // 1. Markdown PRD -> Spec Kit + OpenSpec + reports (as if run: spec-bridge convert ../prd-team-invites.md --out examples/output)
  const source = '../prd-team-invites.md';
  const model = compileText(readFileSync(join(ROOT, 'examples/prd-team-invites.md'), 'utf8'), 'prd-team-invites.md');
  const files = emit(model, { target: 'both', number: 1, source });
  for (const f of files) out.push({ path: `examples/output/${f.path}`, content: f.content });
  const lock = { version: 1, tool: 'spec-bridge', toolVersion: '', sources: { [source]: makeEntry(model, files, { target: 'both', number: 1, name: null, strict: false }) } };
  out.push({ path: 'examples/output/.spec-bridge/lock.json', content: lockJson(lock) });
  const rsrc = 'examples/prd-team-invites.md';
  out.push({ path: 'examples/output/gap-report.md', content: toMarkdown(model, rsrc) });
  out.push({ path: 'examples/output/gap-report.json', content: JSON.stringify(toJson(model, rsrc), null, 2) + '\n' });
  out.push({ path: 'examples/output/gap-report.html', content: toHtml(model, rsrc) });
  out.push({ path: 'examples/output/gap-report.sarif', content: JSON.stringify(toSarif(model, rsrc), null, 2) + '\n' });
  out.push({ path: 'examples/output/card.svg', content: toSvg(model) });

  // 2. Google Doc HTML export -> gap report
  const html = compileText(readFileSync(join(ROOT, 'examples/prd-saved-searches.html'), 'utf8'), 'prd-saved-searches.html');
  out.push({ path: 'examples/output-html/gap-report.md', content: toMarkdown(html, 'examples/prd-saved-searches.html') });
  for (const f of emit(html, { target: 'speckit', number: 2, source: '../prd-saved-searches.html' })) out.push({ path: `examples/output-html/${f.path}`, content: f.content });

  if (o.write) {
    for (const f of out) {
      mkdirSync(dirname(join(ROOT, f.path)), { recursive: true });
      writeFileSync(join(ROOT, f.path), f.content);
    }
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = buildExamples({ write: true });
  process.stdout.write(`Wrote ${files.length} example files.\n`);
}
