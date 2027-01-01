// .smoke/check-site.py is this site's only daily monitor. These tests prove it goes red when this
// page breaks; its parsing details are tested in dawn-test-kit. Local copies only, no network,
// raw HTML (no Chrome) so the result does not depend on the machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://openmetaphysics.dawnstudio.app';
const FILES = ['index.html', 'og.png', 'favicon.svg', 'site.css', 'lang.js', 'site.webmanifest', 'apple-touch-icon.png'];

function site(t, change = () => {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-gate-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const f of FILES) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  change(dir);
  return dir;
}

function edit(from, to) {
  return (dir) => {
    const f = path.join(dir, 'index.html');
    const before = fs.readFileSync(f, 'utf8');
    const after = before.replaceAll(from, to);
    assert.notEqual(after, before, `nothing to replace: ${from}`);
    fs.writeFileSync(f, after);
  };
}

// Async, because the live test serves the site from this same process.
async function check(...args) {
  const p = spawn('python3', [path.join(root, '.smoke/check-site.py'), '--json', ...args],
    { env: { ...process.env, CHECK_SITE_CHROME: 'none' } });
  let out = '', err = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stderr.on('data', (d) => { err += d; });
  const code = await new Promise((ok, no) => { p.on('error', no); p.on('close', ok); });
  assert.ok(out, err);
  const failed = JSON.parse(out).targets.flatMap((x) => x.checks).filter((c) => !c.pass).map((c) => c.check);
  return { code, failed };
}

test('this page passes', async (t) => {
  assert.deepEqual(await check('--repo', site(t), '--no-live'), { code: 0, failed: [] });
});

for (const [name, change, failed] of [
  ['END GOAL section gone', edit('>END GOAL<', '><'), ['goal']],
  ['ROADMAP section gone', edit('>ROADMAP<', '><'), ['roadmap']],
  ['language button gone', edit(/<button\b[^>]*id="langBtn"[^>]*>.*?<\/button>/g, ''), ['lang']],
  ['preview image missing', (d) => fs.rmSync(path.join(d, 'og.png')), ['og']],
  ['styles missing', (d) => fs.rmSync(path.join(d, 'site.css')), ['assets']],
  ['logo missing', (d) => fs.rmSync(path.join(d, 'favicon.svg')), ['assets']],
]) {
  test(`red: ${name}`, async (t) => {
    assert.deepEqual(await check('--repo', site(t, change), '--no-live'), { code: 1, failed });
  });
}

test('red: no home page', async (t) => {
  const dir = site(t, (d) => fs.rmSync(path.join(d, 'index.html')));
  assert.deepEqual(await check('--repo', dir, '--no-live'), { code: 2, failed: ['load'] });
});

test('live mode: green for a healthy site, red for a missing asset and for a site that is down', async (t) => {
  let mode = 'ok';
  const server = http.createServer((req, res) => {
    if (mode === 'down') { res.writeHead(500); return res.end(); }
    const name = req.url === '/' ? 'index.html' : req.url.slice(1);
    if (!FILES.includes(name) || (mode === 'no-logo' && name === 'favicon.svg')) {
      res.writeHead(404); return res.end();
    }
    let body = fs.readFileSync(path.join(root, name));
    if (name === 'index.html') body = body.toString().replaceAll(ORIGIN, `http://127.0.0.1:${server.address().port}`);
    res.writeHead(200); res.end(body);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  assert.deepEqual(await check('--live', url), { code: 0, failed: [] });
  mode = 'no-logo';
  assert.deepEqual(await check('--live', url), { code: 1, failed: ['assets'] });
  mode = 'down';
  assert.deepEqual(await check('--live', url), { code: 2, failed: ['load'] });
});
