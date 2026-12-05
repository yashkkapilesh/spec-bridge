// 1200x630 SVG share card: the drawing sheet in miniature. Fonts embedded; every string escaped and fitted.
import { esc, today } from '../util.js';
import { fontFaces, SANS } from './fonts.js';
import { finding, pl } from './finding.js';
import { sectionsOf, drawHorizontal, defs, text, titleBlock, INK } from './flow.js';
import { fit, textWidth, truncate, wrap } from './text.js';

/** @typedef {import('../model.js').Model} Model */

export const CARD = { width: 1200, height: 630, margin: 64 };

/**
 * Layout of the left column: fitted headline and hero, exposed for tests.
 * @param {Model} model
 */
export function cardText(model) {
  const s = model.summary;
  const colW = 528;
  const meta = truncate(`Gap report for ${model.title}`, colW, 22, 400);
  const head = fit(finding(s), { maxWidth: colW, max: 60, min: 44, weight: 800, maxLines: 2 });
  const hero = String(s.blockers);
  const heroSize = textWidth(hero, 160, 900) > colW * 0.6 ? 112 : 160;
  const heroW = textWidth(hero, heroSize, 900);
  const label = wrap(`${pl(s.blockers, 'blocker')} to resolve before an agent starts`, Math.min(270, Math.max(120, colW - heroW - 24)), 24, 600, 2).lines;
  return { colW, meta, head, hero, heroSize, heroW, label };
}

/**
 * 1200x630 SVG share card. No external resources; all text escaped.
 * @param {Model} model
 */
export function toSvg(model) {
  const { width: W, height: H, margin: M } = CARD;
  const t = cardText(model);
  const out = [];
  out.push(text(M, M + 20, t.meta, { size: 22, fill: INK.soft }));
  const lh = Math.round(t.head.size * 1.04);
  let y = M + 40 + Math.round(t.head.size * 0.92);
  for (const line of t.head.lines) {
    out.push(`<text x="${M}" y="${y}" font-size="${t.head.size}" font-weight="800" letter-spacing="${(-0.02 * t.head.size).toFixed(2)}" fill="#fff">${esc(line)}</text>`);
    y += lh;
  }
  const heroBase = 452;
  out.push(`<text x="${M - 4}" y="${heroBase}" font-size="${t.heroSize}" font-weight="900" letter-spacing="${(-0.04 * t.heroSize).toFixed(1)}" fill="${model.summary.blockers ? INK.blocked : '#fff'}">${esc(t.hero)}</text>`);
  const lx = M + t.heroW * 0.95 + 20;
  t.label.forEach((l, i) => out.push(text(lx, heroBase - (t.label.length - 1 - i) * 30, l, { size: 24, weight: 600 })));

  // drawing
  const secs = sectionsOf(model, 7);
  const n = model.requirements.length;
  const unit = n ? Math.min(56, (352 - Math.max(0, secs.length - 1) * 12) / n) : 16;
  const d = drawHorizontal(secs, { id: 'sbc', top: 76, height: 376, labelRight: 776, labelWidth: 190, xA: 786, xB: 868, cellW: 26, xC: 968, unit, labelSize: 20, twoLineLabels: false, showIds: false, figureSize: 48, noteSize: 20 });
  out.push(d.svg);
  if (!n) out.push(text(868, 264, 'No requirements to draw', { size: 22, anchor: 'middle', fill: INK.soft }));
  out.push(titleBlock(704, 486, 432, [[{ label: 'Project', value: model.title, span: 0.46 }, { label: 'Revision', value: (model.sourceHash || '0000000').slice(0, 7), span: 0.24 }, { label: 'Date', value: today(), span: 0.3 }]], { rowH: 56, labelSize: 14, valueSize: 18 }));

  // footer lockup
  const fy = H - M;
  const parts = [
    { s: 'spec-bridge', w: 700, fill: '#fff' },
    { s: 'Part of the PM tools family', w: 400, fill: INK.soft },
    { s: 'github.com/yashkkapilesh/spec-bridge', w: 400, fill: INK.soft },
  ];
  let fx = M;
  for (const p of parts) {
    out.push(text(fx, fy, p.s, { size: 20, weight: p.w, fill: p.fill }));
    fx += textWidth(p.s, 20, p.w) + 22;
  }
  const label = `${finding(model.summary)}. ${model.summary.blockers} ${pl(model.summary.blockers, 'blocker')}. ${model.title}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<style>${fontFaces({ mono: false })}text{font-family:${SANS}}</style>
${defs('sbc', { grid: 24 })}
<rect width="${W}" height="${H}" fill="${INK.field}"/>
<rect width="${W}" height="${H}" fill="url(#sbc-grid)"/>
<rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1.5"/>
${out.join('\n')}
</svg>
`;
}
