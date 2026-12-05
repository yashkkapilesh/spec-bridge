// GitHub Spec Kit emitter: specs/NNN-feature-slug/spec.md
// Mirrors templates/spec-template.md (User Scenarios & Testing, Requirements, Success Criteria, Assumptions).
import { wrap } from '../blocks.js';
import { safeMd, pad, today } from '../util.js';

/**
 * @typedef {object} EmittedFile
 * @property {string} path     Relative to the output directory (POSIX separators).
 * @property {string} content
 */

/**
 * Clarification markers for an item's blocker findings.
 * @param {{findings: import('../model.js').Finding[]}} item
 */
export function markers(item) {
  return item.findings
    .filter((f) => f.severity === 'blocker')
    .map((f) => ` [NEEDS CLARIFICATION: ${safeMd(f.clarify)}]`)
    .join('');
}

/**
 * Render one functional requirement block body.
 * @param {import('../model.js').Requirement} r
 * @param {string} source
 */
export function renderFr(r, source) {
  const lines = [`- **${r.id}**: ${safeMd(r.ears.ears)}${markers(r)}`];
  void source;
  lines.push(`  - *Source*: PRD line ${r.line} - "${safeMd(r.text)}"`);
  const meta = [`*EARS*: ${r.ears.pattern}`];
  if (r.storyIds.length) meta.push(`*Story*: ${r.storyIds.join(', ')}`);
  if (r.priority) meta.push(`*Priority*: ${r.priority}`);
  meta.push(`*Status*: ${r.status === 'ready' ? 'agent-ready' : 'blocked'}`);
  lines.push(`  - ${meta.join(' · ')}`);
  for (const s of r.scenarios.filter((x) => !x.derived)) {
    lines.push(`  - *Acceptance*: ${s.given ? `**Given** ${safeMd(s.given)}, ` : ''}**When** ${safeMd(s.when)}, **Then** ${safeMd(s.then)}`);
  }
  if (r.llm) {
    lines.push(`  - *LLM suggestion (${safeMd(r.llm.provider)}, unverified - not part of the deterministic spec)*: ${safeMd(r.llm.ears)}${r.llm.question ? ` - Ask: ${safeMd(r.llm.question)}` : ''}`);
  }
  return lines.join('\n');
}

/**
 * @param {import('../model.js').UserStory} st
 * @param {number} n
 */
function renderStory(st, n) {
  const lines = [`### User Story ${n} - ${safeMd(st.title)} (Priority: ${st.priority})`, ''];
  lines.push(safeMd(st.text), '');
  const benefit = st.soThat ? `delivers the stated benefit "so that ${safeMd(st.soThat)}"` : 'delivers value [NEEDS CLARIFICATION: the PRD gives no "so that" - why does this matter?]';
  const prio = st.priorityInferred ? 'Inferred from story order in the PRD (no priority given)' : st.prdPriority && st.prdPriority !== st.priority ? `Marked ${st.prdPriority} in the PRD (${st.priority} on the Spec Kit scale)` : `Marked ${st.priority} in the PRD`;
  lines.push(`**Why this priority**: ${prio}${st.soThat ? `; benefit: "${safeMd(st.soThat)}"` : ''}.`, '');
  const actor = /^(a|an|the)\s/i.test(st.actor) ? st.actor : `${/^[aeiou]/i.test(st.actor) ? 'an' : 'a'} ${st.actor}`;
  lines.push(`**Independent Test**: Can be fully tested by having ${safeMd(actor)} ${safeMd(st.want)}, and ${benefit}.`, '');
  lines.push('**Acceptance Scenarios**:', '');
  if (st.scenarios.length) {
    st.scenarios.forEach((s, i) => {
      lines.push(`${i + 1}. ${s.given ? `**Given** ${safeMd(s.given)}, ` : ''}**When** ${safeMd(s.when)}, **Then** ${safeMd(s.then)}`);
    });
  } else {
    lines.push(`1. [NEEDS CLARIFICATION: the PRD gives no acceptance criteria for this story]`);
  }
  if (st.requirementIds.length) lines.push('', `**Requirements**: ${st.requirementIds.join(', ')}`);
  return lines.join('\n');
}

/**
 * Render the Spec Kit spec.md for a compiled model.
 * @param {import('../model.js').Model} model
 * @param {{number:number, source:string, branch?:string}} opts
 * @returns {EmittedFile[]}
 */
export function emitSpecKit(model, opts) {
  const dir = `specs/${pad(opts.number)}-${model.slug}`;
  const s = model.summary;
  const out = [];
  out.push(`# Feature Specification: ${safeMd(model.title)}`, '');
  out.push(`**Feature Branch**: \`${opts.branch ?? `${pad(opts.number)}-${model.slug}`}\``, '');
  out.push(`**Created**: ${today()}`, '');
  out.push('**Status**: Draft', '');
  out.push(`**Input**: PRD \`${safeMd(opts.source)}\` (compiled by spec-bridge)`, '');
  out.push(
    wrap(
      'gap-summary',
      `> **spec-bridge**: ${s.agentReady} of ${s.requirements} requirements agent-ready, ${s.blockers} blocker${s.blockers === 1 ? '' : 's'} (${s.warnings} warning${s.warnings === 1 ? '' : 's'}). ` +
        'Blockers appear as `[NEEDS CLARIFICATION: ...]`. Text between `spec-bridge:begin/end` markers is managed: `spec-bridge sync` reports edits there as drift and never overwrites them silently. Edit freely outside the markers.',
    ),
    '',
  );

  out.push('## User Scenarios & Testing *(mandatory)*', '');
  if (!model.stories.length) {
    out.push(wrap('stories', '[NEEDS CLARIFICATION: the PRD contains no user stories ("As a ..., I want ... so that ...")]'), '');
  }
  const ordered = [...model.stories].sort((a, b) => a.priority.localeCompare(b.priority) || a.line - b.line);
  ordered.forEach((st, i) => {
    out.push(wrap(st.id, renderStory(st, i + 1)), '', '---', '');
  });

  out.push('### Edge Cases', '');
  const edges = [];
  for (const e of model.prd.edgeCases) edges.push(`- ${safeMd(e.text)} *(PRD line ${e.line})*`);
  for (const r of model.requirements.filter((x) => x.ears.pattern === 'unwanted')) edges.push(`- What happens when ${safeMd(r.ears.trigger)}? See ${r.id}.`);
  if (!edges.length) edges.push('- [NEEDS CLARIFICATION: the PRD lists no edge cases or error behaviour]');
  out.push(wrap('edge-cases', edges.join('\n')), '');

  out.push('## Requirements *(mandatory)*', '', '### Functional Requirements', '');
  let lastGroup = null;
  for (const r of model.requirements) {
    const g = r.group ?? (r.category === 'non-functional' ? r.section : null);
    if (g && g !== lastGroup) {
      out.push(`#### ${safeMd(g)}`, '');
      lastGroup = g;
    }
    out.push(wrap(r.id, renderFr(r, opts.source)), '');
  }
  if (!model.requirements.length) out.push('- [NEEDS CLARIFICATION: no requirements found in the PRD]', '');

  out.push('### Key Entities *(include if feature involves data)*', '');
  const ents = model.prd.entities.map((e) => `- **${safeMd(e.name)}**: ${safeMd(e.definition)}`);
  for (const f of model.findings.filter((x) => x.rule === 'undefined-entity')) ents.push(`- **${safeMd(f.excerpt)}**: [NEEDS CLARIFICATION: ${safeMd(f.clarify)}] *(used in ${[f.itemId, ...f.related].join(', ')})*`);
  if (!ents.length) ents.push('- [NEEDS CLARIFICATION: the PRD defines no entities/glossary]');
  out.push(wrap('entities', ents.join('\n')), '');

  out.push('## Success Criteria *(mandatory)*', '', '### Measurable Outcomes', '');
  for (const sc of model.successCriteria) out.push(wrap(sc.id, `- **${sc.id}**: ${safeMd(sc.text)}${markers(sc)}`), '');
  if (!model.successCriteria.length) out.push('- [NEEDS CLARIFICATION: the PRD defines no success metrics]', '');

  out.push('## Assumptions', '');
  const as = [];
  for (const a of model.prd.assumptions) as.push(`- ${safeMd(a.text)}`);
  for (const ng of model.prd.nonGoals) as.push(`- Out of scope: ${safeMd(ng.text)}`);
  if (model.prd.personas.length) as.push(`- Primary users: ${model.prd.personas.map((p) => safeMd(p.text.split(/[—:–-]\s/)[0])).join('; ')}`);
  if (!as.length) as.push('- None stated in the PRD.');
  out.push(wrap('assumptions', as.join('\n')), '');

  const open = model.findings.filter((f) => f.rule === 'open-question');
  if (open.length) {
    out.push('## Open Questions (from PRD)', '');
    out.push(wrap('open-questions', open.map((f) => `- [NEEDS CLARIFICATION: ${safeMd(f.message.replace(/^Open question: /, '').replace(/^"|"$/g, ''))}] *(PRD line ${f.line}${f.itemId !== 'document' ? `, blocks ${f.itemId}` : ''})*`).join('\n')), '');
  }

  out.push('## Review & Acceptance Checklist', '');
  out.push(
    wrap(
      'checklist',
      [
        `- [${s.blockers === 0 ? 'x' : ' '}] No \`[NEEDS CLARIFICATION]\` markers remain (${s.blockers} open)`,
        `- [${s.derivedScenarios === 0 ? 'x' : ' '}] Every requirement has PRD acceptance criteria (${s.derivedScenarios} derived by spec-bridge)`,
        `- [${model.successCriteria.every((x) => x.status === 'ready') && model.successCriteria.length ? 'x' : ' '}] Success criteria are measurable`,
        '- [ ] Requirements are testable and unambiguous (human review)',
        '- [ ] Scope is clearly bounded (human review)',
      ].join('\n'),
    ),
    '',
  );
  return [{ path: `${dir}/spec.md`, content: out.join('\n').replace(/\n{3,}/g, '\n\n') }];
}
