// Compiler core: PRD model -> normalised, ID'd, EARS-rewritten requirements + gap findings.
import { toEars, buildScenarios } from './ears.js';
import { RULES } from './rules/index.js';
import { hash, similarity, slugify, pad } from './util.js';

/**
 * @typedef {object} Finding
 * @property {string} ref           G-001 ...
 * @property {string} rule          Rule id.
 * @property {string} title         Rule title.
 * @property {'blocker'|'warning'} severity
 * @property {string} itemId        FR-001 / SC-001 / US1 / document
 * @property {number} line          Source line.
 * @property {string} message
 * @property {string} suggestion
 * @property {string} excerpt
 * @property {string[]} related
 * @property {string} clarify
 */
/**
 * @typedef {object} Requirement
 * @property {string} id
 * @property {string} text          Normalised PRD text (trace).
 * @property {string} hash          Hash of normalised PRD text.
 * @property {number} line
 * @property {number} endLine
 * @property {string} section
 * @property {string|null} group
 * @property {string} capability    OpenSpec capability slug.
 * @property {string|null} priority
 * @property {'functional'|'non-functional'} category
 * @property {import('./ears.js').EarsResult} ears
 * @property {{text:string,line:number}[]} criteria
 * @property {import('./ears.js').Scenario[]} scenarios
 * @property {string[]} storyIds
 * @property {Finding[]} findings
 * @property {'ready'|'blocked'} status
 * @property {{provider:string, model:string, ears:string, question:string}|null} llm
 */
/**
 * @typedef {object} UserStory
 * @property {string} id
 * @property {string} title
 * @property {string} text
 * @property {string} hash
 * @property {number} line
 * @property {string} actor
 * @property {string} want
 * @property {string} soThat
 * @property {string} priority      P1..P3 (Spec Kit scale)
 * @property {string|null} prdPriority  Priority as written in the PRD.
 * @property {boolean} priorityInferred
 * @property {{text:string,line:number}[]} criteria
 * @property {import('./ears.js').Scenario[]} scenarios
 * @property {string[]} requirementIds
 */
/**
 * @typedef {object} SuccessCriterion
 * @property {string} id
 * @property {string} text
 * @property {string} hash
 * @property {number} line
 * @property {Finding[]} findings
 * @property {'ready'|'blocked'} status
 */
/**
 * @typedef {object} Model
 * @property {string} title
 * @property {string} slug
 * @property {string} changeId
 * @property {string} sourceName
 * @property {string} format
 * @property {string} sourceHash
 * @property {Requirement[]} requirements
 * @property {UserStory[]} stories
 * @property {SuccessCriterion[]} successCriteria
 * @property {Finding[]} findings
 * @property {import('./parse.js').PRD} prd
 * @property {Summary} summary
 */
/**
 * @typedef {object} Summary
 * @property {number} requirements
 * @property {number} agentReady
 * @property {number} blocked
 * @property {number} blockers
 * @property {number} warnings
 * @property {number} stories
 * @property {number} successCriteria
 * @property {number} scenarios
 * @property {number} derivedScenarios
 * @property {Record<string, number>} byRule
 * @property {Record<string, number>} byPattern
 * @property {number} readiness   0..100
 */
/**
 * @typedef {object} PriorIds  Previously assigned IDs (from lock file) for stable numbering.
 * @property {{id:string, text:string, hash:string}[]} [FR]
 * @property {{id:string, text:string, hash:string}[]} [US]
 * @property {{id:string, text:string, hash:string}[]} [SC]
 */
/**
 * @typedef {object} CompileOptions
 * @property {PriorIds} [prior]
 * @property {boolean} [strict]
 * @property {{vagueTerms?: string[], ignoreTerms?: string[], severity?: Record<string,string>}} [config]
 * @property {string} [name]  Override feature slug.
 */

const VERB_START = /^(add|update|remove|improve|support|enable|introduce|refactor|migrate|fix|allow|create|launch|redesign|replace|deprecate)-/;

/**
 * Normalise text for hashing/matching (case/space-insensitive).
 * @param {string} t
 */
export function normText(t) {
  return t.toLowerCase().replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
}

/**
 * Assign stable IDs: explicit IDs first, then exact hash match against prior IDs,
 * then best similarity match (>= 0.5), then fresh numbers after the highest known.
 * @param {{text:string, explicitId?:string|null}[]} items
 * @param {{id:string, text:string, hash:string}[]} prior
 * @param {(n:number)=>string} makeId
 * @returns {string[]}
 */
export function assignIds(items, prior, makeId) {
  /** @type {(string|null)[]} */ const ids = items.map(() => null);
  const used = new Set();
  const num = (/** @type {string} */ id) => Number((/(\d+)$/.exec(id) ?? [0, 0])[1]);
  items.forEach((it, i) => {
    if (it.explicitId && !used.has(it.explicitId)) {
      ids[i] = it.explicitId;
      used.add(it.explicitId);
    }
  });
  const hashes = items.map((it) => hash(normText(it.text)));
  items.forEach((_, i) => {
    if (ids[i]) return;
    const p = prior.find((x) => !used.has(x.id) && x.hash === hashes[i]);
    if (p) {
      ids[i] = p.id;
      used.add(p.id);
    }
  });
  /** @type {{i:number, id:string, s:number}[]} */ const cands = [];
  items.forEach((it, i) => {
    if (ids[i]) return;
    for (const p of prior) {
      if (used.has(p.id)) continue;
      const s = similarity(it.text, p.text);
      if (s >= 0.5) cands.push({ i, id: p.id, s });
    }
  });
  cands.sort((a, b) => b.s - a.s || a.i - b.i);
  for (const c of cands) {
    if (ids[c.i] || used.has(c.id)) continue;
    ids[c.i] = c.id;
    used.add(c.id);
  }
  let next = Math.max(0, ...prior.map((p) => num(p.id)), ...[...used].map(num));
  return ids.map((id) => {
    if (id) return id;
    let candidate;
    do candidate = makeId(++next);
    while (used.has(candidate));
    used.add(candidate);
    return candidate;
  });
}

/**
 * @param {string|null} group
 * @param {string} section
 * @param {string} slug
 */
function capabilityFor(group, section, slug) {
  if (group) return slugify(group.replace(/^\d+(\.\d+)*\s*/, ''), 40);
  const generic = /^(\d+(\.\d+)*\s*)?((functional|product|feature|core|key|detailed|mvp)\s+)?(requirements?|features?|scope|functionality|specifications?)$/i;
  if (section && !generic.test(section.trim())) return slugify(section.replace(/^\d+(\.\d+)*\s*/, '').replace(/\brequirements?\b/i, ''), 40) || slug;
  return slug;
}

/**
 * Compile a parsed PRD into the spec model with findings.
 * @param {import('./parse.js').PRD} prd
 * @param {CompileOptions} [opts]
 * @returns {Model}
 */
export function compile(prd, opts = {}) {
  const config = opts.config ?? {};
  const slug = opts.name ? slugify(opts.name) : slugify(prd.title);
  const changeId = VERB_START.test(slug + '-') ? slug : `add-${slug}`;
  const prior = opts.prior ?? {};

  // Requirements
  const frIds = assignIds(prd.requirements, prior.FR ?? [], (n) => `FR-${pad(n)}`);
  /** @type {Requirement[]} */
  const requirements = prd.requirements.map((r, i) => {
    const ears = toEars(r.text);
    return {
      id: frIds[i],
      text: r.text,
      hash: hash(normText(r.text)),
      line: r.line,
      endLine: r.endLine,
      section: r.section,
      group: r.group,
      capability: capabilityFor(r.group, r.section, slug),
      priority: r.priority,
      category: r.category,
      ears,
      criteria: [...r.criteria],
      scenarios: [],
      storyIds: [],
      findings: [],
      status: 'ready',
      llm: null,
    };
  });

  // Stories
  const usIds = assignIds(prd.stories, prior.US ?? [], (n) => `US${n}`);
  const hasP0 = prd.stories.some((s) => s.priority === 'P0');
  /** @type {UserStory[]} */
  const stories = prd.stories.map((s, i) => {
    let priority = s.priority;
    let inferred = false;
    if (priority) {
      const n = Math.min(3, Number(priority.slice(1)) + (hasP0 ? 1 : 0));
      priority = `P${Math.max(1, n)}`;
    } else {
      priority = `P${Math.min(3, i + 1)}`;
      inferred = true;
    }
    const title = s.title || shortTitle(s.want);
    return {
      id: usIds[i],
      title,
      text: s.text,
      hash: hash(normText(s.text)),
      line: s.line,
      actor: s.actor,
      want: s.want,
      soThat: s.soThat,
      priority,
      prdPriority: s.priority,
      priorityInferred: inferred,
      criteria: [...s.criteria],
      scenarios: [],
      requirementIds: [],
    };
  });

  // Standalone acceptance criteria -> best matching requirement or story.
  for (const ac of prd.acceptance) {
    let best = null;
    let bestScore = 0;
    for (const r of requirements) {
      let s = similarity(ac.text, r.text);
      if (ac.group && r.group && similarity(ac.group, r.group) > 0.5) s += 0.2;
      if (s > bestScore) {
        bestScore = s;
        best = r;
      }
    }
    for (const st of stories) {
      let s = similarity(ac.text, `${st.want} ${st.soThat}`);
      if (ac.group && similarity(ac.group, st.title) > 0.5) s += 0.2;
      if (s > bestScore) {
        bestScore = s;
        best = st;
      }
    }
    if (best && bestScore >= 0.15) best.criteria.push({ text: ac.text, line: ac.line });
  }

  // Story acceptance criteria that clearly describe one requirement also test that requirement.
  for (const st of stories) {
    for (const c of st.criteria) {
      let best = null;
      let bestScore = 0;
      for (const r of requirements) {
        const s = similarity(c.text, r.text);
        if (s > bestScore) {
          bestScore = s;
          best = r;
        }
      }
      if (best && bestScore >= 0.2 && !best.criteria.some((x) => x.line === c.line)) best.criteria.push({ text: c.text, line: c.line });
    }
  }

  // Requirement -> story mapping.
  for (const r of requirements) {
    let best = null;
    let bestScore = 0;
    for (const st of stories) {
      let s = similarity(r.text, `${st.want} ${st.soThat} ${st.title}`);
      if (r.group && similarity(r.group, st.title) > 0.4) s += 0.25;
      if (s > bestScore) {
        bestScore = s;
        best = st;
      }
    }
    if (best && bestScore >= 0.15) {
      r.storyIds.push(best.id);
      best.requirementIds.push(r.id);
    }
  }

  for (const r of requirements) r.scenarios = buildScenarios(r.ears, r.criteria);
  for (const st of stories) {
    st.scenarios = st.criteria.length
      ? buildScenarios(toEars(st.want), st.criteria)
      : [];
  }

  // Success criteria
  const scIds = assignIds(prd.metrics, prior.SC ?? [], (n) => `SC-${pad(n)}`);
  /** @type {SuccessCriterion[]} */
  const successCriteria = prd.metrics.map((m, i) => ({ id: scIds[i], text: m.text, hash: hash(normText(m.text)), line: m.line, findings: [], status: 'ready' }));

  /** @type {Model} */
  const model = {
    title: prd.title,
    slug,
    changeId,
    sourceName: prd.sourceName,
    format: prd.format,
    sourceHash: '',
    requirements,
    stories,
    successCriteria,
    findings: [],
    prd,
    summary: /** @type {Summary} */ ({}),
  };
  runRules(model, { strict: !!opts.strict, config });
  model.summary = summarise(model);
  return model;
}

/** @param {string} want */
function shortTitle(want) {
  const w = want.split(/\s+/).slice(0, 6);
  while (w.length > 2 && /^(a|an|the|of|to|and|or|for|with|by|in|on|at)$/i.test(w[w.length - 1])) w.pop();
  const s = w.join(' ').replace(/[,.;:]+$/, '');
  return s ? s[0].toUpperCase() + s.slice(1) : 'User story';
}

/**
 * Run all gap rules and attach findings.
 * @param {Model} model
 * @param {{strict:boolean, config: CompileOptions['config']}} o
 */
export function runRules(model, o) {
  const config = o.config ?? {};
  /** @type {import('./rules/types.js').RuleContext} */
  const ctx = { model, prd: model.prd, config: { ...config, strict: o.strict } };
  /** @type {Finding[]} */ const all = [];
  const byId = new Map(/** @type {[string, any][]} */ ([...model.requirements.map((r) => [r.id, r]), ...model.successCriteria.map((s) => [s.id, s]), ...model.stories.map((s) => [s.id, s])]));
  /**
   * @param {import('./rules/types.js').Rule} rule
   * @param {import('./rules/types.js').RawFinding} f
   * @param {any} item
   */
  const push = (rule, f, item) => {
    let sev = /** @type {'blocker'|'warning'} */ (config.severity?.[rule.id] ?? f.severityOverride ?? rule.severity);
    if (o.strict && rule.id === 'no-acceptance-criteria') sev = 'blocker';
    if (sev !== 'blocker' && sev !== 'warning') return; // 'off'
    /** @type {Finding} */
    const fin = {
      ref: '',
      rule: rule.id,
      title: rule.title,
      severity: sev,
      itemId: item?.id ?? f.itemId ?? 'document',
      line: f.line ?? item?.line ?? 0,
      message: f.message,
      suggestion: f.suggestion ?? '',
      excerpt: f.excerpt ?? '',
      related: f.related ?? [],
      clarify: f.clarify ?? f.message,
    };
    all.push(fin);
    if (item?.findings) item.findings.push(fin);
    for (const rel of fin.related) {
      const other = byId.get(rel);
      if (other?.findings && other !== item) other.findings.push(fin);
    }
  };
  for (const rule of RULES) {
    if (rule.scope === 'requirement') for (const r of model.requirements) for (const f of rule.check(r, ctx)) push(rule, f, r);
    else if (rule.scope === 'metric') for (const s of model.successCriteria) for (const f of rule.check(s, ctx)) push(rule, f, s);
    else if (rule.scope === 'story') for (const s of model.stories) for (const f of rule.check(s, ctx)) push(rule, f, s);
    else for (const f of rule.check(null, ctx)) push(rule, f, f.itemId ? byId.get(f.itemId) : null);
  }
  all.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'blocker' ? -1 : 1) || a.line - b.line || a.rule.localeCompare(b.rule));
  all.forEach((f, i) => (f.ref = `G-${pad(i + 1)}`));
  model.findings = all;
  const blockedIds = new Set();
  for (const f of all) if (f.severity === 'blocker') for (const id of [f.itemId, ...f.related]) blockedIds.add(id);
  for (const r of model.requirements) r.status = blockedIds.has(r.id) ? 'blocked' : 'ready';
  for (const s of model.successCriteria) s.status = blockedIds.has(s.id) ? 'blocked' : 'ready';
}

/**
 * @param {Model} model
 * @returns {Summary}
 */
export function summarise(model) {
  const byRule = /** @type {Record<string,number>} */ ({});
  const byPattern = /** @type {Record<string,number>} */ ({});
  for (const f of model.findings) if (f.severity === 'blocker') byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
  for (const r of model.requirements) byPattern[r.ears.pattern] = (byPattern[r.ears.pattern] ?? 0) + 1;
  const agentReady = model.requirements.filter((r) => r.status === 'ready').length;
  const scenarios = model.requirements.reduce((n, r) => n + r.scenarios.length, 0);
  const derived = model.requirements.reduce((n, r) => n + r.scenarios.filter((s) => s.derived).length, 0);
  return {
    requirements: model.requirements.length,
    agentReady,
    blocked: model.requirements.length - agentReady,
    blockers: model.findings.filter((f) => f.severity === 'blocker').length,
    warnings: model.findings.filter((f) => f.severity === 'warning').length,
    stories: model.stories.length,
    successCriteria: model.successCriteria.length,
    scenarios,
    derivedScenarios: derived,
    byRule,
    byPattern,
    readiness: model.requirements.length ? Math.round((agentReady / model.requirements.length) * 100) : 0,
  };
}

/**
 * The one-line hook: "PRD -> 47 agent-ready requirements, 6 blockers".
 * @param {Model} model
 */
export function headline(model) {
  const s = model.summary;
  return `PRD → ${s.agentReady} agent-ready requirement${s.agentReady === 1 ? '' : 's'}, ${s.blockers} blocker${s.blockers === 1 ? '' : 's'}`;
}
