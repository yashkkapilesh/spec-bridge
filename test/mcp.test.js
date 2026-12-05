import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { handleMessage, serve, confinedPath } from '../src/mcp.js';
import { ROOT, EXAMPLE, read, tmpProject, io } from './helpers.js';
import { main } from '../src/cli.js';

const call = (name, args, cwd = ROOT) => handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, { cwd });

test('initialize negotiates protocol version and advertises tools', () => {
  const r = handleMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 't', version: '1' } } });
  assert.equal(r?.result.protocolVersion, '2025-03-26');
  assert.equal(r?.result.serverInfo.name, 'spec-bridge');
  assert.ok(r?.result.capabilities.tools);
  const r2 = handleMessage({ jsonrpc: '2.0', id: 2, method: 'initialize', params: { protocolVersion: '1999-01-01' } });
  assert.equal(r2?.result.protocolVersion, '2025-06-18');
  assert.equal(handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
});

test('tools/list returns the four tools with input schemas', () => {
  const r = handleMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
  assert.deepEqual(r?.result.tools.map((t) => t.name), ['convert_prd', 'gap_report', 'ears_rewrite', 'check_drift']);
  for (const t of r?.result.tools) assert.equal(t.inputSchema.type, 'object');
});

test('tools/call convert_prd, gap_report, ears_rewrite', () => {
  const c = call('convert_prd', { prd_text: read(EXAMPLE), target: 'openspec' });
  assert.ok(!c?.result.isError);
  assert.ok(c?.result.structuredContent.files.every((f) => f.path.startsWith('openspec/')));
  const g = call('gap_report', { path: 'examples/prd-team-invites.md', format: 'json' });
  assert.equal(g?.result.structuredContent.summary.blockers, 12);
  const e = call('ears_rewrite', { requirements: ['Notify the admin when an invite is accepted', 'Invites can be revoked'] });
  const res = e?.result.structuredContent.results;
  assert.equal(res[0].ears, 'WHEN an invite is accepted, THE SYSTEM SHALL notify the admin.');
  assert.equal(res[0].agentReady, true);
  assert.equal(res[1].findings[0].rule, 'missing-actor');
});

test('check_drift reports drift without writing', async () => {
  const dir = tmpProject();
  assert.equal(await main(['convert', 'prd.md'], io(dir).opts), 0);
  const r = call('check_drift', {}, dir);
  assert.match(r?.result.content[0].text, /No drift/);
});

test('errors: unknown method, unknown tool, bad args, path traversal', () => {
  assert.equal(handleMessage({ jsonrpc: '2.0', id: 9, method: 'nope' })?.error.code, -32601);
  assert.equal(call('nope', {})?.error.code, -32602);
  assert.equal(call('gap_report', {})?.result.isError, true);
  assert.equal(call('gap_report', { path: '../../etc/passwd' })?.result.isError, true);
  assert.throws(() => confinedPath('/etc/passwd', ROOT), /outside/);
  assert.equal(handleMessage({ id: 1 })?.error.code, -32600);
});

test('stdio server speaks newline-delimited JSON-RPC', async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const chunks = [];
  output.on('data', (d) => chunks.push(d.toString()));
  const done = serve({ input, output, cwd: ROOT });
  input.write('{"jsonrpc":"2.0","id":1,"method":"ping"}\n');
  input.write('not json\n');
  input.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  input.write('{"jsonrpc":"2.0","id":2,"method":"tools/list"}\n');
  input.end();
  await done;
  const lines = chunks.join('').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 3);
  assert.deepEqual(lines[0], { jsonrpc: '2.0', id: 1, result: {} });
  assert.equal(lines[1].error.code, -32700);
  assert.equal(lines[2].result.tools.length, 4);
});
