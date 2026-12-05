// Lock file + two-sided drift detection + safe regeneration.
//
// Three-way model per managed block:
//   base = hash recorded in .spec-bridge/lock.json at last generation
//   spec = block content currently in the file (devs may have edited it)
//   prd  = block content freshly rendered from the current PRD
// PRD changed  <=> blockHash(prd)  != base
// Spec changed <=> blockHash(spec) != base
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute, sep } from 'node:path';
import { blockMap, parseBlocks, replaceBlock, removeBlock, insertBlock } from './blocks.js';
import { compileText, emit, readPrd } from './generate.js';
import { hash, today } from './util.js';
import { normText } from './model.js';
import { VERSION } from './version.js';

export const LOCK_DIR = '.spec-bridge';

/**
 * Block hash that ignores PRD line references, so inserting a line in the PRD does not
 * make every following block look changed. Line refs are still refreshed on --write.
 * @param {string} content
 */
export function blockHash(content) {
  return hash(content.replace(/\bline \d+/gi, 'line #'));
}
export const LOCK_FILE = 'lock.json';

/**
 * @typedef {object} LockItem
 * @property {'FR'|'US'|'SC'} kind
 * @property {string} hash
 * @property {string} text
 * @property {number[]} lines
 */
/**
 * @typedef {object} LockEntry
 * @property {string} sourceHash
 * @property {string} generatedAt
 * @property {import('./generate.js').Target} target
 * @property {number} featureNumber
 * @property {string} slug
 * @property {string} changeId
 * @property {string|null} name
 * @property {boolean} strict
 * @property {Record<string, LockItem>} items
 * @property {Record<string, {blocks: Record<string,string>}>} files
 */
/**
 * @typedef {object} Lock
 * @property {number} version
 * @property {string} tool
 * @property {string} toolVersion
 * @property {Record<string, LockEntry>} sources
 */

/** @param {string} root */
export function lockPath(root) {
  return join(root, LOCK_DIR, LOCK_FILE);
}

/**
 * @param {string} root
 * @returns {Lock}
 */
export function readLock(root) {
  const p = lockPath(root);
  if (!existsSync(p)) return { version: 1, tool: 'spec-bridge', toolVersion: VERSION, sources: {} };
  const raw = readFileSync(p, 'utf8');
  if (raw.length > 20 * 1024 * 1024) throw new Error('lock.json too large');
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || data.version !== 1 || typeof data.sources !== 'object') throw new Error(`Unsupported lock file format: ${p}`);
  return data;
}

/**
 * @param {string} root
 * @param {Lock} lock
 */
export function writeLock(root, lock) {
  const p = lockPath(root);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, lockJson(lock));
}

/**
 * Serialise a lock deterministically.
 * @param {Lock} lock
 */
export function lockJson(lock) {
  lock.toolVersion = VERSION;
  const sorted = Object.fromEntries(Object.entries(lock.sources).sort(([a], [b]) => a.localeCompare(b)));
  return JSON.stringify({ ...lock, sources: sorted }, null, 2) + '\n';
}

/**
 * Prior IDs from a lock entry, for stable numbering.
 * @param {LockEntry|undefined} entry
 * @returns {import('./model.js').PriorIds}
 */
export function priorFromEntry(entry) {
  /** @type {import('./model.js').PriorIds} */ const prior = { FR: [], US: [], SC: [] };
  if (!entry) return prior;
  for (const [id, it] of Object.entries(entry.items)) prior[it.kind]?.push({ id, text: it.text, hash: it.hash });
  return prior;
}

/**
 * Build a lock entry from a model and emitted files.
 * @param {import('./model.js').Model} model
 * @param {import('./emit/speckit.js').EmittedFile[]} files
 * @param {{target: import('./generate.js').Target, number:number, name:string|null, strict:boolean}} o
 * @returns {LockEntry}
 */
export function makeEntry(model, files, o) {
  /** @type {Record<string, LockItem>} */ const items = {};
  for (const r of model.requirements) items[r.id] = { kind: 'FR', hash: hash(normText(r.text)), text: r.text, lines: [r.line, r.endLine] };
  for (const s of model.stories) items[s.id] = { kind: 'US', hash: hash(normText(s.text)), text: s.text, lines: [s.line, s.line] };
  for (const s of model.successCriteria) items[s.id] = { kind: 'SC', hash: hash(normText(s.text)), text: s.text, lines: [s.line, s.line] };
  /** @type {Record<string, {blocks: Record<string,string>}>} */ const fileHashes = {};
  for (const f of files) fileHashes[f.path] = { blocks: Object.fromEntries([...blockMap(f.content)].map(([id, c]) => [id, blockHash(c)])) };
  return {
    sourceHash: model.sourceHash,
    generatedAt: today(),
    target: o.target,
    featureNumber: o.number,
    slug: model.slug,
    changeId: model.changeId,
    name: o.name,
    strict: o.strict,
    items,
    files: fileHashes,
  };
}

/**
 * Ensure a relative output path stays inside root (defence against crafted lock files).
 * @param {string} root
 * @param {string} rel
 */
export function safeJoin(root, rel) {
  if (isAbsolute(rel) || rel.split(/[\\/]/).includes('..')) throw new Error(`Refusing path outside output directory: ${rel}`);
  const abs = resolve(root, rel);
  const r = resolve(root);
  if (abs !== r && !abs.startsWith(r + sep)) throw new Error(`Refusing path outside output directory: ${rel}`);
  return abs;
}

/**
 * @typedef {object} DriftRow
 * @property {string} source
 * @property {string} file
 * @property {string} id
 * @property {'unchanged'|'changed'|'added'|'removed'} prd
 * @property {'unchanged'|'edited'|'deleted'|'missing-file'|'added'} spec
 * @property {'none'|'update'|'add'|'remove'|'keep-spec'|'conflict'|'create-file'|'overwrite'} action
 * @property {boolean} applied
 * @property {string} detail
 */
/**
 * @typedef {object} ItemChange
 * @property {string} id
 * @property {'modified'|'added'|'removed'} change
 * @property {number} line
 * @property {string} text
 */
/**
 * @typedef {object} SyncResult
 * @property {DriftRow[]} rows           Only rows with drift (in-sync blocks omitted).
 * @property {ItemChange[]} prdChanges
 * @property {number} inSync
 * @property {number} refreshed        Blocks whose only change was PRD line numbers (updated on --write).
 * @property {number} conflicts
 * @property {boolean} wrote
 * @property {string[]} written
 * @property {string[]} errors
 */

/**
 * Detect drift for every source in the lock and optionally regenerate.
 * @param {string} root  Directory containing .spec-bridge/lock.json
 * @param {{write?: boolean, prefer?: 'prd'|'spec'|null, source?: string|null, config?: any}} [o]
 * @returns {SyncResult}
 */
export function sync(root, o = {}) {
  const lock = readLock(root);
  /** @type {SyncResult} */
  const res = { rows: [], prdChanges: [], inSync: 0, refreshed: 0, conflicts: 0, wrote: !!o.write, written: [], errors: [] };
  const sources = Object.keys(lock.sources);
  if (!sources.length) {
    res.errors.push(`No lock file entries in ${lockPath(root)}. Run "spec-bridge convert <prd> --out ${root}" first.`);
    return res;
  }
  for (const source of sources) {
    if (o.source && resolve(root, source) !== resolve(o.source)) continue;
    const entry = lock.sources[source];
    const prdPath = resolve(root, source);
    if (!existsSync(prdPath)) {
      res.errors.push(`PRD not found: ${source} (relative to ${root})`);
      continue;
    }
    const text = readPrd(prdPath);
    const model = compileText(text, source.split('/').pop() ?? source, { prior: priorFromEntry(entry), strict: entry.strict, name: entry.name ?? undefined, config: o.config });
    const files = emit(model, { target: entry.target, number: entry.featureNumber, source });

    // PRD-side item changes.
    const newItems = makeEntry(model, files, { target: entry.target, number: entry.featureNumber, name: entry.name, strict: entry.strict }).items;
    for (const [id, it] of Object.entries(newItems)) {
      const old = entry.items[id];
      if (!old) res.prdChanges.push({ id, change: 'added', line: it.lines[0], text: it.text });
      else if (old.hash !== it.hash) res.prdChanges.push({ id, change: 'modified', line: it.lines[0], text: it.text });
    }
    for (const [id, it] of Object.entries(entry.items)) if (!newItems[id]) res.prdChanges.push({ id, change: 'removed', line: it.lines[0], text: it.text });

    /** @type {Record<string, {blocks: Record<string,string>}>} */ const newFileHashes = {};
    const paths = new Set([...files.map((f) => f.path), ...Object.keys(entry.files)]);
    for (const path of paths) {
      const abs = safeJoin(root, path);
      const rendered = files.find((f) => f.path === path)?.content ?? null;
      const base = entry.files[path]?.blocks ?? {};
      const exists = existsSync(abs);
      const current = exists ? readFileSync(abs, 'utf8') : null;
      if (!exists) {
        if (rendered === null) continue;
        res.rows.push({ source, file: path, id: '*', prd: Object.keys(base).length ? 'unchanged' : 'added', spec: 'missing-file', action: 'create-file', applied: !!o.write, detail: 'file missing; regenerated from PRD' });
        if (o.write) {
          mkdirSync(dirname(abs), { recursive: true });
          writeFileSync(abs, rendered);
          res.written.push(path);
        }
        newFileHashes[path] = { blocks: Object.fromEntries([...blockMap(rendered)].map(([id, c]) => [id, blockHash(c)])) };
        continue;
      }
      const cur = blockMap(/** @type {string} */ (current));
      const neu = rendered === null ? new Map() : blockMap(rendered);
      const order = rendered === null ? [] : parseBlocks(rendered).map((b) => b.id);
      let text2 = /** @type {string} */ (current);
      /** @type {Record<string,string>} */ const nextBase = {};
      const ids = [...new Set([...order, ...Object.keys(base)])];
      for (const id of ids) {
        const b = base[id];
        const n = neu.get(id);
        const c = cur.get(id);
        const hn = n === undefined ? undefined : blockHash(n);
        const hc = c === undefined ? undefined : blockHash(c);
        /** @type {DriftRow['prd']} */
        const prd = b === undefined ? (n === undefined ? 'unchanged' : 'added') : n === undefined ? 'removed' : hn !== b ? 'changed' : 'unchanged';
        /** @type {DriftRow['spec']} */
        let spec;
        if (b === undefined) spec = c === undefined ? 'unchanged' : 'added';
        else spec = c === undefined ? 'deleted' : hc !== b ? 'edited' : 'unchanged';
        const prdChanged = prd !== 'unchanged';
        const specChanged = spec !== 'unchanged';
        const detail = detailFor(id, model, entry);
        // Converged: both sides now identical (or both removed).
        if ((prdChanged || specChanged) && hn === hc) {
          if (o.write && n !== undefined && c !== undefined && n !== c) text2 = replaceBlock(text2, id, n);
          if (hn !== undefined) nextBase[id] = /** @type {string} */ (hn);
          res.inSync++;
          continue;
        }
        if (!prdChanged && !specChanged) {
          if (hn !== undefined) nextBase[id] = /** @type {string} */ (hn);
          // Only PRD line references moved: refresh them silently.
          if (o.write && n !== undefined && c !== undefined && n !== c) {
            text2 = replaceBlock(text2, id, n);
            res.refreshed++;
          }
          res.inSync++;
          continue;
        }
        /** @type {DriftRow['action']} */ let action;
        let apply = false;
        if (prdChanged && !specChanged) {
          action = prd === 'added' ? 'add' : prd === 'removed' ? 'remove' : 'update';
          apply = true;
        } else if (!prdChanged && specChanged) {
          action = 'keep-spec';
        } else {
          action = o.prefer === 'prd' ? 'overwrite' : o.prefer === 'spec' ? 'keep-spec' : 'conflict';
          apply = o.prefer === 'prd';
          if (action === 'conflict') res.conflicts++;
        }
        res.rows.push({ source, file: path, id, prd, spec, action, applied: !!o.write && apply, detail });
        if (o.write && apply) {
          if (n === undefined) text2 = removeBlock(text2, id);
          else if (c === undefined) {
            const idx = order.indexOf(id);
            const present = blockMap(text2);
            const after = [...order.slice(0, idx)].reverse().find((x) => present.has(x)) ?? null;
            const before = order.slice(idx + 1).find((x) => present.has(x)) ?? null;
            text2 = insertBlock(text2, id, n, { after, before });
          } else text2 = replaceBlock(text2, id, n);
          if (hn !== undefined) nextBase[id] = hn;
        } else {
          // Not applied: keep the old base so the drift keeps being reported,
          // except when the dev's version is explicitly preferred.
          if (o.prefer === 'spec' && prdChanged && specChanged && hn !== undefined) nextBase[id] = hn;
          else if (b !== undefined) nextBase[id] = b;
        }
      }
      if (o.write && text2 !== current) {
        writeFileSync(abs, text2);
        res.written.push(path);
      }
      newFileHashes[path] = { blocks: nextBase };
    }
    if (o.write) {
      const fresh = makeEntry(model, files, { target: entry.target, number: entry.featureNumber, name: entry.name, strict: entry.strict });
      fresh.files = newFileHashes;
      lock.sources[source] = fresh;
    }
  }
  if (o.write) writeLock(root, lock);
  return res;
}

/**
 * @param {string} id
 * @param {import('./model.js').Model} model
 * @param {LockEntry} entry
 */
function detailFor(id, model, entry) {
  const r = model.requirements.find((x) => x.id === id) ?? model.stories.find((x) => x.id === id) ?? model.successCriteria.find((x) => x.id === id);
  if (r) return `PRD line ${r.line}`;
  const old = entry.items[id];
  if (old) return `was PRD line ${old.lines[0]}`;
  return '';
}

/**
 * Render a sync result as a terminal/markdown table.
 * @param {SyncResult} r
 * @param {{markdown?: boolean}} [o]
 */
export function formatSync(r, o = {}) {
  const out = [];
  if (r.errors.length) out.push(...r.errors.map((e) => `error: ${e}`), '');
  if (r.prdChanges.length) {
    out.push(o.markdown ? '## PRD changes since last generation' : 'PRD changes since last generation:', '');
    for (const c of r.prdChanges) out.push(`- ${c.id} ${c.change} (line ${c.line}): ${c.text.slice(0, 90)}`);
    out.push('');
  }
  if (!r.rows.length) {
    out.push(`No drift: ${r.inSync} managed block${r.inSync === 1 ? '' : 's'} in sync.`);
    return out.join('\n');
  }
  const head = ['File', 'Block', 'PRD side', 'Spec side', 'Action', 'Detail'];
  const rows = r.rows.map((x) => [x.file, x.id, x.prd, x.spec, x.action + (x.applied ? ' ✓' : !r.wrote && ['update', 'add', 'remove', 'create-file', 'overwrite'].includes(x.action) ? ' (dry run)' : ''), x.detail]);
  if (o.markdown) {
    out.push('## Drift', '', `| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((x) => `| ${x.join(' | ')} |`));
  } else {
    const w = head.map((h, i) => Math.max(h.length, ...rows.map((x) => String(x[i]).length)));
    const line = (/** @type {string[]} */ x) => x.map((c, i) => String(c).padEnd(w[i])).join('  ').replace(/\s+$/, '');
    out.push(line(head), line(w.map((n) => '-'.repeat(n))), ...rows.map(line));
  }
  out.push('', `${r.rows.length} drifted block${r.rows.length === 1 ? '' : 's'}, ${r.inSync} in sync, ${r.conflicts} conflict${r.conflicts === 1 ? '' : 's'}.`);
  if (!r.wrote && r.rows.some((x) => ['update', 'add', 'remove', 'create-file'].includes(x.action))) out.push('Run `spec-bridge sync --write` to apply PRD-side changes (spec-side edits are kept).');
  if (r.conflicts) out.push('Conflicts: both PRD and spec changed. Resolve by hand, or re-run with --prefer prd|spec.');
  if (r.rows.some((x) => x.action === 'keep-spec')) out.push('keep-spec: a developer edited the generated spec; consider back-porting the change to the PRD.');
  return out.join('\n');
}

/**
 * Relative POSIX path from root to target.
 * @param {string} root
 * @param {string} target
 */
export function relPosix(root, target) {
  return relative(resolve(root), resolve(target)).split(sep).join('/');
}
