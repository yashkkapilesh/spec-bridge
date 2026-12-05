import { enhanceHtml } from './presentation.js';
// Self-contained, XSS-safe HTML gap report, drawn as an engineering drawing sheet.
import { esc, today } from '../util.js';
import { RULES } from '../rules/index.js';
import { VERSION } from '../version.js';
import { fontFaces, SANS, MONO } from './fonts.js';
import { finding, lede, WHY, PATTERN, patternSentence, pl } from './finding.js';
import { sectionsOf, drawHorizontal, drawVertical, defs, text, titleBlock, INK } from './flow.js';

/** @typedef {import('../model.js').Model} Model */
/** @typedef {import('../model.js').Finding} Finding */

export const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

const GRID_BG =
  "data:image/svg+xml,%3Csvg xmlns='http%3A//www.w3.org/2000/svg' width='80' height='80'%3E%3Cpath d='M80 0H0V80' fill='none' stroke='%23fff' stroke-opacity='.14'/%3E%3Cpath d='M16 0V80M32 0V80M48 0V80M64 0V80M0 16H80M0 32H80M0 48H80M0 64H80' stroke='%23fff' stroke-opacity='.05'/%3E%3C/svg%3E";

/**
 * Title-block rows shared by the wide and narrow drawings.
 * @param {Model} model
 * @param {string} source
 */
function sheetRows(model, source) {
  return {
    project: { label: 'Project', value: model.title, span: 1 },
    sheet: { label: 'Sheet', value: '1 of 1', span: 1 },
    source: { label: 'Source', value: source, mono: true, span: 1 },
    rev: { label: 'Revision', value: (model.sourceHash || '0000000').slice(0, 7), mono: true, span: 1 },
    date: { label: 'Date', value: today(), span: 1 },
  };
}

/**
 * @param {number} unit
 */
function scaleNote(unit) {
  return Number.isInteger(unit) ? `Drawn to scale: 1 requirement = ${unit} px.` : 'Drawn to scale: every band is one requirement wide.';
}

/**
 * Wide drawing (desktop).
 * @param {Model} model
 * @param {string} source
 */
export function wideDrawing(model, source) {
  const secs = sectionsOf(model);
  const n = model.requirements.length;
  const W = 1120;
  const unit = n <= 30 ? Math.min(28, Math.max(14, Math.floor(392 / Math.max(1, n)))) : Math.max(1.5, Math.round((420 / n) * 10) / 10);
  const two = secs.length <= 9;
  const lh = two ? 15 * 1.3 + 14 * 1.35 : 15 * 1.45;
  const top = 92;
  const geo = { labelRight: 276, labelWidth: 236, xA: 288, xB: 520, cellW: 80, xC: 800 };
  const minH = Math.max(secs.length * lh, 2 * (34 + 14 * 1.6) + 8);
  const d = drawHorizontal(secs, { id: 'sbw', top, height: minH, ...geo, unit, labelSize: 15, twoLineLabels: two, showIds: unit >= 14, figureSize: 34, noteSize: 14 });
  const yT = top + d.height + 48;
  const rowH = 50;
  const H = yT + rowH * 2 + 32;
  const rows = sheetRows(model, source);
  const tbW = 456;
  const tb = titleBlock(W - 32 - tbW, yT, tbW, [
    [{ ...rows.project, span: 0.74 }, { ...rows.sheet, span: 0.26 }],
    [{ ...rows.source, span: 0.48 }, { ...rows.rev, span: 0.26 }, { ...rows.date, span: 0.26 }],
  ], { rowH, labelSize: 13, valueSize: 15 });
  const legend = [
    `<rect x="32" y="${yT + 6}" width="14" height="14" fill="#fff" fill-opacity="0.85"/>`,
    text(56, yT + 18, 'Agent-ready requirement', { size: 14 }),
    `<rect x="32" y="${yT + 34}" width="14" height="14" fill="url(#sbw-hatch)" stroke="${INK.blocked}" stroke-width="1"/>`,
    text(56, yT + 46, 'Blocked: resolve its blocker first', { size: 14 }),
    text(32, yT + 80, scaleNote(unit), { size: 14, fill: INK.soft }),
  ].join('');
  const captions = [
    text(geo.labelRight, 60, 'PRD sections', { size: 14, fill: INK.soft, anchor: 'end' }),
    text(geo.xB + geo.cellW / 2, 60, 'Requirements', { size: 14, fill: INK.soft, anchor: 'middle' }),
    text(geo.xC, 60, 'Readiness', { size: 14, fill: INK.soft }),
  ].join('');
  const empty = n ? '' : text(W / 2, top + minH / 2, 'No requirements to draw', { size: 16, anchor: 'middle', fill: INK.soft });
  return `<svg class="wide" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(flowLabel(model))}">${defs('sbw')}<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1.5"/>${captions}${d.svg}${empty}${legend}${tb}</svg>`;
}

/**
 * Narrow drawing (phones), vertical flow with numbered balloons.
 * @param {Model} model
 * @param {string} source
 */
export function narrowDrawing(model, source) {
  const secs = sectionsOf(model, 12);
  const W = 360;
  const left = 20;
  const width = W - 2 * left;
  const caption = text(left, 30, 'PRD sections', { size: 13, fill: INK.soft });
  const d = drawVertical(secs, { id: 'sbn', left, width, top: 40 });
  let y = d.bottom + 28;
  const legend = [
    `<rect x="${left}" y="${y}" width="13" height="13" fill="#fff" fill-opacity="0.85"/>`,
    text(left + 22, y + 11, 'Agent-ready', { size: 13 }),
    `<rect x="${left + 120}" y="${y}" width="13" height="13" fill="url(#sbn-hatch)" stroke="${INK.blocked}" stroke-width="1"/>`,
    text(left + 142, y + 11, 'Blocked', { size: 13 }),
  ].join('');
  y += 32;
  const rows = sheetRows(model, source);
  const rowH = 46;
  const tb = titleBlock(left, y, width, [[rows.project], [rows.source], [{ ...rows.rev, span: 0.36 }, { ...rows.date, span: 0.38 }, { ...rows.sheet, span: 0.26 }]], { rowH, labelSize: 13, valueSize: 14 });
  const H = y + rowH * 3 + 20;
  return `<svg class="narrow" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(flowLabel(model))}">${defs('sbn')}<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1.5"/>${caption}${d.svg}${legend}${tb}</svg>`;
}

/** @param {Model} model */
function flowLabel(model) {
  const s = model.summary;
  const secs = sectionsOf(model);
  return `Drawing: ${secs.length} PRD ${pl(secs.length, 'section')} flow into ${s.requirements} ${pl(s.requirements, 'requirement')}; ${s.agentReady} agent-ready, ${s.blocked} blocked.`;
}

/**
 * Findings of one severity grouped by rule, most frequent first.
 * @param {Finding[]} list
 */
function groupByRule(list) {
  /** @type {Map<string, Finding[]>} */ const m = new Map();
  for (const f of list) m.set(f.rule, [...(m.get(f.rule) ?? []), f]);
  const order = RULES.map((r) => r.id);
  return [...m].sort((a, b) => b[1].length - a[1].length || order.indexOf(a[0]) - order.indexOf(b[0]));
}

/** @param {Finding} f */
function findingItem(f) {
  return `<li><div class="where"><code>${esc(f.itemId)}</code><span>line ${esc(f.line)}</span></div><div class="what"><p>${esc(f.message)}</p>${f.suggestion ? `<p class="fix"><b>Fix:</b> ${esc(f.suggestion)}</p>` : ''}</div><code class="ref">${esc(f.ref)}</code></li>`;
}

/**
 * @param {Finding[]} list
 * @param {boolean} compactSame  collapse a group whose messages are all the same
 */
function groups(list, compactSame) {
  return groupByRule(list)
    .map(([rule, fs]) => {
      const title = fs[0].title;
      const head = `<h3>${esc(title)} <span class="n">${fs.length}</span></h3><p class="why">${esc(WHY[rule] ?? RULES.find((r) => r.id === rule)?.description ?? '')}</p>`;
      const same = fs.every((f) => f.message === fs[0].message && f.suggestion === fs[0].suggestion);
      if (compactSame && same && fs.length > 3) {
        return `<section class="group">${head}<p class="ids">${fs.map((f) => `<code>${esc(f.itemId)}</code>`).join(' ')}</p><details><summary>Show all ${fs.length} with line numbers</summary><ol class="findings">${fs.map(findingItem).join('')}</ol></details></section>`;
      }
      return `<section class="group">${head}<ol class="findings">${fs.map(findingItem).join('')}</ol></section>`;
    })
    .join('');
}

/** @param {'ready'|'blocked'} st @param {string} [readyWord] @param {string} [blockedWord] */
function status(st, readyWord = 'Ready', blockedWord = 'Blocked') {
  return st === 'ready' ? `<span class="st ok"><i aria-hidden="true"></i>${readyWord}</span>` : `<span class="st no"><i aria-hidden="true"></i>${blockedWord}</span>`;
}

/**
 * Self-contained, XSS-safe HTML report.
 * @param {Model} model
 * @param {string} source
 */
function raw_toHtml(model, source) {
  const s = model.summary;
  const blockers = model.findings.filter((f) => f.severity === 'blocker');
  const warnings = model.findings.filter((f) => f.severity === 'warning');
  const secs = sectionsOf(model);
  const fig = (/** @type {string|number} */ n, /** @type {string} */ label, cls = '') => `<div class="fig${cls}"><b>${esc(n)}</b><span>${esc(label)}</span></div>`;
  const reqRows = secs
    .map((sec) => {
      const head = `<tr class="sec"><th colspan="5" scope="rowgroup">${esc(sec.name)} <span>${sec.ready} ready${sec.blocked ? `, ${sec.blocked} blocked` : ''}</span></th></tr>`;
      const rows = sec.reqs.map(
        (r) =>
          `<tr><td class="id"><code>${esc(r.id)}</code></td><td>${status(r.status)}</td><td class="req">${esc(r.ears.ears)}<span class="orig">PRD: ${esc(r.text)}</span>${r.llm ? `<span class="orig">LLM suggestion (unverified, ${esc(r.llm.provider)}): ${esc(r.llm.ears)}${r.llm.question ? ` Ask: ${esc(r.llm.question)}` : ''}</span>` : ''}</td><td class="pat">${esc(PATTERN[r.ears.pattern] ?? r.ears.pattern)}</td><td class="num"><code>${esc(r.line)}</code></td></tr>`,
      );
      return `<tbody>${head}${rows.join('')}</tbody>`;
    })
    .join('');
  const sc = model.successCriteria.length
    ? `<section class="block" aria-labelledby="h-sc"><h2 id="h-sc">Success criteria <span class="n">${model.successCriteria.length}</span></h2><div class="scroll"><table class="data req-table"><thead><tr><th scope="col">ID</th><th scope="col">Status</th><th scope="col">Criterion</th><th scope="col" class="num">Line</th></tr></thead><tbody>${model.successCriteria
        .map((c) => `<tr><td class="id"><code>${esc(c.id)}</code></td><td>${status(c.status, 'Measurable', 'Not measurable')}</td><td class="req">${esc(c.text)}</td><td class="num"><code>${esc(c.line)}</code></td></tr>`)
        .join('')}</tbody></table></div></section>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${esc(finding(s))}: ${esc(model.title)} (spec-bridge gap report)</title>
<style>
${fontFaces()}
:root{--paper:#fff;--ink:#111;--ink2:#555;--rule:#E4E4E4;--field:${INK.field};--no:#B42318;--amber:${INK.blocked};--sans:${SANS};--mono:${MONO};color-scheme:light}
:root[data-theme=dark]{--paper:#121212;--ink:#F2F2F2;--ink2:#ABABAB;--rule:#2C2C2C;--field:#1A43C4;--no:#FF8B80;color-scheme:dark}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--paper:#121212;--ink:#F2F2F2;--ink2:#ABABAB;--rule:#2C2C2C;--field:#1A43C4;--no:#FF8B80;color-scheme:dark}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.55 var(--sans)}
.wrap{width:min(1120px,calc(100% - 2 * max(5vw,16px)));margin-inline:auto}
code{font-family:var(--mono);font-size:13px;overflow-wrap:anywhere}
.sheet{background-color:var(--field);background-image:url("${GRID_BG}");color:#fff;padding:48px 0 56px}
.meta{margin:0;font-size:16px;color:rgba(255,255,255,.82)}
.meta b{font-weight:600;color:#fff}
h1{margin:8px 0 16px;font-size:48px;line-height:1.05;font-weight:800;letter-spacing:-.02em;max-width:22ch;text-wrap:balance}
.lede{margin:0;max-width:62ch;font-size:16px;color:rgba(255,255,255,.88);text-wrap:pretty}
.figs{display:flex;flex-wrap:wrap;align-items:flex-end;margin:40px 0 48px;padding:0}
.fig{display:flex;flex-direction:column;padding:0 32px;border-left:1px solid rgba(255,255,255,.4);min-width:0}
.fig:first-child{padding-left:0;border-left:0}
.fig b{font-size:48px;line-height:1;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.fig.hero b{font-size:112px;font-weight:900;letter-spacing:-.04em;line-height:.86}
.fig span{margin-top:10px;font-size:16px;color:rgba(255,255,255,.82)}
.fig.hero span{color:#fff;font-weight:600}
.drawing{margin:0}
.drawing svg{display:block;width:100%;height:auto;font-family:var(--sans)}
.drawing .narrow{display:none;max-width:560px}
main{padding:24px 0 16px}
.block{margin:48px 0 0;min-width:0}
h2{margin:0 0 8px;font-size:24px;line-height:1.2;font-weight:700;letter-spacing:-.01em}
h2 .n,h3 .n{color:var(--ink2);font-weight:400}
.intro{margin:0 0 24px;max-width:70ch;color:var(--ink2)}
.group{border-top:1px solid var(--ink);padding:16px 0 8px;min-width:0}
h3{margin:0;font-size:16px;font-weight:700}
.why{margin:2px 0 8px;color:var(--ink2);max-width:70ch}
.findings{list-style:none;margin:0;padding:0}
.findings li{display:grid;grid-template-columns:120px minmax(0,1fr) 64px;gap:0 24px;padding:12px 0;border-top:1px solid var(--rule)}
.findings li:first-child{border-top:0}
.where{display:flex;flex-direction:column;min-width:0}
.where code{font-size:13px;font-weight:700}
.where span,.ref{color:var(--ink2);font-size:13px}
.ref{text-align:right}
.what{min-width:0}
.what p{margin:0;max-width:70ch}
.fix{color:var(--ink2)}
.fix b{color:var(--ink);font-weight:600}
.ids{margin:0 0 8px;display:flex;flex-wrap:wrap;gap:4px 12px}
details{margin:0 0 8px}
summary{cursor:pointer;color:var(--ink2);font-size:13px;padding:8px 0;min-height:44px;display:flex;align-items:center}
summary:hover{color:var(--ink)}
summary:focus-visible{outline:2px solid var(--field);outline-offset:2px}
.scroll{overflow-x:auto;min-width:0}
table.data{width:100%;border-collapse:collapse}
.data th,.data td{text-align:left;vertical-align:top;padding:10px 16px 10px 0;border-bottom:1px solid var(--rule)}
.data thead th{font-size:13px;font-weight:600;color:var(--ink2);border-bottom:1px solid var(--ink)}
.data .sec th{padding-top:24px;font-size:16px;font-weight:700;border-bottom:1px solid var(--ink)}
.data .sec span{font-weight:400;color:var(--ink2);font-size:13px;margin-left:8px}
.data td.id{white-space:nowrap}
.data td.id code{font-weight:700}
.data .num{text-align:right;padding-right:0;font-variant-numeric:tabular-nums}
.data .pat{font-size:13px;color:var(--ink2);white-space:nowrap}
.data .req{max-width:70ch;min-width:0}
.orig{display:block;margin-top:4px;font-size:13px;color:var(--ink2)}
.st{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
.st i{width:12px;height:12px;flex:none;background:var(--field)}
.st.no{color:var(--no);font-weight:600}
.st.no i{background:repeating-linear-gradient(45deg,var(--amber) 0 2px,var(--field) 2px 5px)}
.empty{margin:0;padding:16px 0;border-top:1px solid var(--ink)}
footer{margin:64px auto 0;padding:24px 0 48px;border-top:1px solid var(--rule);font-size:13px;color:var(--ink2)}
.lockup{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0 0 8px}
.lockup b{color:var(--ink);font-weight:700}
footer p{margin:0;max-width:70ch}
@media (max-width:960px){
.drawing .wide{display:none}.drawing .narrow{display:block}
.figs{display:grid;grid-template-columns:repeat(2,minmax(0,max-content));gap:24px 0;margin:32px 0 40px}
.fig{padding:0 32px 0 24px}.fig:nth-child(2n){padding-left:0;border-left:0}
.fig.hero{grid-column:1/-1;padding:0}
}
@media (max-width:640px){
h1{font-size:40px}
.sheet{padding:32px 0 40px}
.fig b{font-size:44px}.fig.hero b{font-size:96px}
.findings li{grid-template-columns:minmax(0,1fr) auto;gap:4px 16px}
.where{flex-direction:row;gap:12px;align-items:baseline}
.what{grid-column:1/-1;grid-row:2}
.data.req-table thead{display:none}
.data.req-table tr{display:grid;grid-template-columns:auto 1fr auto;gap:4px 16px;padding:12px 0;border-bottom:1px solid var(--rule)}
.data.req-table td{border:0;padding:0}
.data.req-table td.req{grid-column:1/-1;grid-row:2}
.data.req-table td.pat{grid-column:1/-1;grid-row:3}
.data.req-table tr.sec{display:block;border-bottom:1px solid var(--ink);padding:24px 0 8px}
.data.req-table tr.sec th{display:block;padding:0;border:0}
}
@media print{.sheet{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>
</head>
<body>
<header class="sheet">
<div class="wrap">
<p class="meta">Gap report for <b>${esc(model.title)}</b></p>
<h1>${esc(finding(s))}</h1>
<p class="lede">${esc(lede(s))}</p>
<div class="figs">
${fig(s.blockers, `${pl(s.blockers, 'blocker')} to resolve`, ' hero')}${fig(`${s.readiness}%`, 'agent-ready')}${fig(s.warnings, pl(s.warnings, 'warning'))}${fig(s.scenarios, `${pl(s.scenarios, 'scenario')}, ${s.derivedScenarios} derived`)}${fig(s.stories, pl(s.stories, 'user story', 'user stories'))}
</div>
<figure class="drawing">
${wideDrawing(model, source)}
${narrowDrawing(model, source)}
</figure>
</div>
</header>
<main class="wrap">
<section class="block" aria-labelledby="h-blockers">
<h2 id="h-blockers">Blockers <span class="n">${blockers.length}</span></h2>
${blockers.length ? `<p class="intro">Each blocker is something a coding agent would otherwise guess. Fix it in the PRD, then run spec-bridge again. In the generated specs each one is a <code>[NEEDS CLARIFICATION]</code> marker.</p>${groups(blockers, false)}` : '<p class="empty">None. Every requirement is agent-ready.</p>'}
</section>
<section class="block" aria-labelledby="h-reqs">
<h2 id="h-reqs">Requirements <span class="n">${s.requirements}</span></h2>
<p class="intro">${s.requirements ? `Rewritten in EARS: ${esc(patternSentence(s.byPattern))}. Grouped by the PRD section they came from, with the original wording and its line.` : 'No requirements were found.'}</p>
${s.requirements ? `<div class="scroll"><table class="data req-table"><thead><tr><th scope="col">ID</th><th scope="col">Status</th><th scope="col">Requirement (EARS)</th><th scope="col">Pattern</th><th scope="col" class="num">Line</th></tr></thead>${reqRows}</table></div>` : ''}
</section>
${sc}
<section class="block" aria-labelledby="h-warn">
<h2 id="h-warn">Warnings <span class="n">${warnings.length}</span></h2>
${warnings.length ? `<p class="intro">Warnings do not block a handoff, but each one leaves the spec weaker than it could be.</p>${groups(warnings, true)}` : '<p class="empty">None.</p>'}
</section>
</main>
<footer class="wrap">
<p class="lockup"><b>spec-bridge</b><span>Part of the PM tools family</span><span>github.com/yashkkapilesh/spec-bridge</span></p>
<p>Generated locally from <code>${esc(source)}</code> (${esc(model.format)}) by spec-bridge ${esc(VERSION)}. Deterministic: the same PRD always gives the same report. Nothing left this machine.</p>
</footer>
</body>
</html>
`;
}

export function toHtml(...args) { return enhanceHtml(raw_toHtml(...args)); }
