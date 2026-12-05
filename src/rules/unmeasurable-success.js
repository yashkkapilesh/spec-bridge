// Success criteria / metrics that cannot be measured.
const NUMBER = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|half|double|triple|zero|all|every|none)\b/i;

/** @type {import('./types.js').Rule} */
export default {
  id: 'unmeasurable-success-criterion',
  title: 'Unmeasurable success criterion',
  severity: 'blocker',
  scope: 'metric',
  description: 'Success metrics without a number, target or threshold.',
  check(item) {
    if (NUMBER.test(item.text)) return [];
    return [
      {
        message: 'Success criterion has no target number, so "done" cannot be verified.',
        suggestion: 'Add a baseline, target and time window, e.g. "from 41% to 60% within 30 days of launch".',
        clarify: 'no measurable target - add baseline, target and time window',
      },
    ];
  },
};
