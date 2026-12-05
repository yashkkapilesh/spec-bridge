// Optional project config: .spec-bridge.json in the working directory (or --config <file>).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * @typedef {object} Config
 * @property {string[]} [vagueTerms]   Extra always-vague terms.
 * @property {string[]} [ignoreTerms]  Terms to never flag (vague terms or entity names).
 * @property {Record<string, 'blocker'|'warning'|'off'>} [severity]  Per-rule severity override.
 * @property {string} [target]         Default --target.
 * @property {boolean} [strict]        Default --strict.
 */

/**
 * Load config. Returns {} when absent. Throws on malformed JSON.
 * @param {string|undefined} path
 * @param {string} [cwd]
 * @returns {Config}
 */
export function loadConfig(path, cwd = process.cwd()) {
  const p = path ? resolve(cwd, path) : resolve(cwd, '.spec-bridge.json');
  if (!existsSync(p)) {
    if (path) throw new Error(`Config not found: ${path}`);
    return {};
  }
  if (statSync(p).size > 256 * 1024) throw new Error('Config file too large');
  const data = JSON.parse(readFileSync(p, 'utf8'));
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Config must be a JSON object');
  /** @type {Config} */ const cfg = {};
  const strs = (/** @type {unknown} */ v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 500) : undefined);
  cfg.vagueTerms = strs(data.vagueTerms);
  cfg.ignoreTerms = strs(data.ignoreTerms);
  if (data.severity && typeof data.severity === 'object') {
    cfg.severity = {};
    for (const [k, v] of Object.entries(data.severity)) if (v === 'blocker' || v === 'warning' || v === 'off') cfg.severity[k] = v;
  }
  if (typeof data.target === 'string') cfg.target = data.target;
  if (typeof data.strict === 'boolean') cfg.strict = data.strict;
  return cfg;
}
