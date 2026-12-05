// Plain-language wording shared by every report surface.

/** @typedef {import('../model.js').Summary} Summary */

const pl = (/** @type {number} */ n, /** @type {string} */ one, /** @type {string} */ many = one + 's') => (n === 1 ? one : many);

/**
 * The finding, used as the title of the report and the share card.
 * @param {Summary} s
 */
export function finding(s) {
  if (!s.requirements) return 'No requirements found in this PRD';
  if (!s.blocked) return s.requirements === 1 ? 'The one requirement is agent-ready' : `All ${s.requirements} requirements are agent-ready`;
  return `${s.agentReady} of ${s.requirements} requirements are agent-ready`;
}

/**
 * One sentence of context under the finding.
 * @param {Summary} s
 */
export function lede(s) {
  if (!s.requirements) return 'spec-bridge found no requirement statements. Add a Requirements section with one requirement per bullet, then run it again.';
  if (s.blocked) {
    const rest = s.blocked === s.requirements ? (s.blocked === 1 ? 'the only requirement' : `all ${s.blocked} requirements`) : s.blocked === 1 ? 'the remaining one' : `the other ${s.blocked}`;
    return `${s.blockers} ${pl(s.blockers, 'blocker')} ${s.blockers === 1 ? 'holds' : 'hold'} back ${rest}. Resolve ${s.blockers === 1 ? 'it' : 'them'} in the PRD before a coding agent starts.`;
  }
  if (s.blockers) return `${s.blockers} ${pl(s.blockers, 'blocker')} ${s.blockers === 1 ? 'remains' : 'remain'} in the success criteria or stories.`;
  if (s.warnings) return `No blockers. ${s.warnings} ${pl(s.warnings, 'warning')} ${s.warnings === 1 ? 'is' : 'are'} worth a look before handoff.`;
  return 'No blockers and no warnings.';
}

/** Why each rule matters, in the PM's words. */
export const WHY = /** @type {Record<string, string>} */ ({
  'vague-term': 'An agent cannot turn an adjective into a test, so it will pick its own threshold.',
  'missing-trigger': 'Something is meant to happen at a point in time, but nothing says when.',
  'conflicting-statements': 'Two parts of the PRD disagree; an agent will silently pick one.',
  'missing-actor': 'Nobody is named as allowed to do this, so the agent will invent the permission model.',
  'undefined-entity': 'A domain term is used but never defined.',
  tbd: 'The decision has not been made yet.',
  'unmeasurable-success-criterion': 'Without a target number, nobody can tell when the feature is done.',
  'open-question': 'The PRD itself says this is still undecided.',
  'no-acceptance-criteria': 'spec-bridge derived a scenario from the requirement text; a real acceptance criterion would be stronger.',
});

/** Readable EARS pattern names. */
export const PATTERN = /** @type {Record<string, string>} */ ({
  ubiquitous: 'ubiquitous',
  event: 'event-driven',
  state: 'state-driven',
  unwanted: 'unwanted behaviour',
  optional: 'optional feature',
  complex: 'complex',
});

/**
 * "21 ubiquitous, 4 event-driven and 1 optional feature"
 * @param {Record<string, number>} byPattern
 */
export function patternSentence(byPattern) {
  const parts = Object.entries(byPattern)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k, v]) => `${v} ${PATTERN[k] ?? k}`);
  if (parts.length < 2) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

export { pl };
