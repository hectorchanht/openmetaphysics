// scripts/dawn-chrome.mjs is a CI gate: it must fail when the shared component is missing,
// silent or reports drift. fetch is replaced in the child process, so no network is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(component, { args = ['check'], status = 200 } = {}) {
  const stub = `globalThis.fetch = async () => new Response(${JSON.stringify(component)}, { status: ${status} });`;
  return spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(stub),
    path.join(root, 'scripts/dawn-chrome.mjs'), ...args], { encoding: 'utf8' });
}

test('passes when the component says OK', () => {
  const r = run(`console.log('dawn-chrome: OK (v1)')`);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /dawn-chrome: OK/);
});

test('fails when the component cannot be fetched', () => {
  const r = run('', { status: 503 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /HTTP 503/);
});

test('check fails when the component exits 0 without saying OK', () => {
  const r = run('');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /component did not run/);
});

test('drift exit code and message reach CI', () => {
  const r = run(`console.error('drift in index.html'); process.exit(3)`);
  assert.equal(r.status, 3);
  assert.match(r.stderr, /drift in index\.html/);
});

test('component gets the command and repo root; default command is check', () => {
  const echo = `console.log('dawn-chrome: OK ' + JSON.stringify(process.argv.slice(2)))`;
  assert.ok(run(echo, { args: ['sync'] }).stdout.includes(JSON.stringify(['sync', root])));
  assert.ok(run(echo, { args: [] }).stdout.includes(JSON.stringify(['check', root])));
});
