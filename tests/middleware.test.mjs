// The publish gate: functions/_middleware.js decides which repo paths the public can read.
// Run all: node --test 'tests/*.test.mjs'
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// Cloudflare's bundler takes bare JSON imports, Node does not: inline them, leave the rest as is.
async function load(overrides = {}) {
  let n = 0;
  const src = read('functions/_middleware.js').replace(/^import (\w+) from '\.\.\/([\w-]+\.json)';$/gm, (_, name, file) => {
    n++;
    return `const ${name} = ${JSON.stringify(overrides[file] ?? JSON.parse(read(file)))};`;
  });
  assert.equal(n, 2, 'expected two JSON imports to inline');
  return import('data:text/javascript,' + encodeURIComponent(src));
}

const { isPublic, onRequest } = await load();
const ORIGIN = 'https://openmetaphysics.dawnstudio.app';

async function ask(path, { method = 'GET', handler = onRequest } = {}) {
  const assets = [];
  let nexts = 0;
  const res = await handler({
    request: new Request(ORIGIN + path, { method }),
    env: { ASSETS: { fetch: async (u) => { assets.push(String(u)); return new Response('NOT FOUND PAGE'); } } },
    next: async () => { nexts++; return new Response('SITE FILE'); },
  });
  return { res, assets, nexts };
}

test('every allowlisted path is served', async () => {
  for (const p of JSON.parse(read('_routes.json')).exclude) {
    const { res, nexts } = await ask(p);
    assert.equal(nexts, 1, p);
    assert.equal(await res.text(), 'SITE FILE', p);
  }
});

test('spellings Pages redirects to a public path are public', () => {
  for (const p of ['/index.html', '/index', '/404.html', '/404/']) assert.equal(isPublic(p), true, p);
});

test('repo-only files answer 404 with the not-found page, never their content', async () => {
  for (const p of ['/README.md', '/README.en.md', '/_routes.json', '/dawn-publish.json', '/functions/_middleware.js',
    '/scripts/dawn-chrome.mjs', '/.smoke/check-site.py', '/.smoke/RESULTS.md', '/.github/workflows/smoke.yml',
    '/.git/config', '/.env', '/.planning/todos', '/tests/middleware.test.mjs']) {
    const { res, assets, nexts } = await ask(p);
    assert.equal(res.status, 404, p);
    assert.equal(nexts, 0, p);
    assert.deepEqual(assets, [ORIGIN + '/404'], p);
    assert.equal(await res.text(), 'NOT FOUND PAGE', p);
  }
});

test('allowlist entries match exactly, not as prefixes or case-insensitively', () => {
  for (const p of ['/og.png.bak', '/favicon.svgz', '/dawn-chrome.jsonx', '/404/secret', '/index/README.md', '/OG.png']) {
    assert.equal(isPublic(p), false, p);
  }
});

test('encoded and dot-segment spellings of a private file stay private', async () => {
  for (const p of ['/%52EADME.md', '/x/../README.md', '/%2e%2e/README.md', '/og.png/../README.md', '/README.md?x=/og.png']) {
    assert.equal((await ask(p)).res.status, 404, p);
  }
});

test('404 response headers and empty HEAD body', async () => {
  const { res } = await ask('/README.md', { method: 'HEAD' });
  assert.equal(res.status, 404);
  assert.equal(await res.text(), '');
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.match(res.headers.get('content-type'), /^text\/html/);
});

test('trailing * is a prefix rule, and configured functions pass through', async () => {
  const m = await load({
    '_routes.json': { exclude: ['/', '/img/*'] },
    'dawn-publish.json': { functions: ['/api/*', '/ping'] },
  });
  assert.equal(m.isPublic('/img/a.png'), true);
  assert.equal(m.isPublic('/imgs/a.png'), false);
  assert.equal(m.isPublic('/api/x'), false);
  for (const [p, status] of [['/api/x', 200], ['/ping', 200], ['/pingx', 404]]) {
    assert.equal((await ask(p, { handler: m.onRequest })).res.status, status, p);
  }
});

test('allowlisted paths exist, and same-site files the page uses are allowlisted', () => {
  const file = { '/': 'index.html', '/404': '404.html' };
  for (const p of JSON.parse(read('_routes.json')).exclude) {
    const f = file[p] ? '/' + file[p] : /\.\w+$/.test(p) ? p : p + '.html'; // a hall: /what-is-real is what-is-real.html
    assert.ok(fs.existsSync(new URL('..' + f, import.meta.url)), p);
  }
  for (const page of fs.readdirSync(new URL('..', import.meta.url)).filter((f) => /^(?!404).*\.html$/.test(f))) {
    const refs = [...read(page).matchAll(/(?:src|href|content)="([^"]+)"/g)]
      .map((m) => m[1]).filter((u) => /^\/(?!\/)/.test(u) || u.startsWith(ORIGIN));
    assert.ok(refs.length >= 4, 'found too few same-site refs');
    for (const r of refs) assert.equal(isPublic(new URL(r, ORIGIN).pathname), true, `${page} ${r}`);
  }
});
