// Shared pipeline: PRD text -> model -> emitted files for a target.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parsePrd } from './parse.js';
import { compile } from './model.js';
import { emitSpecKit } from './emit/speckit.js';
import { emitOpenSpec } from './emit/openspec.js';
import { hash, MAX_INPUT_BYTES } from './util.js';

/** @typedef {'speckit'|'openspec'|'both'} Target */

/**
 * @param {string} t
 * @returns {Target}
 */
export function parseTarget(t) {
  const v = String(t || 'both').toLowerCase().replace(/[^a-z]/g, '');
  if (v === 'speckit' || v === 'spec') return 'speckit';
  if (v === 'openspec' || v === 'open') return 'openspec';
  if (v === 'both' || v === 'all') return 'both';
  throw new Error(`Unknown --target "${t}" (use speckit, openspec or both)`);
}

/**
 * Compile PRD text.
 * @param {string} text
 * @param {string} sourceName
 * @param {import('./model.js').CompileOptions} [opts]
 */
export function compileText(text, sourceName, opts = {}) {
  const prd = parsePrd(text, sourceName);
  const model = compile(prd, opts);
  model.sourceHash = hash(text);
  return model;
}

/**
 * Read a PRD file with a size cap.
 * @param {string} path
 */
export function readPrd(path) {
  const st = statSync(path);
  if (!st.isFile()) throw new Error(`Not a file: ${path}`);
  if (st.size > MAX_INPUT_BYTES) throw new Error(`Input too large (${st.size} bytes; max ${MAX_INPUT_BYTES}).`);
  return readFileSync(path, 'utf8');
}

/**
 * Emit files for a target.
 * @param {import('./model.js').Model} model
 * @param {{target: Target, number: number, source: string}} o
 * @returns {import('./emit/speckit.js').EmittedFile[]}
 */
export function emit(model, o) {
  const files = [];
  if (o.target === 'speckit' || o.target === 'both') files.push(...emitSpecKit(model, { number: o.number, source: o.source }));
  if (o.target === 'openspec' || o.target === 'both') files.push(...emitOpenSpec(model, { source: o.source }));
  return files;
}

/**
 * Next free Spec Kit feature number in <root>/specs (NNN-*), or the existing number for this slug.
 * @param {string} root
 * @param {string} slug
 */
export function nextFeatureNumber(root, slug) {
  const dir = join(root, 'specs');
  if (!existsSync(dir)) return 1;
  let max = 0;
  for (const name of readdirSync(dir)) {
    const m = /^(\d{3})-(.+)$/.exec(name);
    if (!m) continue;
    if (m[2] === slug) return Number(m[1]);
    max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}
