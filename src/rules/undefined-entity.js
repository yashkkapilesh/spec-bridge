// Domain terms (Title Case phrases) used in requirements but never defined.
import { tokens } from '../util.js';

const COMMON = new Set(
  'google docs,google doc,google sheets,microsoft teams,app store,play store,united states,new york,single sign,customer success,product hunt,the system,acceptance criteria,user story,user stories,open questions,non goals'.split(','),
);

/** @param {string} s */
function norm(s) {
  return s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/s\b/g, '').trim();
}

/**
 * Candidate domain terms in a sentence.
 * @param {string} text
 * @returns {string[]}
 */
export function candidateTerms(text) {
  const out = new Set();
  // Title Case multi-word phrases not at sentence start.
  const re = /(?:^|[^.!?:]\s)((?:[A-Z][a-z0-9]+)(?:[ -](?:[A-Z][a-z0-9]+)){1,3})\b/g;
  for (const m of text.matchAll(re)) {
    const idx = (m.index ?? 0) + m[0].indexOf(m[1]);
    if (idx === 0) continue;
    out.add(m[1]);
  }
  return [...out].filter((t) => !COMMON.has(t.toLowerCase()));
}

/** @type {import('./types.js').Rule} */
export default {
  id: 'undefined-entity',
  title: 'Undefined entity / term',
  severity: 'blocker',
  scope: 'document',
  description: 'Capitalised (Title Case) domain terms used in requirements that are not defined in a Glossary/Entities section or personas.',
  check(_item, ctx) {
    const defined = new Set();
    for (const e of ctx.prd.entities) defined.add(norm(e.name));
    const personaText = ctx.prd.personas.map((p) => p.text).join(' ').toLowerCase();
    const titleNorm = norm(ctx.prd.title);
    const ignore = new Set((ctx.config.ignoreTerms ?? []).map(norm));
    /** @type {Map<string, {term:string, ids:string[], line:number}>} */
    const seen = new Map();
    for (const r of ctx.model.requirements) {
      for (const term of candidateTerms(r.text)) {
        const n = norm(term);
        if (!n || defined.has(n) || ignore.has(n) || titleNorm.includes(n) || personaText.includes(term.toLowerCase())) continue;
        // Defined if every token is a defined entity token (e.g. "Workspace Admin" when "Workspace" and "Admin" defined).
        const toks = tokens(term);
        if (toks.length && toks.every((t) => [...defined].some((d) => d.split(' ').includes(t)))) continue;
        const s = seen.get(n);
        if (s) s.ids.push(r.id);
        else seen.set(n, { term, ids: [r.id], line: r.line });
      }
    }
    return [...seen.values()].map((s) => ({
      itemId: s.ids[0],
      related: s.ids.slice(1),
      line: s.line,
      message: `"${s.term}" is used${s.ids.length > 1 ? ` in ${s.ids.length} requirements` : ''} but never defined.`,
      suggestion: `Add "${s.term}" to a Glossary/Key Entities section: what it is, key attributes, who owns it.`,
      excerpt: s.term,
      clarify: `"${s.term}" is not defined - what is it?`,
    }));
  },
};
