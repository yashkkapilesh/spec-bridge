// Who is allowed to do this? Passive permissions and actor-less "ability to" statements.
const ABILITY_RE = /^(?:it\s+)?(?:should|must|will|shall|can)?\s*(?:be\s+)?(?:possible|able)\s+to\b|^(?:the\s+)?ability\s+to\b/i;
const PASSIVE_RE =
  /\b(?:can|may|could|should|must|will|shall)\s+(?:also\s+)?be\s+(edited|deleted|removed|revoked|approved|rejected|changed|modified|viewed|seen|accessed|exported|downloaded|shared|cancell?ed|canceled|updated|archived|restored|transferred|assigned|invited|managed|configured|overridden|resent|reassigned|promoted|demoted|disabled|enabled|renamed|unlocked|suspended)\b(?!\s+(?:by|only by)\b)/i;

const IRREGULAR = /** @type {Record<string,string>} */ ({ seen: 'see', overridden: 'override', resent: 'resend', cancelled: 'cancel', canceled: 'cancel', transferred: 'transfer', edited: 'edit', viewed: 'view', exported: 'export', downloaded: 'download', reassigned: 'reassign', assigned: 'assign', restored: 'restore', unlocked: 'unlock', accessed: 'access', suspended: 'suspend', renamed: 'rename', rejected: 'reject' });

/** @param {string} pp past participle */
function base(pp) {
  const w = pp.toLowerCase();
  if (IRREGULAR[w]) return IRREGULAR[w];
  if (w.endsWith('ied')) return w.slice(0, -3) + 'y';
  return w.replace(/d$/, '');
}

/** @type {import('./types.js').Rule} */
export default {
  id: 'missing-actor',
  title: 'Missing actor / permission',
  severity: 'blocker',
  scope: 'requirement',
  description: 'Passive or actor-less statements ("Invites can be revoked") that leave permissions to the agent.',
  check(item) {
    const t = item.text;
    let m;
    if (ABILITY_RE.test(t)) {
      return [
        {
          message: 'No actor: the requirement does not say who can do this.',
          suggestion: 'Name the role(s), e.g. "Workspace admins can ...", and what other roles see.',
          excerpt: t.slice(0, 40),
          clarify: 'which role(s) can do this?',
        },
      ];
    }
    if ((m = PASSIVE_RE.exec(t))) {
      return [
        {
          message: `Passive "${m[0]}" hides who is allowed to do it; an agent will invent the permission model.`,
          suggestion: `State the actor: "<role> can ${base(m[1])} ..." and what happens for other roles.`,
          excerpt: m[0],
          clarify: `who can ${base(m[1])}? - permission not specified`,
        },
      ];
    }
    return [];
  },
};
