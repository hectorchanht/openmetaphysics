// What crawlers, link previews and lost visitors get: the head of index.html, the 404 stub,
// and the wiring between the shared header and the page script. Static files only, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const html = read('index.html');
const notFound = read('404.html');
const config = JSON.parse(read('dawn-chrome.json'));
const HOME = `https://${JSON.parse(read('dawn-publish.json')).host}/`;

const all = (re, s = html) => [...s.matchAll(re)].map((m) => m[1]);
const meta = (key) => {
  const got = all(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`, 'g'));
  assert.equal(got.length, 1, `${key} must appear once`);
  return got[0];
};

test('canonical, og:url and preview images all point at this host', () => {
  assert.deepEqual(all(/<link rel="canonical" href="([^"]*)"/g), [HOME]);
  assert.equal(meta('og:url'), HOME);
  assert.equal(meta('og:image'), HOME + 'og.png');
  assert.equal(meta('twitter:image'), HOME + 'og.png');
});

test('title and descriptions are set once and agree across search and previews', () => {
  const titles = all(/<title>([^<]*)<\/title>/g);
  assert.equal(titles.length, 1);
  assert.ok(titles[0].includes(config.brand.name));
  assert.equal(meta('og:title'), titles[0]);
  assert.equal(meta('twitter:title'), titles[0]);
  assert.ok(meta('description').length > 20);
  assert.equal(meta('twitter:description'), meta('description'));
  assert.ok(meta('og:description').startsWith(meta('description')));
  assert.equal(meta('twitter:card'), 'summary_large_image');
});

test('the home page can be indexed and the 404 page cannot', () => {
  assert.doesNotMatch(html, /noindex/i);
  assert.match(notFound, /<meta name="robots" content="noindex">/);
});

test('the 404 page works without its script: heading, way home, Dawn shelf', () => {
  const body = notFound.replace(/<script[\s\S]*?<\/script>/g, '');
  assert.match(body, /<h1>[^<]+<\/h1>/);
  const links = all(/<a href="([^"]+)"/g, body);
  assert.ok(links.includes('/'));
  assert.ok(links.includes('https://dawnstudio.app/'));
});

test('the 404 script comes from dawnstudio.app and names this product', () => {
  const tags = notFound.match(/<script\b[^>]*>/g);
  assert.equal(tags.length, 1);
  assert.match(tags[0], /src="https:\/\/dawnstudio\.app\/lib\/dawn-404\/v1\/dawn-404\.js"/);
  assert.match(tags[0], /data-product="openmetaphysics"/);
});

// lang.js does getElementById('langBtn').addEventListener at load: without the button it throws.
test('the language button the page script needs is on the page once, and in the header config', () => {
  assert.equal(all(/<button\b[^>]*\b(id="langBtn")/g).length, 1);
  assert.match(config.header.actions, /<button\b[^>]*\bid="langBtn"/);
  assert.ok(html.includes('src="/lang.js"'));
  assert.ok(html.indexOf('id="langBtn"') < html.indexOf('src="/lang.js"'), 'button must come before the script');
});
