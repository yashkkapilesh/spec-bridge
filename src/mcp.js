// Zero-dependency MCP server over stdio (newline-delimited JSON-RPC 2.0).
// Implements: initialize, notifications/initialized, ping, tools/list, tools/call.
import { createInterface } from 'node:readline';
import { resolve, sep } from 'node:path';
import { compileText, emit, parseTarget, readPrd } from './generate.js';
import { toJson, toMarkdown } from './report/index.js';
import { headline } from './model.js';
import { toEars, buildScenarios } from './ears.js';
import { RULES } from './rules/index.js';
import { sync, formatSync } from './sync.js';
import { VERSION } from './version.js';
import { MAX_INPUT_BYTES } from './util.js';

export const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];

const prdInput = {
  prd_text: { type: 'string', description: 'PRD content (Markdown, HTML, Google Doc or Notion export). Use this or path.' },
  path: { type: 'string', description: 'Path to a PRD file, relative to the server working directory (must stay inside it).' },
};

export const TOOLS = [
  {
    name: 'convert_prd',
    description: 'Compile a PRD into GitHub Spec Kit spec.md and/or OpenSpec change files with EARS requirements. Returns file paths and contents (does not write to disk) plus the gap summary.',
    inputSchema: {
      type: 'object',
      properties: {
        ...prdInput,
        target: { type: 'string', enum: ['speckit', 'openspec', 'both'], default: 'both' },
        name: { type: 'string', description: 'Optional feature slug override.' },
        number: { type: 'integer', minimum: 1, maximum: 999, description: 'Spec Kit feature number (default 1).' },
      },
    },
  },
  {
    name: 'gap_report',
    description: 'Report what a coding agent would trip on in a PRD: agent-ready vs blocked requirements, blocker types (vague term, TBD, missing actor/trigger, conflicts, undefined entity, unmeasurable success criteria) with PRD line numbers.',
    inputSchema: {
      type: 'object',
      properties: { ...prdInput, format: { type: 'string', enum: ['markdown', 'json'], default: 'markdown' }, strict: { type: 'boolean', default: false } },
    },
  },
  {
    name: 'ears_rewrite',
    description: 'Deterministically rewrite one or more requirement sentences into EARS ("WHEN ..., THE SYSTEM SHALL ...") and flag blockers in each.',
    inputSchema: {
      type: 'object',
      properties: { requirements: { type: 'array', items: { type: 'string' }, maxItems: 200 }, text: { type: 'string', description: 'A single requirement (alternative to requirements).' } },
    },
  },
  {
    name: 'check_drift',
    description: 'Dry-run spec-bridge sync: compare the PRD and generated specs against .spec-bridge/lock.json and report drift on both sides. Never writes.',
    inputSchema: { type: 'object', properties: { dir: { type: 'string', description: 'Directory containing .spec-bridge/lock.json (default: working directory).' } } },
  },
];

/**
 * Resolve a user-supplied path, refusing anything outside the working directory.
 * @param {string} p
 * @param {string} cwd
 */
export function confinedPath(p, cwd = process.cwd()) {
  const abs = resolve(cwd, p);
  const root = resolve(cwd);
  if (abs !== root && !abs.startsWith(root + sep)) throw new Error(`Path outside working directory is not allowed: ${p}`);
  return abs;
}

/**
 * @param {any} args
 * @param {string} cwd
 * @returns {{text:string, name:string}}
 */
function prdFrom(args, cwd) {
  if (typeof args?.prd_text === 'string') {
    if (Buffer.byteLength(args.prd_text) > MAX_INPUT_BYTES) throw new Error('prd_text too large');
    return { text: args.prd_text, name: 'prd.md' };
  }
  if (typeof args?.path === 'string') {
    const abs = confinedPath(args.path, cwd);
    return { text: readPrd(abs), name: args.path.split(/[\\/]/).pop() ?? 'prd.md' };
  }
  throw new Error('Provide prd_text or path');
}

/**
 * Execute a tool. Returns MCP CallToolResult.
 * @param {string} name
 * @param {any} args
 * @param {{cwd?: string}} [o]
 */
export function callTool(name, args, o = {}) {
  const cwd = o.cwd ?? process.cwd();
  try {
    switch (name) {
      case 'convert_prd': {
        const { text, name: src } = prdFrom(args, cwd);
        const model = compileText(text, src, { name: typeof args?.name === 'string' ? args.name : undefined });
        const number = Number.isInteger(args?.number) ? args.number : 1;
        const files = emit(model, { target: parseTarget(args?.target ?? 'both'), number, source: src });
        const summary = { headline: headline(model), ...model.summary };
        const text2 = [`${summary.headline}`, '', ...files.map((f) => `===== ${f.path} =====\n${f.content}`)].join('\n');
        return { content: [{ type: 'text', text: text2 }], structuredContent: { summary, files } };
      }
      case 'gap_report': {
        const { text, name: src } = prdFrom(args, cwd);
        const model = compileText(text, src, { strict: !!args?.strict });
        const json = toJson(model, src);
        if (args?.format === 'json') return { content: [{ type: 'text', text: JSON.stringify(json, null, 2) }], structuredContent: json };
        return { content: [{ type: 'text', text: toMarkdown(model, src) }], structuredContent: { headline: json.headline, summary: json.summary } };
      }
      case 'ears_rewrite': {
        const list = Array.isArray(args?.requirements) ? args.requirements : typeof args?.text === 'string' ? [args.text] : null;
        if (!list || !list.length) throw new Error('Provide requirements (array) or text');
        const results = list.slice(0, 200).map((t) => earsWithFindings(String(t).slice(0, 2000)));
        const text = results.map((r) => `${r.ears}${r.findings.length ? `\n  blockers: ${r.findings.map((f) => `${f.rule}: ${f.message}`).join('; ')}` : ''}`).join('\n');
        return { content: [{ type: 'text', text }], structuredContent: { results } };
      }
      case 'check_drift': {
        const dir = confinedPath(typeof args?.dir === 'string' ? args.dir : '.', cwd);
        const res = sync(dir, { write: false });
        return { content: [{ type: 'text', text: formatSync(res, { markdown: true }) }], structuredContent: /** @type {any} */ (res) };
      }
      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (e) {
    return { content: [{ type: 'text', text: `Error: ${/** @type {Error} */ (e).message}` }], isError: true };
  }
}

/**
 * EARS rewrite of a single sentence plus requirement-scope blockers.
 * @param {string} text
 */
export function earsWithFindings(text) {
  const ears = toEars(text);
  const item = { id: 'R', text, line: 1, ears, criteria: [], findings: [] };
  const ctx = /** @type {any} */ ({ model: { requirements: [item] }, prd: { nonGoals: [], openQuestions: [], entities: [], personas: [], title: '' }, config: {} });
  const findings = [];
  for (const rule of RULES.filter((r) => r.scope === 'requirement' && r.severity === 'blocker')) {
    for (const f of rule.check(item, ctx)) findings.push({ rule: rule.id, message: f.message, suggestion: f.suggestion ?? '' });
  }
  return { input: text, ears: ears.ears, pattern: ears.pattern, name: ears.name, scenario: buildScenarios(ears, [])[0], findings, agentReady: findings.length === 0 };
}

/**
 * Handle one JSON-RPC message. Returns a response object or null (notifications).
 * @param {any} msg
 * @param {{cwd?: string}} [o]
 */
export function handleMessage(msg, o = {}) {
  const isReq = msg && typeof msg === 'object' && msg.jsonrpc === '2.0' && typeof msg.method === 'string';
  if (!isReq) return { jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid Request' } };
  const notification = !('id' in msg);
  const reply = (/** @type {any} */ result) => (notification ? null : { jsonrpc: '2.0', id: msg.id, result });
  const fail = (/** @type {number} */ code, /** @type {string} */ message) => (notification ? null : { jsonrpc: '2.0', id: msg.id, error: { code, message } });
  switch (msg.method) {
    case 'initialize': {
      const asked = msg.params?.protocolVersion;
      return reply({
        protocolVersion: SUPPORTED_PROTOCOLS.includes(asked) ? asked : SUPPORTED_PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'spec-bridge', version: VERSION },
        instructions: 'spec-bridge compiles PRDs into Spec Kit / OpenSpec specs with EARS requirements and a gap report. Deterministic; no network access.',
      });
    }
    case 'notifications/initialized':
    case 'notifications/cancelled':
      return null;
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS });
    case 'tools/call': {
      const name = msg.params?.name;
      if (typeof name !== 'string' || !TOOLS.some((t) => t.name === name)) return fail(-32602, `Unknown tool: ${name}`);
      return reply(callTool(name, msg.params?.arguments ?? {}, o));
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

/**
 * Run the stdio server until stdin closes.
 * @param {{input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream, cwd?: string}} [o]
 * @returns {Promise<void>}
 */
export function serve(o = {}) {
  const input = o.input ?? process.stdin;
  const output = o.output ?? process.stdout;
  const rl = createInterface({ input, crlfDelay: Infinity });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    if (line.length > MAX_INPUT_BYTES * 2) {
      output.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Message too large' } }) + '\n');
      return;
    }
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      output.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n');
      return;
    }
    const res = handleMessage(msg, { cwd: o.cwd });
    if (res) output.write(JSON.stringify(res) + '\n');
  });
  return new Promise((done) => rl.on('close', () => done()));
}
