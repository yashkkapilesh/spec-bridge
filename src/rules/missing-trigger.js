// Time- or event-dependent behaviour with no trigger ("Send reminder emails").
const NEEDS_TRIGGER =
  /\b(automatically|periodically|regularly|reminders?|remind|nudges?|follow[- ]?ups?|digests?|notif(?:y|ies|ication|ications)|alerts?|re-?sync|synchroni[sz]e[sd]?|refresh(?:es|ed)?|expire[sd]?|expiry|clean ?up|purge[sd]?|retr(?:y|ies)|escalate[sd]?|auto-?(?:archive|delete|close)[sd]?)\b/i;
const HAS_TIMING =
  /\d|\b(every|each|daily|weekly|monthly|hourly|nightly|after|before|within|once|immediately|when|whenever|upon|until|on (?:each|every|the)|at (?:the )?(?:end|start)|if)\b/i;

/** @type {import('./types.js').Rule} */
export default {
  id: 'missing-trigger',
  title: 'Missing trigger / timing',
  severity: 'blocker',
  scope: 'requirement',
  description: 'Reminders, notifications, expiry or automation with no event or schedule that triggers them.',
  check(item) {
    if (item.ears.pattern !== 'ubiquitous') return [];
    const m = NEEDS_TRIGGER.exec(item.text);
    if (!m || HAS_TIMING.test(item.text) || /\b(preferences?|settings?|configur\w*|opt[- ]?(in|out))\b/i.test(item.text)) return [];
    return [
      {
        message: `"${m[0]}" implies something happens at a point in time, but no trigger or schedule is given.`,
        suggestion: 'Add the trigger: "WHEN <event>" or a schedule ("3 days after the invite is sent, max 2 reminders").',
        excerpt: m[0],
        clarify: `when does "${m[0]}" happen? - trigger/schedule not specified`,
      },
    ];
  },
};
