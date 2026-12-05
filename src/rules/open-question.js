// Open questions in the PRD that touch a requirement block it.
import { tokens } from '../util.js';

/** @type {import('./types.js').Rule} */
export default {
  id: 'open-question',
  title: 'Open question',
  severity: 'blocker',
  scope: 'document',
  description: 'Items in an Open Questions section. Linked to the most related requirement (shared terms); unlinked questions are warnings.',
  check(_item, ctx) {
    /** @type {import('./types.js').RawFinding[]} */
    const out = [];
    const reqs = ctx.model.requirements;
    /** @type {Map<string, number>} */
    const df = new Map();
    for (const r of reqs) for (const t of new Set(tokens(r.text))) df.set(t, (df.get(t) ?? 0) + 1);
    const idf = (/** @type {string} */ t) => Math.log((reqs.length + 1) / ((df.get(t) ?? 0) + 0.5));
    for (const q of ctx.prd.openQuestions) {
      const qt = new Set(tokens(q.text));
      let best = null;
      let bestScore = 0;
      let bestShared = 0;
      for (const r of reqs) {
        let s = 0;
        let shared = 0;
        for (const t of new Set(tokens(r.text))) {
          if (!qt.has(t)) continue;
          s += idf(t);
          shared++;
        }
        if (s > bestScore) {
          bestScore = s;
          bestShared = shared;
          best = r;
        }
      }
      const linked = best && bestShared >= 2;
      out.push({
        itemId: linked && best ? best.id : 'document',
        line: q.line,
        message: `Open question: "${q.text.slice(0, 120)}"`,
        suggestion: 'Answer it in the PRD (and delete it from Open Questions) before handing off to an agent.',
        excerpt: q.text.slice(0, 60),
        clarify: `open question: ${q.text.slice(0, 100)}`,
        severityOverride: linked ? undefined : 'warning',
      });
    }
    return out;
  },
};
