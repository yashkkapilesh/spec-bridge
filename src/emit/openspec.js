// OpenSpec emitter: openspec/changes/<change-id>/{proposal.md, tasks.md, specs/<capability>/spec.md}
// Delta specs use "## ADDED Requirements", "### Requirement: <name>" with a SHALL statement and
// "#### Scenario: <name>" with "- **WHEN** ... - **THEN** ..." bullets.
import { wrap } from '../blocks.js';
import { safeMd, titleCase } from '../util.js';
import { markers } from './speckit.js';

/**
 * Unique requirement names per capability (OpenSpec matches deltas by name).
 * @param {import('../model.js').Requirement[]} reqs
 * @returns {Map<string,string>}
 */
export function requirementNames(reqs) {
  const counts = new Map();
  for (const r of reqs) counts.set(r.ears.name.toLowerCase(), (counts.get(r.ears.name.toLowerCase()) ?? 0) + 1);
  return new Map(reqs.map((r) => [r.id, counts.get(r.ears.name.toLowerCase()) > 1 ? `${r.ears.name} (${r.id})` : r.ears.name]));
}

/**
 * @param {import('../model.js').Requirement} r
 * @param {string} name
 * @param {string} source
 */
export function renderRequirement(r, name, source) {
  const lines = [`### Requirement: ${safeMd(name)}`, safeMd(r.ears.ears), ''];
  const m = markers(r);
  if (m) lines.push(`> **Blocked**:${m}`, '');
  void source;
  lines.push(`*Trace*: ${r.id} · PRD line ${r.line} · "${safeMd(r.text)}"`);
  if (r.llm) lines.push('', `*LLM suggestion (${safeMd(r.llm.provider)}, unverified - not part of the deterministic spec)*: ${safeMd(r.llm.ears)}`);
  for (const s of r.scenarios) {
    lines.push('', `#### Scenario: ${safeMd(s.name)}`);
    if (s.given) lines.push(`- **GIVEN** ${safeMd(s.given)}`);
    lines.push(`- **WHEN** ${safeMd(s.when)}`);
    lines.push(`- **THEN** ${safeMd(s.then)}`);
    if (s.derived) lines.push('', '*(Scenario derived by spec-bridge: the PRD has no acceptance criteria for this requirement.)*');
  }
  return lines.join('\n');
}

/**
 * @param {import('../model.js').Model} model
 * @returns {Map<string, import('../model.js').Requirement[]>}
 */
export function byCapability(model) {
  /** @type {Map<string, import('../model.js').Requirement[]>} */
  const caps = new Map();
  for (const r of model.requirements) caps.set(r.capability, [...(caps.get(r.capability) ?? []), r]);
  return caps;
}

/**
 * @param {import('../model.js').Model} model
 * @param {{source:string}} opts
 * @returns {import('./speckit.js').EmittedFile[]}
 */
export function emitOpenSpec(model, opts) {
  const base = `openspec/changes/${model.changeId}`;
  const caps = byCapability(model);
  const s = model.summary;
  /** @type {import('./speckit.js').EmittedFile[]} */
  const files = [];

  // proposal.md
  const why = model.prd.problem.slice(0, 3).map((p) => safeMd(p.text));
  if (!why.length && model.prd.goals.length) why.push(...model.prd.goals.map((g) => `- ${safeMd(g.text)}`));
  if (!why.length) why.push('[NEEDS CLARIFICATION: the PRD states no problem or motivation]');
  const what = [...caps.entries()].map(([cap, reqs]) => `- **${cap}**: ADDED ${reqs.length} requirement${reqs.length === 1 ? '' : 's'} (${reqs.map((r) => r.id).join(', ')})`);
  if (model.prd.goals.length) what.push('', 'Goals from the PRD:', ...model.prd.goals.map((g) => `- ${safeMd(g.text)}`));
  const impact = [
    `- Affected specs: ${[...caps.keys()].map((c) => `\`${c}\``).join(', ') || 'none'}`,
    '- Affected code: not specified in the PRD (to be determined during design)',
    `- Readiness: ${s.agentReady} of ${s.requirements} requirements agent-ready; ${s.blockers} blocker${s.blockers === 1 ? '' : 's'} to resolve first (tasks section 1)`,
  ];
  for (const ng of model.prd.nonGoals) impact.push(`- Out of scope: ${safeMd(ng.text)}`);
  impact.push(`- Source: PRD \`${safeMd(opts.source)}\` (compiled by spec-bridge)`);
  files.push({
    path: `${base}/proposal.md`,
    content: [
      `# Change: ${safeMd(model.title)}`,
      '',
      wrap('proposal-why', ['## Why', '', ...why].join('\n')),
      '',
      wrap('proposal-what', ['## What Changes', '', ...what].join('\n')),
      '',
      wrap('proposal-impact', ['## Impact', '', ...impact].join('\n')),
      '',
    ].join('\n'),
  });

  // tasks.md
  const t = ['# Tasks', ''];
  let sec = 1;
  const blockers = model.findings.filter((f) => f.severity === 'blocker');
  if (blockers.length) {
    t.push(wrap('tasks-blockers', [`## ${sec}. Resolve PRD blockers (before implementation)`, ...blockers.map((f, i) => `- [ ] ${sec}.${i + 1} ${f.itemId}: ${safeMd(f.message)} (PRD line ${f.line})`)].join('\n')), '');
    sec++;
  }
  for (const [cap, reqs] of caps) {
    const names = requirementNames(reqs);
    t.push(wrap(`tasks-${cap}`, [`## ${sec}. ${titleCase(cap.replace(/-/g, ' '))}`, ...reqs.map((r, i) => `- [ ] ${sec}.${i + 1} Implement ${r.id}: ${safeMd(names.get(r.id) ?? r.ears.name)}${r.status === 'blocked' ? ' (blocked)' : ''}`), `- [ ] ${sec}.${reqs.length + 1} Add tests for every scenario in \`specs/${cap}/spec.md\``].join('\n')), '');
    sec++;
  }
  if (model.successCriteria.length) {
    t.push(wrap('tasks-verify', [`## ${sec}. Verify success criteria`, ...model.successCriteria.map((c, i) => `- [ ] ${sec}.${i + 1} ${c.id}: ${safeMd(c.text)}${c.status === 'blocked' ? ' (not measurable yet)' : ''}`)].join('\n')), '');
  }
  files.push({ path: `${base}/tasks.md`, content: t.join('\n') });

  // specs/<capability>/spec.md
  for (const [cap, reqs] of caps) {
    const names = requirementNames(reqs);
    const body = [`# Delta for ${titleCase(cap.replace(/-/g, ' '))}`, '', '## ADDED Requirements', ''];
    for (const r of reqs) body.push(wrap(r.id, renderRequirement(r, names.get(r.id) ?? r.ears.name, opts.source)), '');
    files.push({ path: `${base}/specs/${cap}/spec.md`, content: body.join('\n') });
  }
  return files;
}
