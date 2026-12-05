// Pairs of statements that contradict each other (different numbers, opposite polarity, or a non-goal).
import { similarity, containment, tokens } from '../util.js';

const UNIT =
  /(\d+(?:\.\d+)?)\s*(%|percent|ms|milliseconds?|s|secs?|seconds?|mins?|minutes?|h|hrs?|hours?|days?|weeks?|months?|years?|users?|seats?|invites?|invitations?|members?|mb|gb|kb|items?|times?|characters?|chars?|attempts?|reminders?|emails?)\b/gi;
const NEG = /\b(not|never|cannot|can't|no|won't|shouldn't|mustn't|disallow(?:ed)?|prevent(?:ed)?|block(?:ed)?|prohibit(?:ed)?|forbid(?:den)?)\b/i;

/** @param {string} u */
function normUnit(u) {
  const x = u.toLowerCase();
  if (/^(ms|milliseconds?)$/.test(x)) return 'ms';
  if (/^(s|secs?|seconds?)$/.test(x)) return 's';
  if (/^(mins?|minutes?)$/.test(x)) return 'min';
  if (/^(h|hrs?|hours?)$/.test(x)) return 'h';
  if (/^(%|percent)$/.test(x)) return '%';
  if (/^chars?|characters?$/.test(x)) return 'char';
  if (/^invit/.test(x)) return 'invite';
  return x.replace(/s$/, '');
}

/** @param {string} text @returns {Map<string, number[]>} */
function quantities(text) {
  const out = new Map();
  for (const m of text.matchAll(UNIT)) {
    const u = normUnit(m[2]);
    out.set(u, [...(out.get(u) ?? []), Number(m[1])]);
  }
  return out;
}

/** @param {string} t */
function acronyms(t) {
  return new Set((t.match(/\b[A-Z]{2,6}\b/g) ?? []).filter((a) => !/^(PRD|MVP|UI|UX|API|URL|ID|AND|OR|THE|SHALL|WHEN|IF|THEN|WHILE|WHERE|TBD|TODO|P\d)$/.test(a)));
}

/** @type {import('./types.js').Rule} */
export default {
  id: 'conflicting-statements',
  title: 'Conflicting statements',
  severity: 'blocker',
  scope: 'document',
  description: 'Two requirements about the same thing with different numbers or opposite polarity, or a requirement that contradicts a non-goal.',
  check(_item, ctx) {
    /** @type {import('./types.js').RawFinding[]} */
    const out = [];
    const reqs = ctx.model.requirements;
    for (let i = 0; i < reqs.length; i++) {
      for (let j = i + 1; j < reqs.length; j++) {
        const a = reqs[i];
        const b = reqs[j];
        const sim = similarity(a.text, b.text);
        const { ratio, overlap } = containment(a.text, b.text);
        if (sim < 0.4 && !(ratio >= 0.5 && overlap >= 3)) continue;
        const qa = quantities(a.text);
        const qb = quantities(b.text);
        let reason = '';
        for (const [u, va] of qa) {
          const vb = qb.get(u);
          if (vb && !vb.some((v) => va.includes(v))) {
            const fmt = (/** @type {number[]} */ v) => `${v.join('/')}${/^[a-z]{3,}$/.test(u) ? ` ${u}${v.some((x) => x !== 1) ? 's' : ''}` : ` ${u}`}`;
            reason = `${fmt(va)} vs ${fmt(vb)}`;
            break;
          }
        }
        if (!reason && sim >= 0.55 && NEG.test(a.text) !== NEG.test(b.text)) reason = 'opposite polarity (one says not/never)';
        if (reason) {
          out.push({
            itemId: b.id,
            related: [a.id],
            message: `Conflicts with ${a.id} (line ${a.line}): ${reason}.`,
            suggestion: `Pick one; delete or reword the other (${a.id}: "${a.text.slice(0, 80)}").`,
            excerpt: reason,
            clarify: `conflicts with ${a.id} (${reason}) - which is correct?`,
          });
        }
      }
    }
    // Requirement vs non-goal. Only distinctive tokens (rare across requirements) count.
    /** @type {Map<string, number>} */
    const df = new Map();
    for (const r of reqs) for (const t of new Set(tokens(r.text))) df.set(t, (df.get(t) ?? 0) + 1);
    for (const ng of ctx.prd.nonGoals) {
      const ngTok = new Set(tokens(ng.text));
      const ngAcr = acronyms(ng.text);
      for (const r of reqs) {
        const rTok = new Set(tokens(r.text));
        let overlap = 0;
        let distinctive = 0;
        for (const t of ngTok) {
          if (!rTok.has(t)) continue;
          overlap++;
          if ((df.get(t) ?? 0) <= 1) distinctive++;
        }
        const contain = ngTok.size ? overlap / ngTok.size : 0;
        const acrHit = [...acronyms(r.text)].some((a) => ngAcr.has(a));
        if ((overlap >= 2 && contain >= 0.5 && distinctive >= 1) || acrHit) {
          out.push({
            itemId: r.id,
            message: `Contradicts non-goal at line ${ng.line}: "${ng.text.slice(0, 80).replace(/[.]+$/, "")}".`,
            suggestion: 'Either remove the requirement or update the Non-goals section.',
            excerpt: ng.text.slice(0, 60),
            clarify: `contradicts non-goal "${ng.text.slice(0, 60)}" (line ${ng.line}) - in or out of scope?`,
          });
        }
      }
    }
    return out;
  },
};
