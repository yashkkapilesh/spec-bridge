// Terminal renderers: gap report and sync drift. 80 columns, restrained colour, NO_COLOR aware (via o.color).
import { headline } from '../model.js';
import { sectionsOf } from './flow.js';
import { finding, patternSentence, pl } from './finding.js';

/** @typedef {import('../model.js').Model} Model */
/** @typedef {import('../model.js').Finding} Finding */

export const COLS = 80;

/**
 * @param {boolean} on
 */
export function palette(on) {
  /** @param {string} code */
  const c = (code) => (/** @type {string} */ s) => (on && s ? `\x1b[${code}m${s}\x1b[0m` : s);
  return { bold: c('1'), dim: c('2'), red: c('31'), yellow: c('33'), blue: c('34'), boldBlue: c('1;34') };
}

/**
 * Word-wrap plain text to width; long words are hard-split.
 * @param {string} s
 * @param {number} width
 * @returns {string[]}
 */
export function wrapCols(s, width) {
  const words = String(s).replace(/\s+/g, ' ').trim().split(' ');
  /** @type {string[]} */ const lines = [];
  let cur = '';
  for (let w of words) {
    while (w.length > width) {
      if (cur) {
        lines.push(cur);
        cur = '';
      }
      lines.push(w.slice(0, width));
      w = w.slice(width);
    }
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= width) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

/**
 * Shorten to n columns with an ellipsis (end, or middle for paths).
 * @param {string} s
 * @param {number} n
 * @param {boolean} [middle]
 */
export function clip(s, n, middle = false) {
  const t = String(s);
  if (t.length <= n) return t;
  if (!middle) return t.slice(0, n - 1).replace(/\s+$/, '') + '…';
  const head = Math.ceil((n - 1) / 2);
  return t.slice(0, head) + '…' + t.slice(t.length - (n - 1 - head));
}

/**
 * Hanging-indent block: first line after `lead`, continuation lines aligned under the text.
 * @param {string} lead       already-padded prefix (may contain ANSI)
 * @param {number} leadWidth  visible width of lead
 * @param {string} body
 * @param {(s:string)=>string} [paint]
 */
function hang(lead, leadWidth, body, paint = (s) => s) {
  const lines = wrapCols(body, COLS - leadWidth);
  return lines.map((l, i) => (i ? ' '.repeat(leadWidth) : lead) + paint(l));
}

/**
 * Human terminal report.
 * @param {Model} model
 * @param {string} source
 * @param {{color?: boolean, verbose?: boolean}} [o]
 */
export function toTerminal(model, source, o = {}) {
  const p = palette(!!o.color);
  const s = model.summary;
  const out = [];
  out.push(`${p.bold('spec-bridge')}  ${clip(model.title, COLS - 13)}`);
  out.push(p.dim(clip(`${source}, ${model.format}`, COLS, true)), '');
  // The finding, with the two numbers that matter in the signature colour.
  const head = headline(model).replace(/^PRD → (\d+)(.*?), (\d+)/, (_, a, mid, b) => `PRD → ${p.blue(a)}${mid}, ${s.blockers ? p.red(b) : b}`);
  out.push(p.bold(head));
  out.push(...wrapCols(`${finding(s)} (${s.readiness}%). ${s.warnings} ${pl(s.warnings, 'warning')}, ${s.scenarios} ${pl(s.scenarios, 'scenario')}, ${s.stories} user ${pl(s.stories, 'story', 'stories')}, ${s.successCriteria} success ${pl(s.successCriteria, 'criterion', 'criteria')}.`, COLS));
  out.push('');

  // Readiness by PRD section: one block per requirement, the terminal cousin of the drawing.
  const secs = sectionsOf(model, 12);
  if (secs.length) {
    const nameW = Math.min(26, Math.max(7, ...secs.map((x) => x.name.length)));
    const biggest = Math.max(...secs.map((x) => x.reqs.length));
    const barMax = COLS - (2 + nameW + 2 + 5 + 2 + 7 + 3);
    const scale = biggest > barMax ? barMax / biggest : 1;
    const cells = (/** @type {number} */ k) => (k ? Math.max(1, Math.round(k * scale)) : 0);
    out.push(p.dim(`  ${'Section'.padEnd(nameW)}  ${'Ready'.padStart(5)}  ${'Blocked'.padStart(7)}`));
    for (const x of secs) {
      const bar = p.blue('█'.repeat(cells(x.ready))) + p.red('░'.repeat(cells(x.blocked)));
      out.push(`  ${clip(x.name, nameW).padEnd(nameW)}  ${String(x.ready).padStart(5)}  ${String(x.blocked).padStart(7)}   ${bar}`);
    }
    out.push(`  ${p.dim('─'.repeat(nameW + 16))}`);
    out.push(`  ${p.bold('Total'.padEnd(nameW))}  ${p.bold(String(s.agentReady).padStart(5))}  ${p.bold(String(s.blocked).padStart(7))}   ${p.dim(scale < 1 ? `1 block ≈ ${(1 / scale).toFixed(1)} requirements` : '1 block = 1 requirement')}`);
    out.push('');
  }

  const blockers = model.findings.filter((f) => f.severity === 'blocker');
  const warnings = model.findings.filter((f) => f.severity === 'warning');
  if (blockers.length) {
    out.push(`${p.bold('Blockers')}  ${p.red(String(blockers.length))}`, '');
    for (const [title, fs] of grouped(blockers)) {
      out.push(`  ${p.bold(title)}  ${p.dim(String(fs.length))}`);
      for (const f of fs) out.push(...item(f, p, true));
      out.push('');
    }
  } else if (s.requirements) out.push('No blockers. Every requirement is agent-ready.', '');
  if (warnings.length) {
    if (o.verbose) {
      out.push(`${p.bold('Warnings')}  ${p.yellow(String(warnings.length))}`, '');
      for (const [title, fs] of grouped(warnings)) {
        out.push(`  ${p.bold(title)}  ${p.dim(String(fs.length))}`);
        for (const f of fs) out.push(...item(f, p, false));
        out.push('');
      }
    } else {
      const summary = grouped(warnings).map(([t, fs]) => `${t} ${fs.length}`).join(', ');
      out.push(...hang(`${p.bold('Warnings')}  ${p.yellow(String(warnings.length).padEnd(4))}`, 14, `${summary}. Add --verbose to list them.`));
    }
  }
  if (s.requirements) out.push(...hang(`${p.bold('EARS')}${' '.repeat(10)}`, 14, `${patternSentence(s.byPattern)}.`, p.dim));
  return out.join('\n');
}

/**
 * @param {Finding[]} list
 * @returns {[string, Finding[]][]}
 */
function grouped(list) {
  /** @type {Map<string, Finding[]>} */ const m = new Map();
  for (const f of list) m.set(f.title, [...(m.get(f.title) ?? []), f]);
  return [...m].sort((a, b) => b[1].length - a[1].length);
}

/**
 * One finding: id and line in fixed columns, message and fix wrapped beneath.
 * @param {Finding} f
 * @param {ReturnType<typeof palette>} p
 * @param {boolean} withFix
 */
function item(f, p, withFix) {
  const lead = `    ${f.itemId.padEnd(7)} ${('L' + f.line).padEnd(5)}  `;
  const lines = hang(lead, lead.length, f.message);
  if (withFix && f.suggestion) lines.push(...hang(' '.repeat(lead.length), lead.length, `Fix: ${f.suggestion}`, p.dim));
  return lines;
}

/**
 * @param {import('../sync.js').SyncResult['rows'][number]} x
 */
function changeOf(x) {
  if (x.action === 'create-file') return 'file missing';
  const prd = x.prd !== 'unchanged';
  const spec = x.spec !== 'unchanged';
  if (prd && spec) return 'both changed';
  if (prd) return `PRD ${x.prd}`;
  return `spec ${x.spec}`;
}

/**
 * Sync result for the terminal, grouped by file.
 * @param {import('../sync.js').SyncResult} r
 * @param {{color?: boolean}} [o]
 */
export function formatSyncTerminal(r, o = {}) {
  const p = palette(!!o.color);
  const out = [];
  if (r.errors.length) out.push(...r.errors.flatMap((e) => hang(`${p.red('error')}  `, 7, e)), '');
  if (!r.rows.length && !r.errors.length) out.push(p.bold(`No drift: ${r.inSync} managed block${r.inSync === 1 ? '' : 's'} in sync.`));
  else if (r.rows.length) {
    const n = r.rows.length;
    const conf = r.conflicts ? p.red(`${r.conflicts} conflict${r.conflicts === 1 ? '' : 's'}`) : `0 conflicts`;
    out.push(p.bold(`${p.blue(String(n))} drifted block${n === 1 ? '' : 's'}, ${r.inSync} in sync, ${conf}`));
  }
  if (r.prdChanges.length) {
    out.push('', p.bold('PRD changes since last generation'));
    for (const c of r.prdChanges) {
      const lead = `  ${c.id.padEnd(7)} ${c.change.padEnd(9)} ${('L' + c.line).padEnd(5)} `;
      out.push(lead + clip(c.text, COLS - lead.length));
    }
  }
  if (r.rows.length) {
    const actionOf = (/** @type {typeof r.rows[number]} */ x) =>
      x.action.replace('keep-spec', 'keep spec').replace('create-file', 'create file') + (x.applied ? ' (applied)' : !r.wrote && ['update', 'add', 'remove', 'create-file', 'overwrite'].includes(x.action) ? ' (dry run)' : '');
    const idW = Math.min(24, Math.max(5, ...r.rows.map((x) => x.id.length)));
    let file = '';
    for (const x of r.rows) {
      if (x.file !== file) {
        file = x.file;
        out.push('', clip(file, COLS, true));
      }
      const action = actionOf(x);
      const paint = x.action === 'conflict' ? p.red : x.action === 'keep-spec' ? p.yellow : (/** @type {string} */ s) => s;
      const line = `  ${clip(x.id, idW).padEnd(idW)}  ${changeOf(x).padEnd(13)}  ${paint(action.padEnd(18))}  ${p.dim(x.detail)}`;
      out.push(line.replace(/\s+$/, ''));
    }
    out.push('');
    if (!r.wrote && r.rows.some((x) => ['update', 'add', 'remove', 'create-file'].includes(x.action))) out.push(...hang('', 0, 'Run spec-bridge sync --write to apply the PRD-side changes. Spec-side edits are kept.'));
    if (r.conflicts) out.push(...hang('', 0, 'Conflicts: both the PRD and the spec changed. Resolve them by hand, or re-run with --prefer prd or --prefer spec.'));
    if (r.rows.some((x) => x.action === 'keep-spec')) out.push(...hang('', 0, 'keep spec: a developer edited the generated spec. Consider back-porting the change to the PRD.', p.dim));
  }
  return out.join('\n');
}
