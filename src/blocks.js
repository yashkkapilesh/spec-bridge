// Managed blocks: <!-- spec-bridge:begin id=FR-001 --> ... <!-- spec-bridge:end id=FR-001 -->
// Content inside a block is owned by spec-bridge; content outside is never touched by sync.

const ID = '[A-Za-z0-9._-]{1,64}';
const BLOCK_RE = new RegExp(`<!-- spec-bridge:begin id=(${ID}) -->\\n?([\\s\\S]*?)\\n?<!-- spec-bridge:end id=\\1 -->`, 'g');

/** @param {string} id */
export const begin = (id) => `<!-- spec-bridge:begin id=${id} -->`;
/** @param {string} id */
export const end = (id) => `<!-- spec-bridge:end id=${id} -->`;

/**
 * Wrap content in managed-block markers.
 * @param {string} id
 * @param {string} content
 */
export function wrap(id, content) {
  if (!new RegExp(`^${ID}$`).test(id)) throw new Error(`Invalid block id: ${id}`);
  return `${begin(id)}\n${content.replace(/\n+$/, '')}\n${end(id)}`;
}

/**
 * @typedef {object} Block
 * @property {string} id
 * @property {string} content  Inner content (without markers).
 * @property {number} start    Offset of the begin marker.
 * @property {number} end      Offset just after the end marker.
 */

/**
 * Find all managed blocks in a document, in order.
 * @param {string} text
 * @returns {Block[]}
 */
export function parseBlocks(text) {
  /** @type {Block[]} */ const out = [];
  for (const m of text.matchAll(BLOCK_RE)) {
    out.push({ id: m[1], content: m[2], start: m.index ?? 0, end: (m.index ?? 0) + m[0].length });
  }
  return out;
}

/**
 * Map of block id -> content.
 * @param {string} text
 * @returns {Map<string, string>}
 */
export function blockMap(text) {
  return new Map(parseBlocks(text).map((b) => [b.id, b.content]));
}

/**
 * Replace a block's inner content. Returns the text unchanged if the block is absent.
 * @param {string} text
 * @param {string} id
 * @param {string} content
 */
export function replaceBlock(text, id, content) {
  const b = parseBlocks(text).find((x) => x.id === id);
  if (!b) return text;
  return text.slice(0, b.start) + wrap(id, content) + text.slice(b.end);
}

/**
 * Remove a block (markers included) and one trailing newline.
 * @param {string} text
 * @param {string} id
 */
export function removeBlock(text, id) {
  const b = parseBlocks(text).find((x) => x.id === id);
  if (!b) return text;
  let endPos = b.end;
  if (text[endPos] === '\n') endPos++;
  return text.slice(0, b.start) + text.slice(endPos);
}

/**
 * Insert a new block after an existing block (or before one, or at the end).
 * @param {string} text
 * @param {string} id
 * @param {string} content
 * @param {{after?: string|null, before?: string|null}} anchor
 */
export function insertBlock(text, id, content, anchor) {
  const blocks = parseBlocks(text);
  const block = wrap(id, content);
  const after = anchor.after ? blocks.find((b) => b.id === anchor.after) : null;
  if (after) return text.slice(0, after.end) + '\n' + block + text.slice(after.end);
  const before = anchor.before ? blocks.find((b) => b.id === anchor.before) : null;
  if (before) return text.slice(0, before.start) + block + '\n' + text.slice(before.start);
  return text.replace(/\n*$/, '\n\n') + block + '\n';
}
