// Small shared helpers. No dependencies.
import { createHash } from 'node:crypto';

/** Maximum PRD input size we accept (bytes). Inputs are untrusted. */
export const MAX_INPUT_BYTES = 2 * 1024 * 1024;

/**
 * Stable SHA-256 hash (hex, first 16 chars) of normalised text.
 * Line endings and trailing whitespace are ignored so editors don't create fake drift.
 * @param {string} text
 * @returns {string}
 */
export function hash(text) {
  const norm = String(text)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .join('\n')
    .trim();
  return createHash('sha256').update(norm, 'utf8').digest('hex').slice(0, 16);
}

/**
 * kebab-case slug, ASCII only, max 48 chars.
 * @param {string} text
 * @param {number} [max]
 * @returns {string}
 */
export function slugify(text, max = 48) {
  const s = String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (s.length <= max) return s || 'feature';
  const cut = s.slice(0, max);
  const i = cut.lastIndexOf('-');
  return (i > 10 ? cut.slice(0, i) : cut).replace(/-+$/, '');
}

/**
 * Escape text for HTML/SVG/XML output.
 * @param {unknown} s
 * @returns {string}
 */
export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Neutralise text before embedding it in generated Markdown so PRD content can
 * never forge spec-bridge managed-block markers or break out of an HTML comment.
 * @param {string} s
 * @returns {string}
 */
export function safeMd(s) {
  return String(s ?? '')
    .replace(/<(?=[a-zA-Z!/?])/g, '&lt;')
    .replace(/-->/g, '--&gt;')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Words ignored when comparing requirement similarity. */
const STOP = new Set(
  'after before about also only a an the and or of to in on for with by from at as is are be been being it its this that these those will shall must should can could may might would able allow allows user users system when if then while where which who what so than into via per each any all not no'.split(
    ' ',
  ),
);

/**
 * Content tokens for similarity (lowercase words, numbers dropped, stopwords removed).
 * @param {string} text
 * @returns {string[]}
 */
export function tokens(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w) && !/^\d/.test(w))
    .map(stem);
}

/**
 * Tiny suffix stemmer (good enough for similarity, not linguistics).
 * @param {string} w
 */
export function stem(w) {
  let s = w.replace(/ies$/, 'y');
  s = s.replace(/(?<=[a-z]{3})(ing|ed|es|s)$/, '');
  s = s.replace(/(?<=[a-z]{3})[ey]$/, '');
  return s;
}

/**
 * Containment: share of the smaller token set found in the larger one.
 * @param {string} a
 * @param {string} b
 */
export function containment(a, b) {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (!A.size || !B.size) return { ratio: 0, overlap: 0 };
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return { ratio: inter / Math.min(A.size, B.size), overlap: inter };
}

/**
 * Jaccard similarity between token sets.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function similarity(a, b) {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

/**
 * Zero-padded number.
 * @param {number} n
 * @param {number} [w]
 */
export function pad(n, w = 3) {
  return String(n).padStart(w, '0');
}

/**
 * Title Case a short phrase.
 * @param {string} s
 */
export function titleCase(s) {
  const small = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'by', 'via', 'with', 'at', 'per', 'from']);
  return String(s)
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (i > 0 && small.has(w.toLowerCase()) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ');
}

/** Today's date as YYYY-MM-DD (overridable for reproducible output). */
export function today() {
  const fixed = process.env.SPEC_BRIDGE_DATE;
  if (fixed && /^\d{4}-\d{2}-\d{2}$/.test(fixed)) return fixed;
  return new Date().toISOString().slice(0, 10);
}

/**
 * Upper-case first char.
 * @param {string} s
 */
export function ucfirst(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/**
 * Lower-case first char unless the first word looks like an acronym/proper noun.
 * @param {string} s
 */
export function lcfirst(s) {
  if (!s) return s;
  const first = s.split(/\s/)[0];
  if (/^[A-Z0-9]{2,}/.test(first) || /[A-Z].*[A-Z]/.test(first.slice(1))) return s;
  return s[0].toLowerCase() + s.slice(1);
}
