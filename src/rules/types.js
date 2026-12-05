// Shared JSDoc types for gap rules. Rules are plain objects; see CONTRIBUTING.md.

/**
 * @typedef {'blocker'|'warning'} Severity
 * @typedef {'requirement'|'story'|'metric'|'document'} RuleScope
 */
/**
 * @typedef {object} RawFinding
 * @property {string} message        What an agent would trip on.
 * @property {string} [suggestion]   How the PM can fix it.
 * @property {string} [excerpt]      The offending words.
 * @property {string} [itemId]       Only for document-scope rules.
 * @property {number} [line]         Override line (document-scope rules).
 * @property {string[]} [related]    Other item ids involved (e.g. conflicts).
 * @property {string} [clarify]      Text for the [NEEDS CLARIFICATION: ...] marker.
 * @property {Severity} [severityOverride]  Per-finding severity (e.g. unlinked open questions).
 */
/**
 * @typedef {object} Rule
 * @property {string} id
 * @property {string} title
 * @property {Severity} severity     Default severity (overridable via config).
 * @property {RuleScope} scope
 * @property {string} description
 * @property {(item: any, ctx: RuleContext) => RawFinding[]} check
 */
/**
 * @typedef {object} RuleContext
 * @property {import('../model.js').Model} model
 * @property {import('../parse.js').PRD} prd
 * @property {{vagueTerms?: string[], ignoreTerms?: string[], severity?: Record<string,string>, strict?: boolean}} config
 */
export {};
