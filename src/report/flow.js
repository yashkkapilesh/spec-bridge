// The signature picture: an engineering drawing of PRD sections -> requirements -> agent-ready / blocked,
// drawn as straight ribbons whose widths are true quantities (one unit = one requirement).
import { esc } from '../util.js';
import { textWidth, truncate } from './text.js';

/** @typedef {import('../model.js').Model} Model */
/** @typedef {import('../model.js').Requirement} Requirement */
/**
 * @typedef {object} Section
 * @property {string} name
 * @property {Requirement[]} reqs
 * @property {number} ready
 * @property {number} blocked
 */
/** @typedef {{a0: number, a1: number}} Span  Position across the flow axis. */

export const INK = {
  field: '#1D4ED8',
  line: '#FFFFFF',
  soft: 'rgba(255,255,255,0.78)',
  faint: 'rgba(255,255,255,0.5)',
  blocked: '#FFC53D',
  onBlocked: '#14286B',
};

/**
 * Requirements grouped by the PRD section they came from, in document order.
 * @param {Model} model
 * @param {number} [maxSections]  merge the smallest tail into "N other sections"
 * @returns {Section[]}
 */
export function sectionsOf(model, maxSections = Infinity) {
  /** @type {Map<string, Section>} */ const map = new Map();
  for (const r of model.requirements) {
    const name = (r.group || r.section || '').replace(/^\d+(\.\d+)*\.?\s*/, '').trim() || 'Requirements';
    const s = map.get(name) ?? { name, reqs: [], ready: 0, blocked: 0 };
    s.reqs.push(r);
    if (r.status === 'ready') s.ready++;
    else s.blocked++;
    map.set(name, s);
  }
  const all = [...map.values()];
  if (all.length <= maxSections) return all;
  const keep = all.slice(0, maxSections - 1);
  const rest = all.slice(maxSections - 1);
  const other = { name: `${rest.length} other sections`, reqs: rest.flatMap((s) => s.reqs), ready: 0, blocked: 0 };
  for (const s of rest) {
    other.ready += s.ready;
    other.blocked += s.blocked;
  }
  return [...keep, other];
}

/**
 * Geometry of the flow across the flow axis. Pure: positions only, no drawing.
 * @param {Section[]} secs
 * @param {{unit: number, gapA: number, gapB: number, gapC: number}} o
 */
export function flowLayout(secs, o) {
  const n = secs.reduce((t, s) => t + s.reqs.length, 0);
  const ready = secs.reduce((t, s) => t + s.ready, 0);
  const blocked = n - ready;
  const S = secs.length;
  const hA = n * o.unit + Math.max(0, S - 1) * o.gapA;
  const hB = n * o.unit + Math.max(0, S - 1) * o.gapB;
  const hC = n * o.unit + (ready && blocked ? o.gapC : 0);
  const span = Math.max(hA, hB, hC);
  /** @type {(Span & {section: Section})[]} */ const A = [];
  /** @type {(Span & {req: Requirement, si: number})[]} */ const B = [];
  let a = (span - hA) / 2;
  let b = (span - hB) / 2;
  secs.forEach((s, si) => {
    A.push({ a0: a, a1: a + s.reqs.length * o.unit, section: s });
    a += s.reqs.length * o.unit + o.gapA;
    for (const req of s.reqs) {
      B.push({ a0: b, a1: b + o.unit, req, si });
      b += o.unit;
    }
    b += o.gapB;
  });
  const c0 = (span - hC) / 2;
  const C = {
    ready: { a0: c0, a1: c0 + ready * o.unit, n: ready },
    blocked: { a0: c0 + ready * o.unit + (ready && blocked ? o.gapC : 0), a1: c0 + hC, n: blocked },
  };
  const slot = { ready: C.ready.a0, blocked: C.blocked.a0 };
  const ribbonsAB = A.map((x, si) => {
    const cells = B.filter((c) => c.si === si);
    return { from: { a0: x.a0, a1: x.a1 }, to: { a0: cells[0]?.a0 ?? x.a0, a1: cells[cells.length - 1]?.a1 ?? x.a1 } };
  });
  const ribbonsBC = B.map((c) => {
    const k = c.req.status === 'ready' ? 'ready' : 'blocked';
    const to = { a0: slot[k], a1: slot[k] + o.unit };
    slot[k] += o.unit;
    return { from: { a0: c.a0, a1: c.a1 }, to, status: k };
  });
  return { n, ready, blocked, span, A, B, C, ribbonsAB, ribbonsBC };
}

/**
 * Spread label positions so neighbours are at least `gap` apart, inside [lo, hi].
 * @param {number[]} wanted  sorted target positions
 * @param {number} gap
 * @param {number} lo
 * @param {number} hi
 * @returns {number[]}
 */
export function spread(wanted, gap, lo, hi) {
  const p = wanted.map((w) => Math.min(hi, Math.max(lo, w)));
  for (let i = 1; i < p.length; i++) p[i] = Math.max(p[i], p[i - 1] + gap);
  for (let i = p.length - 1; i >= 0; i--) p[i] = Math.min(p[i], i === p.length - 1 ? hi : p[i + 1] - gap);
  for (let i = 0; i < p.length; i++) p[i] = Math.max(p[i], i === 0 ? lo : p[i - 1] + gap);
  return p;
}

const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;

/**
 * Straight ribbon between two spans. horizontal: flow runs left to right.
 * @param {number} f0 flow-axis start
 * @param {number} f1 flow-axis end
 * @param {Span} from
 * @param {Span} to
 * @param {boolean} horizontal
 */
function ribbon(f0, f1, from, to, horizontal) {
  const pts = [
    [f0, from.a0],
    [f1, to.a0],
    [f1, to.a1],
    [f0, from.a1],
  ];
  return pts.map(([f, a]) => (horizontal ? `${r1(f)},${r1(a)}` : `${r1(a)},${r1(f)}`)).join(' ');
}

/**
 * Shared <defs>: hatch for blocked material and a fine drafting grid.
 * @param {string} id  unique prefix
 * @param {{grid?: number}} [o]
 */
export function defs(id, o = {}) {
  const g = o.grid ?? 16;
  return `<defs><pattern id="${id}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${INK.blocked}" fill-opacity="0.16"/><line x1="0" y1="0" x2="0" y2="6" stroke="${INK.blocked}" stroke-width="2.2"/></pattern>` +
    `<pattern id="${id}-grid" width="${g * 5}" height="${g * 5}" patternUnits="userSpaceOnUse"><path d="M${g * 5} 0H0V${g * 5}" fill="none" stroke="#fff" stroke-opacity="0.16" stroke-width="1"/>` +
    [1, 2, 3, 4].map((k) => `<path d="M${g * k} 0V${g * 5}M0 ${g * k}H${g * 5}" stroke="#fff" stroke-opacity="0.06" stroke-width="1"/>`).join('') +
    `</pattern></defs>`;
}

/**
 * Text element. All strings are escaped here.
 * @param {number} x
 * @param {number} y
 * @param {string} s
 * @param {{size: number, weight?: number, fill?: string, anchor?: 'start'|'middle'|'end', mono?: boolean, cls?: string}} o
 */
export function text(x, y, s, o) {
  const attrs = [`x="${r1(x)}"`, `y="${r1(y)}"`, `font-size="${o.size}"`];
  if (o.weight && o.weight !== 400) attrs.push(`font-weight="${o.weight}"`);
  attrs.push(`fill="${o.fill ?? INK.line}"`);
  if (o.anchor && o.anchor !== 'start') attrs.push(`text-anchor="${o.anchor}"`);
  if (o.mono) attrs.push('font-family="\'JetBrains Mono\', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"');
  return `<text ${attrs.join(' ')}>${esc(s)}</text>`;
}

/**
 * Dimension line with drafting ticks, along the across-axis at flow position f.
 * @param {number} f
 * @param {Span} s
 * @param {boolean} horizontal
 */
function dimension(f, s, horizontal) {
  if (s.a1 - s.a0 < 1) return '';
  const t = 4;
  if (horizontal) {
    return `<path d="M${r1(f - 14)} ${r1(s.a0)}H${r1(f + 6)}M${r1(f - 14)} ${r1(s.a1)}H${r1(f + 6)}M${r1(f)} ${r1(s.a0)}V${r1(s.a1)}M${r1(f - t)} ${r1(s.a0 + t)}L${r1(f + t)} ${r1(s.a0 - t)}M${r1(f - t)} ${r1(s.a1 + t)}L${r1(f + t)} ${r1(s.a1 - t)}" stroke="#fff" stroke-width="1" fill="none"/>`;
  }
  return `<path d="M${r1(s.a0)} ${r1(f - 14)}V${r1(f + 6)}M${r1(s.a1)} ${r1(f - 14)}V${r1(f + 6)}M${r1(s.a0)} ${r1(f)}H${r1(s.a1)}M${r1(s.a0 - t)} ${r1(f + t)}L${r1(s.a0 + t)} ${r1(f - t)}M${r1(s.a1 - t)} ${r1(f + t)}L${r1(s.a1 + t)} ${r1(f - t)}" stroke="#fff" stroke-width="1" fill="none"/>`;
}

/**
 * Horizontal flow (wide report and share card). Returns SVG elements, not a document.
 * @param {Section[]} secs
 * @param {object} o
 * @param {string} o.id
 * @param {number} o.top          y of the drawing area
 * @param {number} o.height       height of the drawing area
 * @param {number} o.labelRight   x where section labels end
 * @param {number} o.labelWidth   max label width
 * @param {number} o.xA           x of section nodes
 * @param {number} o.xB           x of requirement cells
 * @param {number} o.cellW
 * @param {number} o.xC           x of readiness nodes
 * @param {number} o.unit
 * @param {number} o.labelSize
 * @param {boolean} o.twoLineLabels
 * @param {boolean} o.showIds
 * @param {number} o.figureSize   size of the ready/blocked numerals
 * @param {number} o.noteSize     size of the small notes
 */
export function drawHorizontal(secs, o) {
  const L = flowLayout(secs, { unit: o.unit, gapA: o.unit >= 8 ? 12 : 8, gapB: 4, gapC: 20 });
  const off = o.top + Math.max(0, (o.height - L.span) / 2);
  const y = (/** @type {number} */ a) => off + a;
  const shift = (/** @type {Span} */ s) => ({ a0: y(s.a0), a1: y(s.a1) });
  const nodeW = 10;
  const out = [];
  // ribbons first, so nodes and cells sit on top
  L.ribbonsAB.forEach((rb) => out.push(`<polygon points="${ribbon(o.xA + nodeW, o.xB, shift(rb.from), shift(rb.to), true)}" fill="#fff" fill-opacity="0.2"/>`));
  for (const rb of L.ribbonsBC) {
    const pts = ribbon(o.xB + o.cellW, o.xC, shift(rb.from), shift(rb.to), true);
    out.push(rb.status === 'ready' ? `<polygon points="${pts}" fill="#fff" fill-opacity="0.2"/>` : `<polygon points="${pts}" fill="url(#${o.id}-hatch)"/>`);
  }
  for (const a of L.A) out.push(`<rect x="${o.xA}" y="${r1(y(a.a0))}" width="${nodeW}" height="${r1(Math.max(1, a.a1 - a.a0))}" fill="#fff"/>`);
  for (const c of L.B) {
    const blocked = c.req.status !== 'ready';
    const h = c.a1 - c.a0;
    out.push(`<rect x="${o.xB}" y="${r1(y(c.a0))}" width="${o.cellW}" height="${r1(h)}" fill="${blocked ? INK.blocked : '#fff'}" fill-opacity="${blocked ? 1 : 0.14}" stroke="${INK.field}" stroke-width="${h >= 4 ? 1 : 0}"/>`);
    if (o.showIds) out.push(text(o.xB + o.cellW / 2, y(c.a0) + h / 2 + o.noteSize * 0.36, c.req.id, { size: o.noteSize - 1, anchor: 'middle', mono: true, fill: blocked ? INK.onBlocked : '#fff', weight: blocked ? 700 : 400 }));
  }
  if (L.C.ready.n) out.push(`<rect x="${o.xC}" y="${r1(y(L.C.ready.a0))}" width="${nodeW}" height="${r1(L.C.ready.a1 - L.C.ready.a0)}" fill="#fff"/>`);
  if (L.C.blocked.n) out.push(`<rect x="${o.xC}" y="${r1(y(L.C.blocked.a0))}" width="${nodeW}" height="${r1(L.C.blocked.a1 - L.C.blocked.a0)}" fill="${INK.blocked}"/>`);

  // section labels, spread apart and tied to their node with a leader when moved
  const lh = o.twoLineLabels ? o.labelSize * 1.3 + o.noteSize * 1.35 : o.labelSize * 1.45;
  const centers = L.A.map((a) => y((a.a0 + a.a1) / 2));
  const placed = spread(centers, lh, o.top + lh / 2, o.top + Math.max(o.height, L.span) - lh / 2);
  L.A.forEach((a, i) => {
    const cy = placed[i];
    const s = a.section;
    if (Math.abs(cy - centers[i]) > 1.5) out.push(`<path d="M${o.labelRight + 4} ${r1(cy)}L${o.xA - 3} ${r1(centers[i])}" stroke="#fff" stroke-opacity="0.6" stroke-width="1" fill="none"/>`);
    if (o.twoLineLabels) {
      out.push(text(o.labelRight, cy - 2, truncate(s.name, o.labelWidth, o.labelSize, 600), { size: o.labelSize, weight: 600, anchor: 'end' }));
      const note = s.blocked ? `${s.ready} ready, ${s.blocked} blocked` : `${s.ready} ready`;
      out.push(text(o.labelRight, cy + o.noteSize * 1.25, note, { size: o.noteSize, anchor: 'end', fill: INK.soft }));
    } else {
      out.push(text(o.labelRight, cy + o.labelSize * 0.35, truncate(s.name, o.labelWidth, o.labelSize, 600), { size: o.labelSize, weight: 600, anchor: 'end' }));
    }
  });

  // readiness figures as drafting dimensions
  const dimX = o.xC + nodeW + 22;
  const tx = dimX + 14;
  const figH = o.figureSize + o.noteSize * 1.6;
  const want = [L.C.ready, L.C.blocked].filter((c) => c.n).map((c) => y(c.a0) + o.figureSize * 0.85);
  const at = spread(want, figH + 8, o.top + o.figureSize * 0.85, o.top + Math.max(o.height, L.span) - figH + o.figureSize * 0.85);
  let k = 0;
  for (const [key, label] of /** @type {const} */ ([['ready', 'agent-ready'], ['blocked', 'blocked']])) {
    const c = L.C[key];
    if (!c.n) continue;
    out.push(dimension(dimX, shift(c), true));
    const by = at[k++];
    out.push(text(tx, by, String(c.n), { size: o.figureSize, weight: 800, fill: key === 'blocked' ? INK.blocked : '#fff' }));
    out.push(text(tx, by + o.noteSize * 1.45, label, { size: o.noteSize, fill: INK.soft }));
  }
  return { svg: out.join(''), layout: L, height: Math.max(o.height, L.span) };
}

/**
 * Vertical flow for narrow screens: sections become numbered balloons with a key below.
 * @param {Section[]} secs
 * @param {{id: string, left: number, width: number, top: number}} o
 */
export function drawVertical(secs, o) {
  const n = secs.reduce((t, s) => t + s.reqs.length, 0);
  const gapA = 6;
  const unit = Math.max(0.5, (o.width - Math.max(0, secs.length - 1) * gapA) / Math.max(1, n));
  const L = flowLayout(secs, { unit, gapA, gapB: 2, gapC: 12 });
  const x = (/** @type {number} */ a) => o.left + a;
  const shift = (/** @type {Span} */ s) => ({ a0: x(s.a0), a1: x(s.a1) });
  const out = [];
  const yBall = o.top + 12;
  const yA = o.top + 36;
  const yB = yA + 10 + 64;
  const cellH = 24;
  const yC = yB + cellH + 76;
  L.ribbonsAB.forEach((rb) => out.push(`<polygon points="${ribbon(yA + 10, yB, shift(rb.from), shift(rb.to), false)}" fill="#fff" fill-opacity="0.2"/>`));
  for (const rb of L.ribbonsBC) {
    const pts = ribbon(yB + cellH, yC, shift(rb.from), shift(rb.to), false);
    out.push(rb.status === 'ready' ? `<polygon points="${pts}" fill="#fff" fill-opacity="0.2"/>` : `<polygon points="${pts}" fill="url(#${o.id}-hatch)"/>`);
  }
  for (const a of L.A) out.push(`<rect x="${r1(x(a.a0))}" y="${yA}" width="${r1(Math.max(1, a.a1 - a.a0))}" height="10" fill="#fff"/>`);
  for (const c of L.B) {
    const blocked = c.req.status !== 'ready';
    out.push(`<rect x="${r1(x(c.a0))}" y="${yB}" width="${r1(c.a1 - c.a0)}" height="${cellH}" fill="${blocked ? INK.blocked : '#fff'}" fill-opacity="${blocked ? 1 : 0.14}" stroke="${INK.field}" stroke-width="${unit >= 4 ? 1 : 0}"/>`);
  }
  if (L.C.ready.n) out.push(`<rect x="${r1(x(L.C.ready.a0))}" y="${yC}" width="${r1(L.C.ready.a1 - L.C.ready.a0)}" height="10" fill="#fff"/>`);
  if (L.C.blocked.n) out.push(`<rect x="${r1(x(L.C.blocked.a0))}" y="${yC}" width="${r1(L.C.blocked.a1 - L.C.blocked.a0)}" height="10" fill="${INK.blocked}"/>`);
  // balloons
  const centers = L.A.map((a) => x((a.a0 + a.a1) / 2));
  const placed = spread(centers, 26, o.left + 12, o.left + o.width - 12);
  placed.forEach((cx, i) => {
    out.push(`<path d="M${r1(cx)} ${yBall + 12}L${r1(centers[i])} ${yA - 2}" stroke="#fff" stroke-opacity="0.6" stroke-width="1"/>`);
    out.push(`<circle cx="${r1(cx)}" cy="${yBall}" r="11.5" fill="none" stroke="#fff" stroke-width="1.2"/>`);
    out.push(text(cx, yBall + 4.6, String(i + 1), { size: 13, weight: 700, anchor: 'middle' }));
  });
  // readiness figures
  const yDim = yC + 24;
  const yFig = yDim + 38;
  if (L.C.ready.n) {
    out.push(dimension(yDim, shift(L.C.ready), false));
    out.push(text(x(L.C.ready.a0), yFig, String(L.C.ready.n), { size: 28, weight: 800 }));
    out.push(text(x(L.C.ready.a0), yFig + 19, 'agent-ready', { size: 13, fill: INK.soft }));
  }
  if (L.C.blocked.n) {
    out.push(dimension(yDim, shift(L.C.blocked), false));
    const right = o.left + o.width;
    out.push(text(right, yFig, String(L.C.blocked.n), { size: 28, weight: 800, anchor: 'end', fill: INK.blocked }));
    out.push(text(right, yFig + 19, 'blocked', { size: 13, anchor: 'end', fill: INK.soft }));
  }
  // key
  let ky = yFig + 56;
  secs.forEach((s, i) => {
    out.push(`<circle cx="${o.left + 10}" cy="${ky - 4.5}" r="9.5" fill="none" stroke="#fff" stroke-width="1"/>`);
    out.push(text(o.left + 10, ky, String(i + 1), { size: 13, weight: 700, anchor: 'middle' }));
    const note = s.blocked ? `${s.ready} of ${s.reqs.length} ready` : `${s.ready} ready`;
    const noteW = textWidth(note, 13);
    out.push(text(o.left + 28, ky, truncate(s.name, o.width - 40 - noteW, 14, 600), { size: 14, weight: 600 }));
    out.push(text(o.left + o.width, ky, note, { size: 13, anchor: 'end', fill: INK.soft }));
    ky += 24;
  });
  return { svg: out.join(''), layout: L, bottom: ky - 10 };
}

/**
 * Title block cells, drawn like the corner of a real drawing sheet.
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {{label: string, value: string, mono?: boolean, span: number}[][]} rows  each row's spans sum to 1
 * @param {{rowH: number, labelSize: number, valueSize: number}} o
 */
export function titleBlock(x, y, w, rows, o) {
  const out = [`<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(rows.length * o.rowH)}" fill="none" stroke="#fff" stroke-width="1.5"/>`];
  rows.forEach((row, ri) => {
    const ry = y + ri * o.rowH;
    if (ri) out.push(`<path d="M${r1(x)} ${r1(ry)}H${r1(x + w)}" stroke="#fff" stroke-width="1"/>`);
    let cx = x;
    row.forEach((cell, ci) => {
      const cw = w * cell.span;
      if (ci) out.push(`<path d="M${r1(cx)} ${r1(ry)}V${r1(ry + o.rowH)}" stroke="#fff" stroke-width="1"/>`);
      out.push(text(cx + 8, ry + o.labelSize + 5, cell.label, { size: o.labelSize, fill: INK.soft }));
      const vs = cell.mono ? o.valueSize - 1 : o.valueSize;
      const fitted = cell.mono ? truncateMono(cell.value, cw - 16, vs) : truncate(cell.value, cw - 16, vs, 600);
      out.push(text(cx + 8, ry + o.rowH - 9, fitted, { size: vs, weight: cell.mono ? 400 : 600, mono: cell.mono }));
      cx += cw;
    });
  });
  return out.join('');
}

/**
 * Truncate monospace text (0.6em per char), keeping the end of paths visible.
 * @param {string} s
 * @param {number} maxWidth
 * @param {number} size
 */
export function truncateMono(s, maxWidth, size) {
  const max = Math.max(2, Math.floor(maxWidth / (size * 0.6)));
  const chars = [...String(s ?? '')];
  return chars.length <= max ? chars.join('') : '…' + chars.slice(chars.length - max + 1).join('');
}
