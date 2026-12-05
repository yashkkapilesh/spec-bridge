// Requirement with no acceptance criteria in the PRD (scenario had to be derived).

/** @type {import('./types.js').Rule} */
export default {
  id: 'no-acceptance-criteria',
  title: 'No acceptance criteria',
  severity: 'warning',
  scope: 'requirement',
  description: 'The PRD gives no acceptance criteria; spec-bridge derived a scenario from the EARS statement. Blocker with --strict.',
  check(item) {
    if (item.criteria.length) return [];
    return [
      {
        message: 'No acceptance criteria in the PRD; the scenario was derived from the requirement text.',
        suggestion: 'Add at least one Given/When/Then example, including the failure case.',
        clarify: 'acceptance criteria not provided - confirm the derived scenario',
      },
    ];
  },
};
