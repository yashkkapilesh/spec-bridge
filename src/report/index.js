// Gap report renderers: terminal, markdown, json, html, sarif, svg share card, badge.
import { safeMd } from '../util.js';
import { headline } from '../model.js';
import { RULES } from '../rules/index.js';
import { VERSION } from '../version.js';
import { sectionsOf } from './flow.js';
import { finding, lede } from './finding.js';

export { toTerminal, formatSyncTerminal } from './terminal.js';
export { toHtml, CSP } from './html.js';
export { toSvg, cardText } from './card.js';

/** @typedef {import('../model.js').Model} Model */

/**
 * Machine-readable report object.
 * @param {Model} model
 * @param {string} source
 */
export function toJson(model, source) {
  return {
    tool: 'spec-bridge',
    version: VERSION,
    source,
    format: model.format,
    title: model.title,
    headline: headline(model),
    summary: model.summary,
    findings: model.findings,
    requirements: model.requirements.map((r) => ({
      id: r.id,
      status: r.status,
      line: r.line,
      text: r.text,
      ears: r.ears.ears,
      pattern: r.ears.pattern,
      name: r.ears.name,
      capability: r.capability,
      category: r.category,
      priority: r.priority,
      storyIds: r.storyIds,
      scenarios: r.scenarios,
      findings: r.findings.map((f) => f.ref),
      llm: r.llm,
    })),
    stories: model.stories.map((s) => ({ id: s.id, title: s.title, priority: s.priority, line: s.line, text: s.text, requirementIds: s.requirementIds })),
    successCriteria: model.successCriteria.map((s) => ({ id: s.id, status: s.status, line: s.line, text: s.text, findings: s.findings.map((f) => f.ref) })),
  };
}

/**
 * Markdown gap report.
 * @param {Model} model
 * @param {string} source
 */
export function toMarkdown(model, source) {
  const s = model.summary;
  const cell = (/** @type {string} */ t) => safeMd(t).replace(/\|/g, '\\|');
  const out = [`# Gap report: ${safeMd(model.title)}`, '', `**${finding(s)}.** ${lede(s)}`, '', `Source \`${safeMd(source)}\` (${model.format}), compiled by spec-bridge ${VERSION}.`, ''];
  out.push('| Agent-ready | Blocked | Blockers | Warnings | Stories | Success criteria | Scenarios (derived) |');
  out.push('| ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  out.push(`| ${s.agentReady} of ${s.requirements} (${s.readiness}%) | ${s.blocked} | ${s.blockers} | ${s.warnings} | ${s.stories} | ${s.successCriteria} | ${s.scenarios} (${s.derivedScenarios}) |`, '');
  const secs = sectionsOf(model);
  if (secs.length) {
    out.push('## Readiness by PRD section', '', '| Section | Requirements | Agent-ready | Blocked |', '| --- | ---: | ---: | ---: |');
    for (const x of secs) out.push(`| ${cell(x.name)} | ${x.reqs.length} | ${x.ready} | ${x.blocked} |`);
    out.push(`| **Total** | **${s.requirements}** | **${s.agentReady}** | **${s.blocked}** |`, '');
  }
  const blockers = model.findings.filter((f) => f.severity === 'blocker');
  out.push(`## Blockers (${blockers.length})`, '');
  if (blockers.length) {
    out.push('| Ref | Item | Line | Type | Problem | Fix |', '| --- | --- | --- | --- | --- | --- |');
    for (const f of blockers) out.push(`| ${f.ref} | ${f.itemId} | ${f.line} | ${f.title} | ${cell(f.message)} | ${cell(f.suggestion)} |`);
  } else out.push('None. Every requirement is agent-ready.');
  out.push('');
  if (Object.keys(s.byRule).length) {
    out.push('### Blockers by type', '');
    for (const [rule, n] of Object.entries(s.byRule)) out.push(`- **${RULES.find((r) => r.id === rule)?.title ?? rule}**: ${n}`);
    out.push('');
  }
  const warnings = model.findings.filter((f) => f.severity === 'warning');
  out.push(`## Warnings (${warnings.length})`, '');
  if (warnings.length) {
    const counts = new Map();
    for (const f of warnings) counts.set(f.title, [...(counts.get(f.title) ?? []), f.itemId]);
    for (const [title, ids] of counts) out.push(`- **${title}** (${ids.length}): ${ids.join(', ')}`);
  } else out.push('None.');
  out.push('', '## Requirements', '', '| ID | Status | EARS | Pattern | PRD line |', '| --- | --- | --- | --- | --- |');
  for (const r of model.requirements) out.push(`| ${r.id} | ${r.status === 'ready' ? 'agent-ready' : '**blocked**'} | ${cell(r.ears.ears)} | ${r.ears.pattern} | ${r.line} |`);
  if (model.requirements.some((r) => r.llm)) {
    out.push('', '## LLM suggestions (unverified)', '', '_Optional `--llm` output. These never replace the deterministic EARS above; review before use._', '');
    for (const r of model.requirements.filter((x) => x.llm)) out.push(`- **${r.id}** (${safeMd(r.llm?.provider ?? '')}): ${safeMd(r.llm?.ears ?? '')}${r.llm?.question ? ` - Ask: ${safeMd(r.llm.question)}` : ''}`);
  }
  if (model.successCriteria.length) {
    out.push('', '## Success criteria', '', '| ID | Status | Criterion | PRD line |', '| --- | --- | --- | --- |');
    for (const c of model.successCriteria) out.push(`| ${c.id} | ${c.status === 'ready' ? 'measurable' : '**not measurable**'} | ${cell(c.text)} | ${c.line} |`);
  }
  out.push('');
  return out.join('\n');
}

/**
 * SARIF 2.1.0 for GitHub code scanning.
 * @param {Model} model
 * @param {string} source
 */
export function toSarif(model, source) {
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'spec-bridge',
            version: VERSION,
            informationUri: 'https://github.com/yashkkapilesh/spec-bridge',
            rules: RULES.map((r) => ({ id: r.id, name: r.title, shortDescription: { text: r.title }, fullDescription: { text: r.description }, defaultConfiguration: { level: r.severity === 'blocker' ? 'error' : 'warning' } })),
          },
        },
        results: model.findings.map((f) => ({
          ruleId: f.rule,
          level: f.severity === 'blocker' ? 'error' : 'warning',
          message: { text: `${f.itemId}: ${f.message}${f.suggestion ? ` Fix: ${f.suggestion}` : ''}` },
          locations: [{ physicalLocation: { artifactLocation: { uri: source.replace(/\\/g, '/') }, region: { startLine: Math.max(1, f.line) } } }],
        })),
      },
    ],
  };
}

/**
 * shields.io static badge URL + Markdown snippet.
 * @param {Model} model
 */
export function badge(model) {
  const s = model.summary;
  const color = s.blockers === 0 ? 'brightgreen' : s.readiness >= 75 ? 'yellow' : 'orange';
  const msg = `${s.agentReady}/${s.requirements} agent-ready, ${s.blockers} blockers`;
  const enc = (/** @type {string} */ t) => encodeURIComponent(t.replace(/-/g, '--').replace(/_/g, '__'));
  const url = `https://img.shields.io/badge/${enc('spec-bridge')}-${enc(msg)}-${color}`;
  return { url, markdown: `![spec-bridge](${url})` };
}
