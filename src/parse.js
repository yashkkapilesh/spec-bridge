// Heuristic PRD parser: Markdown lines -> structured PRD model.
// Deterministic: same input always produces the same model.
import { ingestText } from './ingest.js';

/**
 * @typedef {object} Line  A piece of PRD text with its source line.
 * @property {string} text
 * @property {number} line      1-based line in original source.
 * @property {number} [endLine]
 * @property {string|null} [group]
 */
/**
 * @typedef {object} RawRequirement
 * @property {string} text
 * @property {number} line
 * @property {number} endLine
 * @property {string} section       Heading title the requirement lives under.
 * @property {string|null} group    Sub-group (sub-heading / bold label) - becomes OpenSpec capability.
 * @property {string|null} priority P0..P3
 * @property {Line[]} criteria
 * @property {string|null} explicitId
 * @property {'functional'|'non-functional'} category
 */
/**
 * @typedef {object} Story
 * @property {string} text
 * @property {number} line
 * @property {string} actor
 * @property {string} want
 * @property {string} soThat
 * @property {string|null} priority
 * @property {Line[]} criteria
 * @property {string|null} title
 */
/**
 * @typedef {object} Entity
 * @property {string} name
 * @property {string} definition
 * @property {number} line
 */
/**
 * @typedef {object} PRD
 * @property {string} title
 * @property {string} sourceName
 * @property {string} format
 * @property {{kind:string,title:string,line:number,level:number}[]} sections
 * @property {Line[]} problem
 * @property {Line[]} goals
 * @property {Line[]} nonGoals
 * @property {Line[]} personas
 * @property {Story[]} stories
 * @property {RawRequirement[]} requirements
 * @property {Line[]} acceptance
 * @property {Line[]} metrics
 * @property {Line[]} openQuestions
 * @property {Entity[]} entities
 * @property {Line[]} edgeCases
 * @property {Line[]} assumptions
 * @property {Record<string,string>} meta
 */

/** Section classifiers, checked in order. First match wins. */
export const SECTION_PATTERNS = /** @type {[string, RegExp][]} */ ([
  ['nonGoals', /\b(non[- ]?goals?|out[- ]of[- ]scope|not in scope|won'?t (do|have)|exclusions?|anti[- ]goals?)\b/i],
  ['openQuestions', /\b(open questions?|questions|unknowns|unresolved|tbd items?|to be decided)\b/i],
  ['acceptance', /\b(acceptance criteria|acceptance tests?|definition of done|\bAC\b)\b/i],
  ['metrics', /\b(success metrics?|metrics|kpis?|success criteria|measur(es|ing) success|north star|okrs?)\b/i],
  ['nfr', /\b(non[- ]?functional|nfrs?|performance|security|privacy|accessibility|reliability|scalability|compliance|quality attributes|constraints)\b/i],
  ['stories', /\b(user stories|stories|use cases?|jobs[- ]to[- ]be[- ]done|jtbd|user journeys?|user flows?)\b/i],
  ['edgeCases', /\b(edge cases?|error (states|cases|handling)|failure modes?|corner cases?)\b/i],
  ['entities', /\b(glossary|definitions|data model|entities|key concepts|terminology|domain model)\b/i],
  ['personas', /\b(personas?|target (users|audience|customers)|audience|who is this for|users and|customers?)\b/i],
  ['goals', /\b(goals?|objectives?|outcomes?|what success looks like)\b/i],
  ['requirements', /\b(requirements?|features?|functional|scope|functionality|capabilit(y|ies)|specifications?|behaviou?rs?|solution|proposal|must[- ]haves?|mvp)\b/i],
  ['problem', /\b(problem|background|context|motivation|opportunity|why( now)?|overview|summary|tl;?dr|introduction)\b/i],
  ['assumptions', /\b(assumptions?|dependencies|risks?)\b/i],
]);

/**
 * Classify a heading title into a section kind.
 * @param {string} title
 * @returns {string|null}
 */
export function classifyHeading(title) {
  for (const [kind, re] of SECTION_PATTERNS) if (re.test(title)) return kind;
  return null;
}

const STORY_RE = /^as an?\s+(.+?),?\s+I\s+(?:want|need|would like|wish|can|should be able)\s+(?:to\s+)?(.+?)(?:,?\s+so\s+(?:that\s+)?(.+?))?\s*\.?$/i;
const MODAL_RE = /\b(must|shall|should|will|needs? to|has to|have to|is required to|are required to|can|may not|cannot|never)\b/i;
const STRONG_MODAL_RE = /\b(must|shall|needs? to|is required to|are required to)\b/i;

/**
 * Strip Markdown inline formatting and escapes from a line fragment.
 * @param {string} s
 */
export function cleanInline(s) {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!>|~])/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])[*_]([^*_\s][^*_]*?)[*_](?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract a priority marker and return the cleaned text.
 * @param {string} text
 * @returns {{text:string, priority:string|null}}
 */
export function extractPriority(text) {
  let priority = null;
  let t = text;
  const p = /[([]?\b(P[0-4])\b[)\]]?:?/.exec(t);
  if (p) {
    priority = p[1].toUpperCase();
    t = t.replace(p[0], ' ');
  } else {
    const mo = /[([]\s*(must(?:[- ]have)?|should(?:[- ]have)?|could(?:[- ]have)?|nice[- ]to[- ]have|won'?t(?:[- ]have)?)\s*[)\]]:?/i.exec(t);
    if (mo) {
      const w = mo[1].toLowerCase();
      priority = w.startsWith('must') ? 'P1' : w.startsWith('should') ? 'P2' : w.startsWith('won') ? 'P4' : 'P3';
      t = t.replace(mo[0], ' ');
    }
  }
  return { text: t.replace(/\s+/g, ' ').replace(/^[\s:–—-]+/, '').trim(), priority };
}

/**
 * Parse a story sentence.
 * @param {string} text
 */
export function parseStory(text) {
  const m = STORY_RE.exec(text.trim());
  if (!m) return null;
  return { actor: m[1].trim(), want: m[2].trim().replace(/\.$/, ''), soThat: (m[3] || '').trim().replace(/\.$/, '') };
}

/**
 * @typedef {object} Node
 * @property {'item'|'para'|'row'|'label'} type
 * @property {string} text
 * @property {number} line
 * @property {number} endLine
 * @property {number} indent
 * @property {Node[]} children
 * @property {string[]} [cells]
 * @property {string[]} [header]
 */

/**
 * Parse PRD text (any supported format) into the PRD model.
 * @param {string} text
 * @param {string} [sourceName]
 * @returns {PRD}
 */
export function parsePrd(text, sourceName = 'prd.md') {
  const ing = ingestText(text, sourceName);
  return parseLines(ing.lines, ing.lineMap, { sourceName, format: ing.format, htmlTitle: ing.htmlTitle });
}

/**
 * @param {string[]} lines
 * @param {number[]} lineMap
 * @param {{sourceName:string, format:string, htmlTitle?:string}} info
 * @returns {PRD}
 */
export function parseLines(lines, lineMap, info) {
  /** @type {PRD} */
  const prd = {
    title: '',
    sourceName: info.sourceName,
    format: info.format,
    sections: [],
    problem: [],
    goals: [],
    nonGoals: [],
    personas: [],
    stories: [],
    requirements: [],
    acceptance: [],
    metrics: [],
    openQuestions: [],
    entities: [],
    edgeCases: [],
    assumptions: [],
    meta: {},
  };

  // 1. Split into heading-delimited blocks.
  /** @type {{title:string, level:number, line:number, kind:string|null, group:string|null, nodes:Node[], topTitle:string}[]} */
  const blocks = [];
  /** @type {{title:string, level:number, kind:string|null}[]} */
  const stack = [];
  let cur = { title: '', level: 0, line: 1, kind: null, group: null, nodes: /** @type {Node[]} */ ([]), topTitle: '' };
  blocks.push(cur);
  let inFence = false;
  /** @type {Node|null} */ let para = null;
  /** @type {Node[]} */ let listStack = [];
  /** @type {string[]|null} */ let tableHeader = null;

  const endPara = () => {
    para = null;
  };
  const endList = () => {
    listStack = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const ln = lineMap[i] ?? i + 1;
    if (/^\s*(```|~~~)/.test(raw)) {
      inFence = !inFence;
      endPara();
      continue;
    }
    if (inFence) continue;
    const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(raw);
    const setext = !h && i + 1 < lines.length && raw.trim() && /^(=+|-+)\s*$/.test(lines[i + 1]) && !/^\s*[-*+]\s/.test(raw);
    if (h || setext) {
      const level = h ? h[1].length : lines[i + 1].trim()[0] === '=' ? 1 : 2;
      const title = cleanInline(h ? h[2] : raw);
      if (setext) i++;
      if (!prd.title && level === 1) prd.title = title;
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      const own = classifyHeading(title);
      const parent = stack.find((s) => s.kind) ? [...stack].reverse().find((s) => s.kind) : null;
      let kind = own;
      let group = null;
      // A sub-heading that doesn't name a section type inherits its parent's kind and becomes a group.
      if (parent && (!own || (own === 'requirements' && parent.kind !== 'requirements') || (own === 'problem' && parent.kind !== 'problem'))) {
        if (!own || ['requirements', 'nfr', 'stories', 'acceptance', 'edgeCases'].includes(parent.kind ?? '')) {
          kind = parent.kind;
          group = title;
        }
      }
      if (level === 1 && !own) kind = null;
      stack.push({ title, level, kind });
      const topTitle = stack.find((s) => s.kind === kind)?.title ?? title;
      cur = { title, level, line: ln, kind, group, nodes: [], topTitle };
      blocks.push(cur);
      prd.sections.push({ kind: kind ?? 'other', title, line: ln, level });
      endPara();
      endList();
      tableHeader = null;
      continue;
    }
    if (!raw.trim()) {
      endPara();
      tableHeader = null;
      continue;
    }
    // Tables
    if (/^\s*\|.*\|\s*$/.test(raw)) {
      endPara();
      endList();
      const cells = raw.trim().replace(/^\||\|$/g, '').split('|').map((c) => cleanInline(c));
      if (cells.every((c) => /^:?-{2,}:?$/.test(c) || c === '')) continue;
      if (!tableHeader) {
        const next = lines[i + 1] ?? '';
        if (/^\s*\|?\s*:?-{2,}/.test(next)) {
          tableHeader = cells.map((c) => c.toLowerCase());
          continue;
        }
        tableHeader = cells.map((_, k) => `col${k}`);
      }
      cur.nodes.push({ type: 'row', text: cells.join(' | '), cells, header: tableHeader, line: ln, endLine: ln, indent: 0, children: [] });
      continue;
    }
    // List items
    const li = /^(\s*)(?:[-*+•]|\d+[.)]|[a-z][.)])\s+(?:\[[ xX]\]\s+)?(.*)$/.exec(raw);
    if (li && !/^\s*(\*\*|__)/.test(raw.slice(li[1].length))) {
      endPara();
      const indent = li[1].length;
      /** @type {Node} */
      const node = { type: 'item', text: li[2], line: ln, endLine: ln, indent, children: [] };
      while (listStack.length && listStack[listStack.length - 1].indent >= indent) listStack.pop();
      if (listStack.length) listStack[listStack.length - 1].children.push(node);
      else cur.nodes.push(node);
      listStack.push(node);
      continue;
    }
    // Continuation of a list item (indented text) or lazy continuation
    if (listStack.length && /^\s{2,}\S/.test(raw)) {
      const last = listStack[listStack.length - 1];
      last.text += ' ' + raw.trim();
      last.endLine = ln;
      continue;
    }
    // Bold-only label lines act as pseudo-headings ("**Invite flow**", "Acceptance criteria:")
    const label = /^\s*(?:\*\*|__)(.+?)(?:\*\*|__)\s*:?\s*$/.exec(raw) || /^\s*([A-Z][^.!?]{1,60}):\s*$/.exec(raw);
    if (label) {
      endPara();
      endList();
      cur.nodes.push({ type: 'label', text: cleanInline(label[1]).replace(/:$/, ''), line: ln, endLine: ln, indent: 0, children: [] });
      continue;
    }
    endList();
    // Key: value metadata lines near the top (Notion properties, "Status: Draft")
    const kv = /^\s*(Status|Owner|Author|Authors|Last updated|Created|Version|Team|Stakeholders|Reviewers|Target release|Date|PM|Eng lead|Designer)\s*:\s*(.+)$/i.exec(raw);
    if (kv && !cur.kind) {
      prd.meta[kv[1].toLowerCase()] = cleanInline(kv[2]);
      continue;
    }
    if (para) {
      para.text += ' ' + raw.trim();
      para.endLine = ln;
    } else {
      para = { type: 'para', text: raw.trim(), line: ln, endLine: ln, indent: 0, children: [] };
      cur.nodes.push(para);
    }
  }

  if (!prd.title) prd.title = info.htmlTitle || info.sourceName.replace(/\.[a-z]+$/i, '').replace(/[-_ ][0-9a-f]{32}$/i, '');
  prd.title = prd.title.replace(/^(prd|product requirements?( document)?|spec)\s*[:–—-]\s*/i, '').trim() || 'Feature';

  // 2. Interpret blocks by kind.
  for (const b of blocks) interpretBlock(prd, b);

  // 3. Stories mentioned outside story sections are still stories (already handled), dedupe.
  const seen = new Set();
  prd.stories = prd.stories.filter((s) => (seen.has(s.text) ? false : (seen.add(s.text), true)));
  return prd;
}

/**
 * Split paragraph text into sentences with approximate line numbers.
 * @param {Node} node
 * @returns {Line[]}
 */
function sentences(node) {
  const text = cleanInline(node.text);
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z"“])/);
  const span = Math.max(0, node.endLine - node.line);
  let pos = 0;
  return parts.map((p) => {
    const frac = text.length ? pos / text.length : 0;
    pos += p.length + 1;
    return { text: p.trim(), line: node.line + Math.round(frac * span) };
  });
}

/**
 * @param {Node} n
 * @returns {Line}
 */
function asLine(n, group = null) {
  return { text: cleanInline(n.text), line: n.line, endLine: n.endLine, group };
}

/**
 * @param {Node} n
 * @returns {Line[]}
 */
function flatChildren(n) {
  /** @type {Line[]} */ const out = [];
  for (const c of n.children) {
    out.push(asLine(c));
    out.push(...flatChildren(c));
  }
  return out;
}

/**
 * Turn a table row into a requirement-ish text using the header.
 * @param {Node} row
 */
function rowFields(row) {
  const h = row.header ?? [];
  const cells = row.cells ?? [];
  /** @param {RegExp} re */
  const col = (re) => {
    const i = h.findIndex((x) => re.test(x));
    return i >= 0 ? cells[i] ?? '' : '';
  };
  const text =
    col(/requirement|description|behaviou?r|story|statement|feature|capability|detail|what/) ||
    col(/^(name|title|metric|term|question)$/) ||
    cells.filter((c) => !/^(P[0-4]|must|should|could|high|medium|low|[A-Z]+-?\d+)$/i.test(c)).sort((a, b) => b.length - a.length)[0] ||
    '';
  const priority = col(/priority|moscow|importance/);
  const id = col(/^(id|#|key|ref)$/);
  const ac = col(/acceptance|criteria|ac\b|test/);
  const target = col(/target|goal|threshold|value/);
  const metric = col(/metric|kpi|measure/);
  const term = col(/term|entity|name|concept/);
  const def = col(/definition|description|meaning/);
  return { text, priority, id, ac, target, metric, term, def };
}

const ROLE_WORDS = /^(?:the )?(?:\w+ )?(users?|admins?|administrators?|owners?|members?|guests?|customers?|managers?|editors?|viewers?|invitees?|inviters?|agents?|operators?|developers?|pms?|buyers?|sellers?|visitors?|teammates?)\b/i;

/**
 * @param {PRD} prd
 * @param {{title:string, level:number, line:number, kind:string|null, group:string|null, nodes:Node[], topTitle:string}} b
 */
function interpretBlock(prd, b) {
  const kind = b.kind;
  let group = b.group;
  /** @type {Story|RawRequirement|null} */ let criteriaTarget = null;
  let criteriaMode = false;

  /** @param {Node} n @param {string|null} grp @param {'functional'|'non-functional'} category */
  const addReq = (n, grp, category) => {
    const cleaned = cleanInline(n.text);
    if (!cleaned || cleaned.length < 4) return null;
    let { text, priority } = extractPriority(cleaned);
    let explicitId = null;
    const idm = /^((?:FR|NFR|REQ|R)-?\d{1,4})\s*[:.)\]–—-]\s*/i.exec(text);
    if (idm) {
      if (/^FR-\d+$/i.test(idm[1])) explicitId = idm[1].toUpperCase().replace(/^FR-(\d+)$/, (_, d) => `FR-${d.padStart(3, '0')}`);
      text = text.slice(idm[0].length);
    }
    const story = parseStory(text);
    if (story) {
      const s = addStory({ ...n, text }, priority);
      return s;
    }
    /** @type {RawRequirement} */
    const r = {
      text,
      line: n.line,
      endLine: n.endLine,
      section: b.topTitle,
      group: grp,
      priority,
      criteria: flatChildren(n),
      explicitId,
      category,
    };
    prd.requirements.push(r);
    return r;
  };
  /** @param {Node} n @param {string|null} [priority] */
  const addStory = (n, priority = null) => {
    const cleaned = cleanInline(n.text);
    const ep = extractPriority(cleaned);
    const st = parseStory(ep.text);
    if (!st) return null;
    /** @type {Story} */
    const s = {
      text: ep.text,
      line: n.line,
      ...st,
      priority: priority ?? ep.priority ?? (b.group ? extractPriority(b.group).priority : null),
      criteria: flatChildren(n),
      title: b.kind === 'stories' && b.group ? extractPriority(b.group).text.replace(/^(user )?story\s*\d*\s*[:.–—-]\s*/i, '') : null,
    };
    prd.stories.push(s);
    return s;
  };

  for (const n of b.nodes) {
    if (n.type === 'label') {
      if (/acceptance|criteria|definition of done|\bAC\b|scenarios?/i.test(n.text) && criteriaTarget) {
        criteriaMode = true;
        continue;
      }
      criteriaMode = false;
      group = n.text;
      continue;
    }
    const cleaned = cleanInline(n.text);
    // Stories can appear anywhere except non-goals.
    if (kind !== 'nonGoals' && n.type !== 'row' && parseStory(extractPriority(cleaned).text)) {
      const s = addStory(n);
      if (s) {
        criteriaTarget = s;
        criteriaMode = kind === 'stories';
        continue;
      }
    }
    if (criteriaMode && criteriaTarget && n.type === 'item') {
      criteriaTarget.criteria.push(asLine(n), ...flatChildren(n));
      continue;
    }
    switch (kind) {
      case 'requirements':
      case 'nfr': {
        const category = kind === 'nfr' ? 'non-functional' : 'functional';
        if (n.type === 'item') {
          const r = addReq(n, group, category);
          if (r) criteriaTarget = r;
        } else if (n.type === 'row') {
          const f = rowFields(n);
          if (!f.text) break;
          const txt = [f.id && /^FR-\d+$/i.test(f.id) ? `${f.id}:` : '', f.text, f.priority ? `(${f.priority})` : ''].join(' ');
          const r = addReq({ ...n, text: txt }, group, category);
          if (r && 'criteria' in r && f.ac) r.criteria.push({ text: f.ac, line: n.line });
          if (r) criteriaTarget = r;
        } else if (n.type === 'para') {
          for (const s of sentences(n)) {
            if (MODAL_RE.test(s.text) && s.text.length > 12 && !/^(note|nb|e\.g\.|for example)\b/i.test(s.text)) {
              const r = addReq({ ...n, text: s.text, line: s.line, endLine: s.line, children: [] }, group, category);
              if (r) criteriaTarget = r;
            }
          }
        }
        break;
      }
      case 'stories': {
        if (n.type === 'row') {
          const f = rowFields(n);
          const st = addStory({ ...n, text: f.text }, f.priority ? extractPriority(`(${f.priority})`).priority : null);
          if (st && f.ac) st.criteria.push({ text: f.ac, line: n.line });
        } else if (n.type === 'item' && MODAL_RE.test(cleaned)) {
          const r = addReq(n, group, 'functional');
          if (r) criteriaTarget = r;
        } else if (n.type === 'item' && criteriaTarget) {
          criteriaTarget.criteria.push(asLine(n), ...flatChildren(n));
        }
        break;
      }
      case 'acceptance':
        if (n.type === 'para') prd.acceptance.push(...sentences(n).map((s) => ({ ...s, group })));
        else {
          prd.acceptance.push(asLine(n, group));
          for (const c of flatChildren(n)) prd.acceptance.push({ ...c, group: group ?? cleanInline(n.text) });
        }
        break;
      case 'metrics':
        if (n.type === 'row') {
          const f = rowFields(n);
          const t = f.metric && f.target ? `${f.metric}: ${f.target}` : f.text;
          if (t) prd.metrics.push({ text: t, line: n.line });
        } else if (n.type === 'item') prd.metrics.push(asLine(n));
        else prd.metrics.push(...sentences(n).filter((s) => s.text.length > 12));
        break;
      case 'openQuestions':
        if (n.type === 'para') prd.openQuestions.push(...sentences(n).filter((s) => /\?|tbd|unclear|decide/i.test(s.text)));
        else if (n.type === 'row') prd.openQuestions.push({ text: rowFields(n).text, line: n.line });
        else prd.openQuestions.push(asLine(n));
        break;
      case 'entities': {
        if (n.type === 'row') {
          const f = rowFields(n);
          if (f.term) prd.entities.push({ name: f.term, definition: f.def || f.text, line: n.line });
          break;
        }
        const m = /^\s*(?:\*\*|__)?([^:*_—–]{2,60}?)(?:\*\*|__)?\s*(?::|—|–| - )\s*(.+)$/.exec(n.text);
        if (m) prd.entities.push({ name: cleanInline(m[1]), definition: cleanInline(m[2]), line: n.line });
        break;
      }
      case 'edgeCases':
        if (n.type === 'para') prd.edgeCases.push(...sentences(n));
        else prd.edgeCases.push(asLine(n), ...flatChildren(n));
        break;
      case 'goals':
        if (n.type === 'para') prd.goals.push(...sentences(n));
        else prd.goals.push(asLine(n));
        break;
      case 'nonGoals':
        if (n.type === 'para') prd.nonGoals.push(...sentences(n));
        else prd.nonGoals.push(asLine(n));
        break;
      case 'personas':
        if (n.type !== 'row') prd.personas.push(asLine(n));
        else prd.personas.push({ text: n.text, line: n.line });
        break;
      case 'problem':
        if (n.type === 'para') prd.problem.push(asLine(n));
        else prd.problem.push(asLine(n));
        break;
      case 'assumptions':
        prd.assumptions.push(asLine(n));
        break;
      default:
        // Unknown sections: only clear "must/shall" items count as requirements.
        if ((n.type === 'item' || n.type === 'para') && STRONG_MODAL_RE.test(cleaned) && (ROLE_WORDS.test(cleaned) || /\bsystem|app|product|platform\b/i.test(cleaned))) {
          if (n.type === 'item') addReq(n, group, 'functional');
        }
    }
  }
}
