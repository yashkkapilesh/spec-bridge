// Deterministic EARS (Easy Approach to Requirements Syntax) rewriter.
// Patterns: ubiquitous, event-driven (WHEN), state-driven (WHILE),
// unwanted behaviour (IF ... THEN), optional feature (WHERE), complex (WHILE + WHEN).
import { lcfirst, titleCase } from './util.js';

/** @typedef {'ubiquitous'|'event'|'state'|'unwanted'|'optional'|'complex'} EarsPattern */
/**
 * @typedef {object} EarsResult
 * @property {string} ears        Full EARS sentence.
 * @property {EarsPattern} pattern
 * @property {string} trigger     Trigger / state / feature clause ('' for ubiquitous).
 * @property {string} state       State clause for complex pattern.
 * @property {string} response    What the system shall do (lower-case verb phrase).
 * @property {string} actor       Actor named in the requirement ('' if none).
 * @property {string} name        Short requirement name (Title Case).
 */

export const SYSTEM = 'THE SYSTEM';

const FAILURE_RE =
  /\b(fail(s|ed|ure|ing)?|errors?|invalid|expired?|unavailable|time[sd]? ?out|declined?|rejected?|denied|exceed(s|ed)?|over (the )?limit|already|duplicates?|missing|offline|lost|unable|not found|incorrect|wrong|revoked|deleted|bounces?|bounced|blocked|unauthori[sz]ed|forbidden|malformed|too (many|large|long))\b/i;
const OPTIONAL_RE = /\b(plan|tier|enabled|disabled|configured|feature flag|flag is|setting is|toggled? on|subscription|sku|edition|add-?on|licen[cs]e|beta)\b/i;
const ROLE_RE =
  /^(?:(?:the|a|an|any|all|each|every|only)\s+)?(?:[\w-]+\s+){0,2}?(users?|admins?|administrators?|owners?|members?|guests?|customers?|managers?|editors?|viewers?|invitees?|inviters?|operators?|developers?|pms?|buyers?|sellers?|visitors?|teammates?|people|staff|employees?|approvers?|reviewers?|recipients?|senders?|agents?|moderators?|authors?|clients?|accountants?|leads?)$/i;
const SYSTEM_SUBJ =
  /^(?:then\s+)?(?:the\s+)?(?:system|app|application|product|platform|service|server|backend|frontend|ui|tool|api|software|feature|we|it)\s+(must|shall|should|will|needs? to|has to|is required to|can|cannot|can't|may)\s+(not\s+|never\s+)?(.+)$/i;
const MODAL = '(?:must|shall|should|will|needs? to|need to|has to|have to|is required to|are required to)';

/** Common verbs (base form) used to spot imperative fragments and statements. */
const VERBS = new Set(
  (
    'accept add allow alert apply approve archive assign attach auto-save block calculate cancel capture change charge check choose clear close collect configure confirm connect copy create deactivate decline delete deliver deny detect disable display download duplicate edit email enable enforce ensure export expire fetch filter flag generate grant hide highlight import include indicate inform invite keep label let limit link list load lock log mark merge migrate move notify open paginate pause persist post preserve prevent preview print process prompt provide publish queue rate-limit read receive record redirect refresh reject remember remind remove rename render reorder replace report request require resend reset resize restore retain retry return revoke route save schedule search select send set share show sign sort start stop store submit suggest support suspend sync track transfer trigger undo unlock update upload validate verify view warn'
  ).split(' '),
);
const STATE_VERBS = new Set('is are has have was were becomes become remains remain appears appear contains contain includes include expires expire shows show displays display lasts last stays stay equals match matches'.split(' '));

/**
 * Third-person singular / plural verb form.
 * @param {string} verb
 * @param {boolean} plural
 */
export function conjugate(verb, plural = false) {
  if (plural) return verb;
  const v = verb.toLowerCase();
  const irregular = /** @type {Record<string,string>} */ ({ be: 'is', have: 'has', do: 'does', go: 'goes', not: 'not' });
  if (irregular[v]) return irregular[v];
  if (/(s|sh|ch|x|z|o)$/.test(v)) return verb + 'es';
  if (/[^aeiou]y$/.test(v)) return verb.slice(0, -1) + 'ies';
  return verb + 's';
}

/** @param {string} subject */
function isPlural(subject) {
  const subj = subject.replace(/\([^)]*\)/g, ' ').trim();
  const last = subj.split(/\s+/).pop() ?? '';
  return /^(all|both|many|multiple)\b/i.test(subj) || /\band\b/i.test(subj) || (/s$/i.test(last) && !/(ss|us|is)$/i.test(last)) || /^(people|staff|data)$/i.test(last);
}

/** @param {string} s */
function tidy(s) {
  return s.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/[.;:,\s]+$/, '').trim();
}

/** @param {string} phrase */
function baseVerb(phrase) {
  const [first, ...rest] = phrase.split(' ');
  const f = first.toLowerCase();
  let base = first;
  if (/ies$/.test(f) && VERBS.has(f.slice(0, -3) + 'y')) base = first.slice(0, -3) + 'y';
  else if (/es$/.test(f) && VERBS.has(f.slice(0, -2))) base = first.slice(0, -2);
  else if (/s$/.test(f) && VERBS.has(f.slice(0, -1))) base = first.slice(0, -1);
  else if (f === 'sees') base = 'see';
  else if (f === 'gets') base = 'get';
  return [base, ...rest].join(' ');
}

/**
 * Convert a clause into a "THE SYSTEM SHALL <response>" verb phrase.
 * @param {string} clause
 * @returns {{response:string, actor:string}}
 */
export function toResponse(clause) {
  const c = tidy(clause).replace(/^(?:then|and)\s+/i, '');
  const parts = c
    .split(/;\s+|\.\s+(?=[A-Z])/)
    .flatMap((p) => p.split(/,?\s+but\s+(?=(?:cannot|can't|must|should|may|will|can|not|never|is|are)\b)/i))
    .map((p) => tidy(p))
    .filter(Boolean);
  if (parts.length <= 1) return clauseResponse(c);
  /** @type {string[]} */ const responses = [];
  let actor = '';
  let subject = '';
  for (const p of parts) {
    const startsWithModal = /^(cannot|can't|must|should|may|will|can|not|never|is|are)\b/i.test(p);
    const r = clauseResponse(startsWithModal && subject ? `${subject} ${p}` : p);
    responses.push(r.response);
    actor = actor || r.actor;
    const sm = /^(.+?)\s+(?:must|shall|should|will|can|cannot|can't|may|is|are|needs? to|has to)\b/i.exec(p);
    if (sm) subject = sm[1];
  }
  return { response: responses.join(' and '), actor };
}

/**
 * Single-clause conversion.
 * @param {string} c
 * @returns {{response:string, actor:string}}
 */
function clauseResponse(c) {
  let m;
  if ((m = /^(?:it\s+)?(?:should|must|will|shall)?\s*(?:be\s+)?(?:possible|able)\s+to\s+(.+)$/i.exec(c)) || (m = /^(?:the\s+)?ability\s+to\s+(.+)$/i.exec(c))) {
    return { response: `allow users to ${lcfirst(m[1])}`, actor: '' };
  }
  if ((m = SYSTEM_SUBJ.exec(c))) {
    const neg = !!m[2] || /^(cannot|can't)$/i.test(m[1]);
    let rest = m[3];
    if (/^(can|may)$/i.test(m[1]) && !neg) rest = rest.replace(/^be able to\s+/i, '');
    return { response: (neg ? 'not ' : '') + lcfirst(rest), actor: '' };
  }
  if ((m = /^(?:the\s+)?(?:system|app|application|product|platform|service)\s+(\w+?)(e?s)\s+(.+)$/i.exec(c)) && (VERBS.has(m[1].toLowerCase()) || VERBS.has((m[1] + 'e').toLowerCase()))) {
    const v = VERBS.has(m[1].toLowerCase()) ? m[1] : m[1] + 'e';
    return { response: `${v.toLowerCase()} ${m[3]}`, actor: '' };
  }
  if ((m = /^(.+?)\s+(?:must|should|shall|will|can|could|may)\s+(?:also\s+)?be able to\s+(.+)$/i.exec(c)) || (m = /^(.+?)\s+(?:is|are)\s+able to\s+(.+)$/i.exec(c))) {
    return { response: `allow ${lcfirst(m[1])} to ${lcfirst(m[2])}`, actor: lcfirst(m[1]) };
  }
  if ((m = /^(.+?)\s+(cannot|can't|can not|may not|must not|must never|should not|should never|shall not|will not|won't)\s+(.+)$/i.exec(c))) {
    const subj = m[1];
    if (ROLE_RE.test(subj)) return { response: `not allow ${lcfirst(subj)} to ${lcfirst(m[3])}`, actor: lcfirst(subj) };
    const rest = m[3];
    if (/^be\s/i.test(rest)) return { response: `ensure that ${lcfirst(subj)} ${isPlural(subj) ? 'are' : 'is'} not ${rest.slice(3)}`, actor: '' };
    return { response: `ensure that ${lcfirst(subj)} ${isPlural(subj) ? 'do' : 'does'} not ${rest}`, actor: '' };
  }
  if ((m = /^(.+?)\s+(can|may|could)\s+(?:also\s+)?(.+)$/i.exec(c))) {
    if (ROLE_RE.test(m[1])) return { response: `allow ${lcfirst(m[1])} to ${lcfirst(m[3])}`, actor: lcfirst(m[1]) };
    return { response: `ensure that ${lcfirst(m[1])} can ${m[3]}`, actor: '' };
  }
  if ((m = new RegExp(`^(.+?)\\s+${MODAL}\\s+(always\\s+)?(.+)$`, 'i').exec(c))) {
    const subj = m[1];
    const always = m[2] ? 'always ' : '';
    const rest = m[3];
    if (ROLE_RE.test(subj)) return { response: `require ${lcfirst(subj)} to ${lcfirst(rest)}`, actor: lcfirst(subj) };
    if (/^there$/i.test(subj)) return { response: `provide ${rest.replace(/^be\s+/i, '')}`, actor: '' };
    if (/^be\s/i.test(rest)) return { response: `ensure that ${lcfirst(subj)} ${isPlural(subj) ? 'are' : 'is'} ${always}${rest.slice(3)}`, actor: '' };
    const [v, ...more] = rest.split(' ');
    return { response: `ensure that ${lcfirst(subj)} ${always}${conjugate(v, isPlural(subj))} ${more.join(' ')}`.trim(), actor: '' };
  }
  if ((m = /^let\s+(.+?)\s+(\w+)\s+(.*)$/i.exec(c)) && ROLE_RE.test(m[1])) {
    return { response: `allow ${lcfirst(m[1])} to ${m[2]} ${m[3]}`.trim(), actor: lcfirst(m[1]) };
  }
  const words = c.split(' ');
  const first = words[0].toLowerCase();
  if (VERBS.has(first) && !(words[1] && STATE_VERBS.has(words[1].toLowerCase()))) {
    return { response: first === 'let' ? 'allow ' + words.slice(1).join(' ') : lcfirst(c), actor: '' };
  }
  // Statement with a role subject: "Admins see pending invites" -> allow admins to see ...
  for (let i = 1; i < Math.min(words.length, 5); i++) {
    const subj = words.slice(0, i).join(' ');
    const w = words[i].toLowerCase();
    const isVerb = VERBS.has(w) || VERBS.has(w.replace(/s$/, '')) || VERBS.has(w.replace(/es$/, '')) || /^(see|sees|get|gets|lose|loses)$/.test(w);
    if (ROLE_RE.test(subj) && isVerb) {
      const bare = !/^(the|a|an|each|every|this|that)\s/i.test(subj) && isPlural(subj);
      if (bare && !/^(receive|get|lose)s?$/.test(w)) return { response: `allow ${lcfirst(subj)} to ${baseVerb(words.slice(i).join(' '))}`, actor: lcfirst(subj) };
      return { response: `ensure that ${lcfirst(c)}`, actor: lcfirst(subj) };
    }
  }
  const verbish = (/** @type {string} */ w) => {
    const x = w.toLowerCase();
    return STATE_VERBS.has(x) || /^(is|are|was|were|has|have|gets?)$/.test(x) || (/s$/.test(x) && (VERBS.has(x.slice(0, -1)) || VERBS.has(x.slice(0, -2))));
  };
  if (words.slice(1, 7).some(verbish)) {
    return { response: `ensure that ${lcfirst(c)}`, actor: '' };
  }
  if (/^(support|provide)\b/i.test(c)) return { response: lcfirst(c), actor: '' };
  return { response: `provide ${lcfirst(c)}`, actor: '' };
}

/**
 * Pick a pattern for a conditional clause introduced by "if".
 * @param {string} cond
 * @returns {EarsPattern}
 */
function ifPattern(cond) {
  if (OPTIONAL_RE.test(cond) && !FAILURE_RE.test(cond)) return 'optional';
  if (FAILURE_RE.test(cond) || /\bnot\b|n't\b/.test(cond)) return 'unwanted';
  return 'event';
}

/**
 * Split off a leading or trailing condition.
 * @param {string} text
 * @returns {{pattern: EarsPattern, cond: string, main: string}}
 */
export function splitCondition(text) {
  const t = tidy(text);
  let m;
  if ((m = /^(?:while|whilst|during|as long as)\s+(.+?),\s*(.+)$/i.exec(t))) return { pattern: 'state', cond: m[1], main: m[2] };
  if ((m = /^(?:when|whenever|once|upon|as soon as|after)\s+(.+?),\s*(?:then\s+)?(.+)$/i.exec(t))) return { pattern: 'event', cond: m[1], main: m[2] };
  if ((m = /^on\s+([\w\s-]{2,40}?),\s*(.+)$/i.exec(t))) return { pattern: 'event', cond: m[1], main: m[2] };
  if ((m = /^(?:if|in case|in the event that|should)\s+(.+?),\s*(?:then\s+)?(.+)$/i.exec(t))) return { pattern: ifPattern(m[1]), cond: m[1], main: m[2] };
  if ((m = /^(?:where|for|on)\s+(.+?),\s*(.+)$/i.exec(t)) && OPTIONAL_RE.test(m[1])) return { pattern: 'optional', cond: m[1], main: m[2] };
  if ((m = /^(?:unless)\s+(.+?),\s*(.+)$/i.exec(t))) return { pattern: 'unwanted', cond: `${m[1]} is not the case`, main: m[2] };
  if ((m = /^(.+?),?\s+\b(?:when|whenever|once|upon|as soon as)\s+(.+)$/i.exec(t)) && m[1].split(' ').length >= 2) return { pattern: 'event', cond: m[2], main: m[1] };
  if ((m = /^(.+?),?\s+\b(?:while|whilst|during)\s+(.+)$/i.exec(t)) && m[1].split(' ').length >= 2 && !/\bduring\b/i.test(m[0].slice(0, m[1].length))) return { pattern: 'state', cond: m[2], main: m[1] };
  if ((m = /^(.+?),?\s+\b(?:if|in case)\s+(.+)$/i.exec(t)) && m[1].split(' ').length >= 2) return { pattern: ifPattern(m[2]), cond: m[2], main: m[1] };
  if ((m = /^(.+?),?\s+\bin case of\s+(.+)$/i.exec(t))) return { pattern: 'unwanted', cond: `${m[2]} occurs`, main: m[1] };
  return { pattern: 'ubiquitous', cond: '', main: t };
}

/**
 * Short Title Case name for a requirement, derived from its response.
 * @param {string} response
 */
export function requirementName(response) {
  let r = response
    .replace(/^not allow (.+?) to /, '$1 cannot ')
    .replace(/^not /, 'do not ')
    .replace(/^(allow|require) (.+?) to /, '')
    .replace(/^ensure that /, '')
    .replace(/^(provide|support) /, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[“”"]/g, '');
  r = r.split(/\s+(?:and ensure that|and)\s+|[;,(]|\s+-\s+/)[0];
  const words = r.split(/\s+/).filter(Boolean);
  const stopAt = words.findIndex((w, i) => i >= 2 && /^(by|from|with|without|showing|containing|including|via|using|so|when|if|unless|until|for)$/i.test(w));
  let cut = words.slice(0, Math.min(7, stopAt > 0 ? stopAt : 7));
  while (cut.length > 2 && /^(a|an|the|of|to|and|or|for|with|by|in|on|at|from|via|that|within|after|before|their|its)$/i.test(cut[cut.length - 1])) cut.pop();
  return titleCase(cut.join(' ').replace(/[,.;:]+$/, '')) || 'Requirement';
}

/**
 * Rewrite a requirement into EARS form, deterministically.
 * @param {string} text  Requirement text (already cleaned of Markdown).
 * @returns {EarsResult}
 */
export function toEars(text) {
  const t = tidy(text);
  // Already EARS? Normalise keywords and keep.
  const already = /^(WHEN|WHILE|IF|WHERE)\b(.+?),\s*(?:THEN\s+)?THE\s+([A-Z][A-Z\s-]*?)\s+SHALL\s+(.+)$/.exec(t) || /^THE\s+([A-Z][A-Z\s-]*?)\s+SHALL\s+(.+)$/.exec(t);
  if (already) {
    if (already.length === 3) {
      const response = tidy(already[2]);
      return finish('ubiquitous', '', '', response, '');
    }
    const kw = already[1];
    const pattern = /** @type {EarsPattern} */ ({ WHEN: 'event', WHILE: 'state', IF: 'unwanted', WHERE: 'optional' }[kw]);
    return finish(pattern, tidy(already[2]), '', tidy(already[4]), '');
  }
  const outer = splitCondition(t);
  if (outer.pattern === 'state') {
    const inner = splitCondition(outer.main);
    if (inner.pattern === 'event') {
      const { response, actor } = toResponse(inner.main);
      return finish('complex', inner.cond, outer.cond, response, actor);
    }
  }
  const { response, actor } = toResponse(outer.main);
  return finish(outer.pattern, outer.cond, '', response, actor);
}

/**
 * @param {EarsPattern} pattern
 * @param {string} cond
 * @param {string} state
 * @param {string} response
 * @param {string} actor
 * @returns {EarsResult}
 */
function finish(pattern, cond, state, response, actor) {
  const trigger = lcfirst(tidy(cond));
  const resp = tidy(response);
  let ears;
  switch (pattern) {
    case 'event':
      ears = `WHEN ${trigger}, ${SYSTEM} SHALL ${resp}.`;
      break;
    case 'state':
      ears = `WHILE ${trigger}, ${SYSTEM} SHALL ${resp}.`;
      break;
    case 'unwanted':
      ears = `IF ${trigger}, THEN ${SYSTEM} SHALL ${resp}.`;
      break;
    case 'optional':
      ears = `WHERE ${trigger}, ${SYSTEM} SHALL ${resp}.`;
      break;
    case 'complex':
      ears = `WHILE ${lcfirst(tidy(state))}, WHEN ${trigger}, ${SYSTEM} SHALL ${resp}.`;
      break;
    default:
      ears = `${SYSTEM} SHALL ${resp}.`;
  }
  return { ears, pattern, trigger, state: lcfirst(tidy(state)), response: resp, actor, name: requirementName(resp) };
}

/**
 * Third-person "the system ..." sentence for THEN clauses.
 * @param {string} response
 */
export function thenClause(response) {
  if (/^ensure that /.test(response)) return response.replace(/^ensure that /, '');
  if (/^not /.test(response)) return `the system does not ${response.slice(4)}`;
  const [v, ...rest] = response.split(' ');
  return `the system ${conjugate(v)} ${rest.join(' ')}`.trim();
}

/**
 * @typedef {object} Scenario
 * @property {string} name
 * @property {string} given
 * @property {string} when
 * @property {string} then
 * @property {boolean} derived  true when generated from the requirement (no PRD criteria).
 * @property {number} [line]
 */

/**
 * Parse an acceptance criterion into Given/When/Then parts.
 * @param {string} text
 * @returns {{given:string, when:string, then:string}|null}
 */
export function parseGwt(text) {
  const t = tidy(text.replace(/^(?:AC\d*|acceptance criteri(?:on|a)|scenario)\s*[:.-]\s*/i, ''));
  const m = /^(?:given\s+(.+?),?\s+)?when\s+(.+?),?\s+then\s+(.+)$/i.exec(t);
  if (m) return { given: tidy(m[1] || ''), when: tidy(m[2]), then: tidy(m[3]) };
  return null;
}

/**
 * Build scenarios for a requirement: from PRD criteria if present, else derived from EARS.
 * @param {EarsResult} e
 * @param {{text:string, line:number}[]} criteria
 * @returns {Scenario[]}
 */
export function buildScenarios(e, criteria) {
  /** @type {Scenario[]} */ const out = [];
  for (const c of criteria) {
    const g = parseGwt(c.text);
    if (g) out.push({ name: scenarioName(g.when), given: g.given, when: g.when, then: g.then, derived: false, line: c.line });
    else {
      const clean = tidy(c.text.replace(/^(?:AC\d*|acceptance criteri(?:on|a))\s*[:.-]\s*/i, ''));
      out.push({ name: scenarioName(clean), given: '', when: defaultWhen(e), then: clean, derived: false, line: c.line });
    }
  }
  if (out.length) return out;
  return [{ name: e.name, given: e.state || '', ...derivedWhenThen(e), derived: true }];
}

/** @param {EarsResult} e */
function derivedWhenThen(e) {
  const m = /^allow (.+?) to (.+?)(?: and ensure that (.+))?$/.exec(e.response);
  if (m && !e.trigger) {
    const [verb, ...rest] = m[2].split(' ');
    const action = `${m[1]} ${conjugate(verb, isPlural(m[1]))} ${rest.join(' ')}`.trim();
    return { when: action, then: m[3] ?? 'the system permits the action' };
  }
  return { when: defaultWhen(e), then: thenClause(e.response) };
}

/** @param {EarsResult} e */
function defaultWhen(e) {
  if (e.trigger) return e.trigger;
  const m = /^(?:allow|require) (.+?) to (.+)$/.exec(e.response);
  if (m) return `${m[1]} attempt${isPlural(m[1]) ? '' : 's'} to ${m[2]}`;
  return 'the behaviour is exercised';
}

/** @param {string} s */
function scenarioName(s) {
  const words = tidy(s).split(/\s+/).slice(0, 7);
  while (words.length > 2 && /^(a|an|the|of|to|and|or|for|with|by|in|on|at|is|are)$/i.test(words[words.length - 1])) words.pop();
  return titleCase(words.join(' ').replace(/[,.;:]+$/, '')) || 'Scenario';
}
