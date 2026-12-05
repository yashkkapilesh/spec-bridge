import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectProvider, assertSafeUrl, parseReply, llmImprove, promptFor } from '../src/llm.js';
import { compileText } from '../src/generate.js';
import { EXAMPLE, read } from './helpers.js';

test('no provider without env vars; providers selected by env', () => {
  assert.equal(detectProvider({}), null);
  assert.equal(detectProvider({ ANTHROPIC_API_KEY: 'k' })?.name, 'anthropic');
  assert.equal(detectProvider({ OPENAI_API_KEY: 'k', OPENAI_BASE_URL: 'https://example.test/v1' })?.url, 'https://example.test/v1/chat/completions');
  assert.equal(detectProvider({ OLLAMA_HOST: 'localhost:11434' })?.url, 'http://localhost:11434/api/chat');
  assert.equal(detectProvider({ ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'o', SPEC_BRIDGE_LLM: 'openai' })?.name, 'openai');
  assert.equal(detectProvider({ ANTHROPIC_API_KEY: 'k', SPEC_BRIDGE_MODEL: 'custom' })?.model, 'custom');
});

test('remote endpoints must be HTTPS', () => {
  assert.throws(() => assertSafeUrl('http://api.example.com/v1'), /non-HTTPS/);
  assert.doesNotThrow(() => assertSafeUrl('http://127.0.0.1:11434'));
});

test('parseReply validates EARS output', () => {
  assert.deepEqual(parseReply('```json\n{"ears":"WHEN x, THE SYSTEM SHALL y.","question":"q?"}\n```'), { ears: 'WHEN x, THE SYSTEM SHALL y.', question: 'q?' });
  assert.equal(parseReply('{"ears":"do the thing"}'), null);
  assert.equal(parseReply('nonsense'), null);
});

test('llmImprove only touches blocked items, never replaces deterministic EARS, sends minimal text', async () => {
  const m = compileText(read(EXAMPLE), 'prd.md');
  const before = m.requirements.map((r) => r.ears.ears);
  const sent = [];
  /** @type {any} */
  const fakeFetch = async (url, init) => {
    sent.push({ url, body: JSON.parse(init.body), headers: init.headers });
    return { ok: true, json: async () => ({ content: [{ text: '{"ears":"WHEN <trigger>, THE SYSTEM SHALL do it.","question":"Which trigger?"}' }] }) };
  };
  const logs = [];
  const res = await llmImprove(m, { env: { ANTHROPIC_API_KEY: 'test-key' }, fetchImpl: fakeFetch, log: (s) => logs.push(s) });
  const blocked = m.requirements.filter((r) => r.status === 'blocked');
  assert.equal(res.improved, blocked.length);
  assert.equal(sent.length, blocked.length);
  assert.deepEqual(m.requirements.map((r) => r.ears.ears), before, 'deterministic output unchanged');
  assert.ok(blocked.every((r) => r.llm?.ears.includes('SHALL')));
  assert.ok(m.requirements.filter((r) => r.status === 'ready').every((r) => r.llm === null));
  assert.equal(sent[0].body.messages[0].content, promptFor(blocked[0]));
  assert.ok(!logs.join(' ').includes('test-key'), 'key never logged');
});
