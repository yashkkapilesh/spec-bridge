// Placeholders and undecided items.
export const TBD_RE =
  /\b(TBD|TBC|TBA|TODO|FIXME|XXX)\b|\?{2,}|\bto be (decided|determined|confirmed|defined|agreed|discussed)\b|\[(?:placeholder|insert[^\]]*|link|tk)\]|\b(?:pending|awaiting) (?:decision|legal|review)\b|\bnot (?:yet )?(?:decided|finalised|finalized)\b/i;

/** @type {import('./types.js').Rule} */
export default {
  id: 'tbd',
  title: 'TBD / placeholder',
  severity: 'blocker',
  scope: 'requirement',
  description: 'TBD, TODO, "???", "to be decided" and questions left inside requirements.',
  check(item) {
    const m = TBD_RE.exec(item.text);
    const question = /\?\s*$/.test(item.text);
    if (!m && !question) return [];
    const what = m ? `"${m[0]}"` : 'a question';
    return [
      {
        message: `Requirement contains ${what}; the decision has not been made.`,
        suggestion: 'Decide the value/behaviour or move it to Open Questions and out of scope for this change.',
        excerpt: m ? m[0] : item.text.slice(-40),
        clarify: `undecided (${m ? m[0] : 'open question'}) - decide before implementation`,
      },
    ];
  },
};
