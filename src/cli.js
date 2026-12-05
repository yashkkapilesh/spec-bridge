// Command-line interface. Zero dependencies; hand-rolled argument parsing.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileText, emit, nextFeatureNumber, parseTarget, readPrd } from './generate.js';
import { toTerminal, toMarkdown, toJson, toHtml, toSarif, toSvg, badge } from './report/index.js';
import { headline } from './model.js';
import { readLock, writeLock, makeEntry, priorFromEntry, sync, formatSync, relPosix, safeJoin } from './sync.js';
import { loadConfig } from './config.js';
import { llmImprove, detectProvider, promptFor } from './llm.js';
import { earsWithFindings, serve } from './mcp.js';
import { VERSION } from './version.js';

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEMO_PRD = resolve(HERE, '..', 'examples', 'prd-team-invites.md');

const HELP = `spec-bridge ${VERSION} - the PM's on-ramp to spec-driven development.
Compile a PRD (Markdown, HTML, Google Doc or Notion export) into GitHub Spec Kit and
OpenSpec specs with EARS acceptance criteria, a gap report, and drift detection.

Usage:
  spec-bridge convert <prd> [--target speckit|openspec|both] [--out DIR]
  spec-bridge gaps <prd> [--format terminal|md|json|html|sarif] [-o FILE]
  spec-bridge sync [--dir DIR] [--write] [--prefer prd|spec] [--check]
  spec-bridge ears "<requirement>" ["<requirement>" ...]
  spec-bridge demo [--out DIR]          keyless demo on the bundled example PRD
  spec-bridge mcp                       run the MCP server (stdio)

convert options:
  --target T        speckit | openspec | both (default: both)
  --out DIR         output root (default: .). Writes specs/NNN-slug/spec.md,
                    openspec/changes/<id>/..., and .spec-bridge/lock.json
  --number N        Spec Kit feature number (default: next free in DIR/specs)
  --name SLUG       feature slug (default: from PRD title)
  --report-dir DIR  also write gap-report.{md,json,html} and card.svg
  --force           overwrite existing generated files (prefer "sync --write")
  --dry-run         print the files instead of writing them

gaps options:
  --format F        terminal (default) | md | json | html | sarif
  -o, --output FILE write report to FILE instead of stdout
  --card FILE       write the SVG share card
  --badge           print a shields.io badge snippet
  --max-blockers N  exit 1 if blockers > N (CI gate)
  --min-ready P     exit 1 if agent-ready % < P
  --verbose         list every warning

sync options:
  --dir DIR         directory with .spec-bridge/lock.json (default: .)
  --write           regenerate PRD-side changes; keeps spec-side manual edits
  --prefer prd|spec resolve conflicts (both sides changed) in favour of one side
  --check           exit 1 if any drift is found (CI gate)
  --format F        terminal (default) | md | json

common:
  --strict          treat "no acceptance criteria" as a blocker
  --llm             opt-in: ask an LLM (BYOK) for better EARS on BLOCKED items only;
                    labelled as unverified, never replaces deterministic output
  --config FILE     config file (default: ./.spec-bridge.json if present)
  --no-color        disable ANSI colours (also NO_COLOR=1)
  -h, --help        show help        -v, --version    show version

Exit codes: 0 ok, 1 gate failed / drift (--check) / sync conflict, 2 usage or input error.`;

/**
 * @typedef {object} Args
 * @property {string[]} _
 * @property {Record<string, string|boolean>} flags
 */

const BOOL = new Set(['force', 'dry-run', 'strict', 'llm', 'write', 'check', 'verbose', 'badge', 'no-color', 'help', 'version', 'json']);
const ALIASES = /** @type {Record<string,string>} */ ({ o: 'output', h: 'help', v: 'version', t: 'target' });

/**
 * @param {string[]} argv
 * @returns {Args}
 */
export function parseArgs(argv) {
  /** @type {Args} */ const a = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--') {
      a._.push(...argv.slice(i + 1));
      break;
    }
    const m = /^--?([a-zA-Z][\w-]*)(?:=(.*))?$/.exec(x);
    if (m && !/^-\d/.test(x)) {
      const key = ALIASES[m[1]] ?? m[1];
      if (m[2] !== undefined) a.flags[key] = m[2];
      else if (BOOL.has(key)) a.flags[key] = true;
      else {
        const v = argv[i + 1];
        if (v === undefined || (v.startsWith('-') && v.length > 1)) throw new UsageError(`Missing value for --${key}`);
        a.flags[key] = v;
        i++;
      }
    } else a._.push(x);
  }
  return a;
}

export class UsageError extends Error {}

/**
 * @param {Args} a
 * @param {string} k
 */
const str = (a, k) => (typeof a.flags[k] === 'string' ? /** @type {string} */ (a.flags[k]) : undefined);

/**
 * @param {string|undefined} v
 * @param {string} name
 */
function int(v, name) {
  if (v === undefined) return undefined;
  if (!/^\d+$/.test(v)) throw new UsageError(`--${name} must be a non-negative integer`);
  return Number(v);
}

/**
 * Write a file, creating parent directories.
 * @param {string} path
 * @param {string} content
 */
function put(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/**
 * @param {{out: (s:string)=>void, err: (s:string)=>void, color: boolean, cwd: string}} io
 * @param {Args} a
 */
async function cmdConvert(io, a) {
  const prdPath = a._[1];
  if (!prdPath) throw new UsageError('convert: missing <prd> path');
  const config = loadConfig(str(a, 'config'), io.cwd);
  const target = parseTarget(str(a, 'target') ?? config.target ?? 'both');
  const outDir = resolve(io.cwd, str(a, 'out') ?? '.');
  const prdAbs = resolve(io.cwd, prdPath);
  const source = relPosix(outDir, prdAbs);
  const lock = readLock(outDir);
  const prior = lock.sources[source];
  const strict = !!a.flags.strict || !!config.strict || !!prior?.strict;
  const name = str(a, 'name') ?? prior?.name ?? null;
  const text = readPrd(prdAbs);
  const model = compileText(text, basename(prdAbs), { prior: priorFromEntry(prior), strict, name: name ?? undefined, config });
  // Lock-relative source name keeps sync output byte-identical to convert output.
  model.sourceName = basename(prdAbs);
  if (a.flags.llm) await runLlm(io, model, a);
  const number = int(str(a, 'number'), 'number') ?? prior?.featureNumber ?? nextFeatureNumber(outDir, model.slug);
  const files = emit(model, { target, number, source });
  if (a.flags['dry-run']) {
    for (const f of files) io.out(`===== ${f.path} =====\n${f.content}`);
    io.err(headline(model));
    return 0;
  }
  const existing = files.filter((f) => existsSync(safeJoin(outDir, f.path)));
  if (existing.length && !a.flags.force) {
    io.err(`Refusing to overwrite ${existing.length} existing file(s), e.g. ${existing[0].path}.`);
    io.err(prior ? 'Use "spec-bridge sync --write" to apply PRD changes while keeping manual spec edits, or --force to overwrite.' : 'Use --force to overwrite.');
    return 2;
  }
  for (const f of files) put(safeJoin(outDir, f.path), f.content);
  lock.sources[source] = makeEntry(model, files, { target, number, name, strict });
  writeLock(outDir, lock);
  if (str(a, 'report-dir')) writeReports(resolve(io.cwd, /** @type {string} */ (str(a, 'report-dir'))), model, source);
  io.out(toTerminal(model, source, { color: io.color, verbose: !!a.flags.verbose }));
  io.out('');
  io.out(`Wrote ${files.length + 1} files to ${relPosix(io.cwd, outDir) || '.'}`);
  for (const f of files) io.out(`  ${f.path}`);
  io.out('  .spec-bridge/lock.json');
  return 0;
}

/**
 * @param {string} dir
 * @param {import('./model.js').Model} model
 * @param {string} source
 */
function writeReports(dir, model, source) {
  put(join(dir, 'gap-report.md'), toMarkdown(model, source));
  put(join(dir, 'gap-report.json'), JSON.stringify(toJson(model, source), null, 2) + '\n');
  put(join(dir, 'gap-report.html'), toHtml(model, source));
  put(join(dir, 'card.svg'), toSvg(model));
}

/**
 * @param {{out: (s:string)=>void, err: (s:string)=>void}} io
 * @param {import('./model.js').Model} model
 * @param {Args} a
 */
async function runLlm(io, model, a) {
  const provider = detectProvider();
  if (provider && a.flags['dry-run']) {
    io.err(`--llm --dry-run: would send to ${provider.name} (${provider.model}):`);
    for (const r of model.requirements.filter((x) => x.status === 'blocked')) io.err(`--- ${r.id}\n${promptFor(r)}`);
    return;
  }
  const res = await llmImprove(model, { log: io.err });
  if (res.provider) io.err(`spec-bridge: LLM suggestions for ${res.improved} requirement(s) (labelled "unverified"); ${res.failed} discarded.`);
}

/**
 * @param {{out: (s:string)=>void, err: (s:string)=>void, color: boolean, cwd: string}} io
 * @param {Args} a
 * @param {string} [forcedPath]
 */
async function cmdGaps(io, a, forcedPath) {
  const prdPath = forcedPath ?? a._[1];
  if (!prdPath) throw new UsageError('gaps: missing <prd> path');
  const config = loadConfig(str(a, 'config'), io.cwd);
  const prdAbs = resolve(io.cwd, prdPath);
  const source = forcedPath ? 'examples/prd-team-invites.md' : relPosix(io.cwd, prdAbs);
  const model = compileText(readPrd(prdAbs), basename(prdAbs), { strict: !!a.flags.strict || !!config.strict, config });
  if (a.flags.llm) await runLlm(io, model, a);
  const fmt = (str(a, 'format') ?? (a.flags.json ? 'json' : 'terminal')).toLowerCase();
  /** @type {string} */ let body;
  if (fmt === 'terminal' || fmt === 'text') body = toTerminal(model, source, { color: io.color && !str(a, 'output'), verbose: !!a.flags.verbose });
  else if (fmt === 'md' || fmt === 'markdown') body = toMarkdown(model, source);
  else if (fmt === 'json') body = JSON.stringify(toJson(model, source), null, 2);
  else if (fmt === 'html') body = toHtml(model, source);
  else if (fmt === 'sarif') body = JSON.stringify(toSarif(model, source), null, 2);
  else throw new UsageError(`Unknown --format "${fmt}"`);
  const output = str(a, 'output');
  if (output) {
    put(resolve(io.cwd, output), body.endsWith('\n') ? body : body + '\n');
    io.err(`${headline(model)} → wrote ${output}`);
  } else io.out(body);
  const card = str(a, 'card');
  if (card) {
    put(resolve(io.cwd, card), toSvg(model));
    io.err(`Share card → ${card}`);
  }
  if (a.flags.badge) io.out(`\nBadge: ${badge(model).markdown}`);
  const maxB = int(str(a, 'max-blockers'), 'max-blockers');
  const minReady = int(str(a, 'min-ready'), 'min-ready');
  if (maxB !== undefined && model.summary.blockers > maxB) {
    io.err(`spec-bridge: ${model.summary.blockers} blockers > --max-blockers ${maxB}`);
    return 1;
  }
  if (minReady !== undefined && model.summary.readiness < minReady) {
    io.err(`spec-bridge: readiness ${model.summary.readiness}% < --min-ready ${minReady}%`);
    return 1;
  }
  return 0;
}

/**
 * @param {{out: (s:string)=>void, err: (s:string)=>void, cwd: string}} io
 * @param {Args} a
 */
function cmdSync(io, a) {
  const dir = resolve(io.cwd, str(a, 'dir') ?? '.');
  const prefer = str(a, 'prefer');
  if (prefer && prefer !== 'prd' && prefer !== 'spec') throw new UsageError('--prefer must be prd or spec');
  const config = loadConfig(str(a, 'config'), io.cwd);
  const res = sync(dir, { write: !!a.flags.write, prefer: /** @type {any} */ (prefer ?? null), config });
  const fmt = (str(a, 'format') ?? 'terminal').toLowerCase();
  if (fmt === 'json') io.out(JSON.stringify(res, null, 2));
  else io.out(formatSync(res, { markdown: fmt === 'md' || fmt === 'markdown', color: io.color }));
  if (res.errors.length) return 2;
  if (a.flags.write && res.conflicts) return 1;
  if (a.flags.check && (res.rows.length || res.prdChanges.length)) return 1;
  return 0;
}

/**
 * @param {{out: (s:string)=>void}} io
 * @param {Args} a
 */
function cmdEars(io, a) {
  const items = a._.slice(1);
  if (!items.length) throw new UsageError('ears: give one or more requirement sentences in quotes');
  const results = items.map((t) => earsWithFindings(t));
  if (a.flags.json || str(a, 'format') === 'json') io.out(JSON.stringify(results, null, 2));
  else {
    for (const r of results) {
      io.out(`${r.ears}`);
      io.out(`  ${r.agentReady ? 'agent-ready' : 'blocked'}, ${r.pattern} pattern`);
      for (const f of r.findings) io.out(`  ${f.rule}: ${f.message}`);
    }
  }
  return 0;
}

/**
 * Main entry. Returns exit code.
 * @param {string[]} argv
 * @param {{out?: (s:string)=>void, err?: (s:string)=>void, cwd?: string, color?: boolean}} [o]
 */
export async function main(argv, o = {}) {
  const io = {
    out: o.out ?? ((s) => process.stdout.write(s + '\n')),
    err: o.err ?? ((s) => process.stderr.write(s + '\n')),
    cwd: o.cwd ?? process.cwd(),
    color: false,
  };
  try {
    const a = parseArgs(argv);
    io.color = o.color ?? (!a.flags['no-color'] && !process.env.NO_COLOR && !!process.stdout.isTTY);
    const cmd = a._[0];
    if (a.flags.version) {
      io.out(VERSION);
      return 0;
    }
    if (a.flags.help || !cmd || cmd === 'help') {
      io.out(HELP);
      return cmd || a.flags.help ? 0 : 2;
    }
    switch (cmd) {
      case 'convert':
        return await cmdConvert(io, a);
      case 'gaps':
      case 'gap':
      case 'report':
        return await cmdGaps(io, a);
      case 'sync':
      case 'drift':
        return cmdSync(io, a);
      case 'ears':
        return cmdEars(io, a);
      case 'demo': {
        io.err('Demo on the bundled example PRD, a fictional "Team Invites & Roles" feature.\nNo API key, no network.\n');
        const code = await cmdGaps(io, a, DEMO_PRD);
        if (str(a, 'out')) {
          const out = /** @type {string} */ (str(a, 'out'));
          const conv = parseArgs(['convert', DEMO_PRD, '--out', out, '--force', '--report-dir', join(out, 'report')]);
          return await cmdConvert({ ...io, out: () => {} }, conv).then((c) => {
            io.out(`\nWrote the Spec Kit and OpenSpec files, gap report and share card to ${out}/`);
            return c;
          });
        }
        io.out('\nNext  spec-bridge demo --out ./demo-out');
        io.out('      writes the Spec Kit and OpenSpec files, the HTML gap report and the card');
        return code;
      }
      case 'mcp':
        await serve();
        return 0;
      default:
        throw new UsageError(`Unknown command "${cmd}". Run spec-bridge --help.`);
    }
  } catch (e) {
    const err = /** @type {Error} */ (e);
    io.err(`spec-bridge: ${err.message}`);
    return 2;
  }
}
