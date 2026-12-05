// Optional, opt-in LLM assist (BYOK). Never runs unless --llm is passed.
// Sends ONLY: the requirement's original text, the deterministic EARS rewrite and the blocker
// messages for that requirement. Results are stored separately (requirement.llm) and labelled
// as unverified; they never replace the deterministic output.

/**
 * @typedef {object} Provider
 * @property {'anthropic'|'openai'|'ollama'} name
 * @property {string} model
 * @property {string} url
 * @property {Record<string,string>} headers
 */

const DEFAULT_MODELS = { anthropic: 'claude-sonnet-5-5', openai: 'gpt-4o-mini', ollama: 'llama3.1' };

/**
 * Pick a provider from environment variables. Keys are never logged or written.
 * @param {Record<string, string|undefined>} env
 * @returns {Provider|null}
 */
export function detectProvider(env = process.env) {
  const pick = (env.SPEC_BRIDGE_LLM || '').toLowerCase();
  const model = env.SPEC_BRIDGE_MODEL;
  if ((pick === 'anthropic' || !pick) && env.ANTHROPIC_API_KEY) {
    return {
      name: 'anthropic',
      model: model || DEFAULT_MODELS.anthropic,
      url: 'https://api.anthropic.com/v1/messages',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    };
  }
  if ((pick === 'openai' || !pick) && env.OPENAI_API_KEY) {
    const base = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    assertSafeUrl(base);
    return { name: 'openai', model: model || DEFAULT_MODELS.openai, url: `${base}/chat/completions`, headers: { 'content-type': 'application/json', authorization: `Bearer ${env.OPENAI_API_KEY}` } };
  }
  if ((pick === 'ollama' || !pick) && env.OLLAMA_HOST) {
    const host = (/^https?:\/\//.test(env.OLLAMA_HOST) ? env.OLLAMA_HOST : `http://${env.OLLAMA_HOST}`).replace(/\/+$/, '');
    assertSafeUrl(host);
    return { name: 'ollama', model: model || DEFAULT_MODELS.ollama, url: `${host}/api/chat`, headers: { 'content-type': 'application/json' } };
  }
  return null;
}

/**
 * Remote providers must use HTTPS; plain HTTP is only allowed for localhost.
 * @param {string} url
 */
export function assertSafeUrl(url) {
  const u = new URL(url);
  const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) throw new Error(`Refusing non-HTTPS LLM endpoint: ${u.origin}`);
}

const SYSTEM = [
  'You rewrite ONE product requirement into EARS syntax for a coding agent.',
  'EARS forms: "THE SYSTEM SHALL <response>", "WHEN <trigger>, THE SYSTEM SHALL <response>", "WHILE <state>, THE SYSTEM SHALL <response>",',
  '"IF <unwanted condition>, THEN THE SYSTEM SHALL <response>", "WHERE <feature>, THE SYSTEM SHALL <response>".',
  'Do not invent numbers, roles or behaviour. Where information is missing, keep a placeholder in angle brackets (e.g. <threshold>) and ask one clarifying question.',
  'Reply with JSON only: {"ears": "...", "question": "..."}',
].join(' ');

/**
 * Exactly the text that is sent for one requirement (also shown by --llm --dry-run).
 * @param {import('./model.js').Requirement} r
 */
export function promptFor(r) {
  return [`Requirement (verbatim from PRD): ${r.text}`, `Deterministic EARS draft: ${r.ears.ears}`, `Blockers: ${r.findings.filter((f) => f.severity === 'blocker').map((f) => f.message).join(' | ')}`].join('\n');
}

/**
 * @param {Provider} p
 * @param {string} user
 * @param {typeof fetch} fetchImpl
 * @returns {Promise<string>}
 */
async function call(p, user, fetchImpl) {
  /** @type {any} */ let body;
  if (p.name === 'anthropic') body = { model: p.model, max_tokens: 400, temperature: 0, system: SYSTEM, messages: [{ role: 'user', content: user }] };
  else if (p.name === 'openai') body = { model: p.model, temperature: 0, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }] };
  else body = { model: p.model, stream: false, format: 'json', options: { temperature: 0 }, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }] };
  const res = await fetchImpl(p.url, { method: 'POST', headers: p.headers, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${p.name} HTTP ${res.status}`);
  const data = /** @type {any} */ (await res.json());
  if (p.name === 'anthropic') return String(data?.content?.[0]?.text ?? '');
  if (p.name === 'openai') return String(data?.choices?.[0]?.message?.content ?? '');
  return String(data?.message?.content ?? '');
}

/**
 * Validate and parse a model reply. Returns null when it isn't usable EARS.
 * @param {string} raw
 * @returns {{ears:string, question:string}|null}
 */
export function parseReply(raw) {
  const m = /\{[\s\S]*\}/.exec(raw);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    const ears = typeof j.ears === 'string' ? j.ears.replace(/\s+/g, ' ').trim() : '';
    const question = typeof j.question === 'string' ? j.question.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
    if (!ears || ears.length > 600 || !/\bSHALL\b/.test(ears)) return null;
    return { ears, question };
  } catch {
    return null;
  }
}

/**
 * Ask the LLM for improved EARS rewrites of BLOCKED requirements only.
 * @param {import('./model.js').Model} model
 * @param {{env?: Record<string,string|undefined>, fetchImpl?: typeof fetch, log?: (s:string)=>void, max?: number}} [o]
 * @returns {Promise<{provider: Provider|null, improved: number, failed: number}>}
 */
export async function llmImprove(model, o = {}) {
  const log = o.log ?? ((s) => process.stderr.write(s + '\n'));
  const provider = detectProvider(o.env ?? process.env);
  if (!provider) {
    log('spec-bridge: --llm given but no provider configured (set ANTHROPIC_API_KEY, OPENAI_API_KEY or OLLAMA_HOST). Continuing with deterministic output only.');
    return { provider: null, improved: 0, failed: 0 };
  }
  const blocked = model.requirements.filter((r) => r.status === 'blocked').slice(0, o.max ?? 25);
  log(`spec-bridge: --llm sending ${blocked.length} blocked requirement(s) to ${provider.name} (${provider.model}). Sent per requirement: its PRD text, deterministic EARS draft and blocker messages. Nothing else.`);
  let improved = 0;
  let failed = 0;
  for (const r of blocked) {
    try {
      const parsed = parseReply(await call(provider, promptFor(r), o.fetchImpl ?? fetch));
      if (parsed) {
        r.llm = { provider: `${provider.name}`, model: provider.model, ears: parsed.ears, question: parsed.question };
        improved++;
      } else failed++;
    } catch (e) {
      failed++;
      log(`spec-bridge: LLM call failed for ${r.id}: ${/** @type {Error} */ (e).message}`);
    }
  }
  return { provider, improved, failed };
}
