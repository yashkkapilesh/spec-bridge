// Rule registry. To add a rule: create a file exporting a Rule (see types.js) and add it here.
import vagueTerm from './vague-term.js';
import tbd from './tbd.js';
import missingActor from './missing-actor.js';
import missingTrigger from './missing-trigger.js';
import noAcceptanceCriteria from './no-acceptance-criteria.js';
import unmeasurableSuccess from './unmeasurable-success.js';
import conflictingStatements from './conflicting-statements.js';
import undefinedEntity from './undefined-entity.js';
import openQuestion from './open-question.js';

/** @type {import('./types.js').Rule[]} */
export const RULES = [tbd, vagueTerm, missingActor, missingTrigger, conflictingStatements, undefinedEntity, openQuestion, unmeasurableSuccess, noAcceptanceCriteria];

/** @param {string} id */
export function getRule(id) {
  return RULES.find((r) => r.id === id);
}
