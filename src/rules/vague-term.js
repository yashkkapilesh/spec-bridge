// Vague, unmeasurable wording an agent cannot verify.

/** Always vague, even with numbers nearby. */
export const ALWAYS_VAGUE = [
  'intuitive', 'intuitively', 'user-friendly', 'user friendly', 'easy', 'easily', 'simple', 'simply', 'seamless', 'seamlessly',
  'robust', 'flexible', 'modern', 'clean', 'nice', 'beautiful', 'delightful', 'smooth', 'smoothly', 'elegant', 'best-in-class',
  'world-class', 'appropriate', 'appropriately', 'properly', 'as needed', 'as appropriate', 'if necessary', 'where possible',
  'etc', 'and so on', 'and more', 'and/or', 'optimal', 'optimally', 'optimized', 'enhanced', 'improved', 'better', 'best',
  'state-of-the-art', 'effortless', 'effortlessly', 'polished', 'convenient', 'relevant', 'user-centric', 'engaging',
];
/** Vague unless a number/threshold is given. */
export const QUANT_VAGUE = [
  'fast', 'faster', 'quick', 'quickly', 'slow', 'large', 'small', 'many', 'few', 'several', 'some', 'high', 'low', 'soon',
  'recent', 'recently', 'frequent', 'frequently', 'often', 'rarely', 'timely', 'responsive', 'performant', 'scalable',
  'efficient', 'efficiently', 'minimal', 'significant', 'significantly', 'reasonable', 'reasonably', 'sufficient', 'adequate',
  'instantly', 'instant', 'immediately', 'real-time', 'real time', 'lots of', 'a lot of', 'most', 'secure', 'securely', 'reliable', 'reliably',
];

const NUMBER = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|half|zero)\b/i;

/** @param {string} term */
function termRe(term) {
  const e = term.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  return new RegExp(`(^|[^a-z-])(${e})(?![a-z-])`, 'i');
}

/** @type {import('./types.js').Rule} */
export default {
  id: 'vague-term',
  title: 'Vague term',
  severity: 'blocker',
  scope: 'requirement',
  description: 'Adjectives/adverbs like "fast", "intuitive", "seamless" that an agent cannot turn into a test.',
  check(item, ctx) {
    const text = item.text;
    const ignore = new Set((ctx.config.ignoreTerms ?? []).map((t) => t.toLowerCase()));
    const always = [...ALWAYS_VAGUE, ...(ctx.config.vagueTerms ?? [])].filter((t) => !ignore.has(t));
    const quantified = NUMBER.test(text);
    const hits = [];
    for (const t of always) {
      const m = termRe(t).exec(text);
      if (m) hits.push(m[2]);
    }
    if (!quantified) {
      for (const t of QUANT_VAGUE.filter((x) => !ignore.has(x))) {
        const m = termRe(t).exec(text);
        if (m) hits.push(m[2]);
      }
    }
    if (!hits.length) return [];
    const uniq = [...new Set(hits.map((h) => h.toLowerCase()))].slice(0, 3);
    const quoted = uniq.map((h) => `"${h}"`).join(', ');
    return [
      {
        message: `${quoted} is not measurable; an agent will guess what it means.`,
        suggestion: 'Replace with a threshold or observable behaviour (e.g. "within 2 seconds at p95", "in at most 3 clicks").',
        excerpt: uniq.join(', '),
        clarify: `${quoted} is not measurable - specify a threshold or observable behaviour`,
      },
    ];
  },
};
