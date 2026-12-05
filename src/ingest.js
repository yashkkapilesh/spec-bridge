// Input loading and normalisation: Markdown, HTML (incl. Google Docs export),
// Notion Markdown export, Google Docs Markdown export. Everything becomes
// Markdown lines plus a map back to the original source line numbers.
import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { MAX_INPUT_BYTES } from './util.js';

/**
 * @typedef {object} Ingested
 * @property {'markdown'|'html'|'google-doc-html'|'notion-markdown'|'google-doc-markdown'} format
 * @property {string[]} lines      Normalised Markdown lines.
 * @property {number[]} lineMap    lineMap[i] = 1-based line number in the original source for lines[i].
 * @property {string} sourceName
 * @property {string} [htmlTitle]
 */

/**
 * Read a PRD from disk with a size cap.
 * @param {string} path
 * @returns {Ingested}
 */
export function ingestFile(path) {
  const st = statSync(path);
  if (!st.isFile()) throw new Error(`Not a file: ${path}`);
  if (st.size > MAX_INPUT_BYTES) throw new Error(`Input too large (${st.size} bytes; max ${MAX_INPUT_BYTES}).`);
  return ingestText(readFileSync(path, 'utf8'), basename(path));
}

/**
 * Normalise PRD text of any supported format.
 * @param {string} text
 * @param {string} [sourceName]
 * @returns {Ingested}
 */
export function ingestText(text, sourceName = 'prd.md') {
  if (typeof text !== 'string') throw new Error('PRD text must be a string');
  if (Buffer.byteLength(text, 'utf8') > MAX_INPUT_BYTES) throw new Error(`Input too large (max ${MAX_INPUT_BYTES} bytes).`);
  text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  if (looksLikeHtml(text, sourceName)) {
    const { lines, lineMap, title } = htmlToMarkdown(text);
    const gdoc = /docs-internal-guid|lst-kix_|class="c\d+"|<meta[^>]+google/i.test(text);
    return { format: gdoc ? 'google-doc-html' : 'html', lines, lineMap, sourceName, htmlTitle: title };
  }
  const isNotion = /[0-9a-f]{32}\.md$/i.test(sourceName) || /^\s*<\/?aside>\s*$/m.test(text) || /\]\([^)]*%20[0-9a-f]{32}/i.test(text);
  const isGdocMd = !isNotion && (text.match(/\\[-.#*_>]/g) || []).length >= 3;
  const lines = text.split('\n').map((l) => normaliseMdLine(l));
  return {
    format: isNotion ? 'notion-markdown' : isGdocMd ? 'google-doc-markdown' : 'markdown',
    lines,
    lineMap: lines.map((_, i) => i + 1),
    sourceName,
  };
}

/**
 * Line-preserving clean-up for Markdown exports (never changes line count).
 * @param {string} line
 */
function normaliseMdLine(line) {
  if (/^\s*<\/?(aside|details|summary)[^>]*>\s*$/i.test(line)) return '';
  return line
    .replace(/\t/g, '    ')
    .replace(/ /g, ' ')
    .replace(/[​‌‍]/g, '');
}

/**
 * @param {string} text
 * @param {string} name
 */
function looksLikeHtml(text, name) {
  if (/\.html?$/i.test(name)) return true;
  const head = text.slice(0, 2000).trimStart().toLowerCase();
  return head.startsWith('<!doctype html') || head.startsWith('<html') || /^<(body|div|h1|p)[\s>]/.test(head);
}

const ENTITIES = /** @type {Record<string,string>} */ ({
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', rarr: '→', larr: '←', bull: '•', middot: '·',
});

/** @param {string} s */
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) && cp > 0 && cp < 0x110000 ? String.fromCodePoint(cp) : '';
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/**
 * Minimal, safe HTML → Markdown converter (no DOM, no eval). Handles headings,
 * paragraphs, lists (incl. Google Docs flat `lst-kix_*-N` lists), tables and breaks.
 * @param {string} html
 * @returns {{lines: string[], lineMap: number[], title: string}}
 */
export function htmlToMarkdown(html) {
  /** @type {string[]} */ const lines = [];
  /** @type {number[]} */ const lineMap = [];
  let cur = '';
  let curLine = 1;
  let srcLine = 1;
  let skip = '';
  let title = '';
  let inTitle = false;
  /** @type {{tag:string, depth:number}[]} */ const lists = [];
  let rowCells = 0;
  let inCell = false;
  let tableRows = 0;
  let headerDone = false;

  const flush = () => {
    const t = cur.replace(/[ \t]+/g, ' ').replace(/^\s+$/, '');
    if (t.trim()) {
      lines.push(t.replace(/\s+$/, ''));
      lineMap.push(curLine);
    }
    cur = '';
  };
  const blank = () => {
    flush();
    if (lines.length && lines[lines.length - 1] !== '') {
      lines.push('');
      lineMap.push(srcLine);
    }
  };
  const start = (prefix) => {
    flush();
    cur = prefix;
    curLine = srcLine;
  };

  const re = /<!--[\s\S]*?-->|<[^>]*>|[^<]+/g;
  let m;
  while ((m = re.exec(html))) {
    const tok = m[0];
    const nl = (tok.match(/\n/g) || []).length;
    if (tok.startsWith('<!--')) {
      srcLine += nl;
      continue;
    }
    if (tok[0] === '<') {
      const tm = /^<\s*(\/?)\s*([a-z0-9]+)([^>]*)>/i.exec(tok);
      if (tm) {
        const close = tm[1] === '/';
        const tag = tm[2].toLowerCase();
        const attrs = tm[3] || '';
        if (skip) {
          if (close && tag === skip) skip = '';
        } else if (!close && (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template')) {
          skip = tag;
        } else if (tag === 'title') {
          inTitle = !close;
        } else if (/^h[1-6]$/.test(tag)) {
          if (close) blank();
          else {
            blank();
            start('#'.repeat(Number(tag[1])) + ' ');
          }
        } else if (inCell && (tag === 'p' || tag === 'div' || tag === 'span')) {
          if (close && !cur.endsWith(' ')) cur += ' ';
        } else if (tag === 'p' || tag === 'div' || tag === 'blockquote' || tag === 'section' || tag === 'article') {
          if (close) {
            if (!lists.length) blank();
            else flush();
          } else if (!lists.length) {
            blank();
            const cls = /class\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? '';
            if (/\btitle\b/.test(cls)) start('# ');
            else curLine = srcLine;
          }
        } else if (tag === 'ul' || tag === 'ol') {
          if (close) {
            lists.pop();
            if (!lists.length) blank();
          } else {
            const cls = /class\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? '';
            const g = /lst-kix_[a-z0-9]+-(\d+)/i.exec(cls);
            const depth = g ? Number(g[1]) : lists.length;
            if (!lists.length) blank();
            lists.push({ tag, depth });
          }
        } else if (tag === 'li') {
          if (!close) {
            const top = lists[lists.length - 1] ?? { tag: 'ul', depth: 0 };
            start('  '.repeat(top.depth) + (top.tag === 'ol' ? '1. ' : '- '));
          } else flush();
        } else if (tag === 'br') {
          flush();
          curLine = srcLine;
        } else if (tag === 'table') {
          if (!close) {
            blank();
            tableRows = 0;
            headerDone = false;
          } else blank();
        } else if (tag === 'tr') {
          if (!close) {
            start('|');
            rowCells = 0;
          } else {
            flush();
            tableRows++;
            if (!headerDone && rowCells > 0) {
              lines.push('|' + ' --- |'.repeat(rowCells));
              lineMap.push(srcLine);
              headerDone = true;
            }
          }
        } else if (tag === 'td' || tag === 'th') {
          if (close) {
            cur = cur.replace(/\s+$/, '') + ' |';
            rowCells++;
            inCell = false;
          } else {
            cur += ' ';
            inCell = true;
          }
        }
      }
      srcLine += nl;
      continue;
    }
    // text node
    if (!skip) {
      const text = decodeEntities(tok).replace(/\s+/g, ' ');
      if (inTitle) title += text;
      else if (text.trim()) {
        if (!cur) curLine = srcLine + (tok.match(/^\s*/)?.[0].match(/\n/g) || []).length;
        cur += text;
      } else if (cur && !cur.endsWith(' ')) cur += ' ';
    }
    srcLine += nl;
  }
  flush();
  while (lines.length && lines[lines.length - 1] === '') {
    lines.pop();
    lineMap.pop();
  }
  void tableRows;
  return { lines, lineMap, title: title.trim() };
}
