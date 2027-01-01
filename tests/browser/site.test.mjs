// Real-browser tests for the seams a visitor depends on. BASE_URL=https://… runs them on a live site.
// The local server serves only what _routes.json publishes, so a site file missing from it is red here too.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { after, before, describe, test } from 'node:test';
import { chromium } from 'playwright-core';

const root = new URL('../../', import.meta.url);
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', xml: 'application/xml', png: 'image/png', webmanifest: 'application/manifest+json', txt: 'text/plain', json: 'application/json' };
let base = process.env.BASE_URL?.replace(/\/$/, '');
let server, browser;

before(async () => {
  if (!base) {
    const open = JSON.parse(await readFile(new URL('_routes.json', root), 'utf8')).exclude;
    server = http.createServer(async (req, res) => {
      const { pathname } = new URL(req.url, 'http://x');
      const found = open.includes(pathname);
      const file = !found ? '404.html' : pathname === '/' ? 'index.html' : pathname.includes('.') ? pathname.slice(1) : pathname.slice(1) + '.html';
      res.writeHead(found ? 200 : 404, { 'content-type': TYPES[file.split('.').pop()] }).end(await readFile(new URL(file, root)));
    });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    base = `http://127.0.0.1:${server.address().port}`;
  }
  browser = await chromium.launch({ channel: 'chrome' });
});
after(async () => { await browser?.close(); server?.close(); });

/** A fresh visitor on a 320 px phone. Analytics is off, so tests never count as visits. */
async function visit(t, path, { init } = {}) {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  t.after(() => context.close());
  await context.addInitScript(() => { try { localStorage.setItem('dawn-analytics-off', '1'); } catch (e) { /* blocked */ } });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(base + path);
  return page;
}
const PAGES = ['/', '/what-is-real', '/what-exists', '/what-is-a-mind', '/what-is-a-cause', '/what-stays-the-same', '/are-you-free', '/what-is-truth'];
const h1 = (page) => page.locator('h1').innerText();
const lang = (page) => page.evaluate(() => document.documentElement.lang);

describe('site', { concurrency: 4 }, () => {
test('home announces the open halls, and the way leads from home through halls 1 to 7', async (t) => {
  const page = await visit(t, '/');
  assert.match(await page.locator('.status').innerText(), /Halls 1 to 7 are open/);
  assert.match(await page.locator('[data-cta="bridge-openteacher"]').getAttribute('href'), /^https:\/\/openteacher\.dawnstudio\.app\/.*#path=openmetaphysics$/);
  assert.match(await page.locator('[data-cta="bridge-openbook"]').getAttribute('href'), /^https:\/\/openbook\.dawnstudio\.app\/the-secret(\?lang=\w+)?#halls$/);
  assert.match(await page.locator('[data-cta="bridge-openacademy"]').getAttribute('href'), /^https:\/\/openacademy\.dawnstudio\.app\/learn\/metaphysics/);
  assert.match(await page.locator('[data-cta="bridge-openschool"]').getAttribute('href'), /^https:\/\/openschool\.dawnstudio\.app\/(\?lang=\w+)?#shelf$/);
  await page.click('.open-hall');
  await page.waitForURL(/\/what-is-real/);
  assert.equal(await h1(page), 'What is real?');
  assert.equal(await page.locator('.lesson').count(), 5);
  await page.click('.open-hall');
  await page.waitForURL(/\/what-exists/);
  assert.equal(await h1(page), 'What exists?');
  assert.equal(await page.locator('.lesson').count(), 6);
  await page.click('.open-hall');
  await page.waitForURL(/\/what-is-a-mind/);
  assert.equal(await h1(page), 'What is a mind?');
  assert.equal(await page.locator('.lesson').count(), 6);
  await page.click('.open-hall');
  await page.waitForURL(/\/what-is-a-cause/);
  assert.equal(await h1(page), 'What is a cause?');
  assert.equal(await page.locator('.lesson').count(), 6);
  await page.click('.open-hall');
  await page.waitForURL(/\/what-stays-the-same/);
  assert.equal(await h1(page), 'What stays the same?');
  assert.equal(await page.locator('.lesson').count(), 6);
  await page.click('.open-hall');
  await page.waitForURL(/\/are-you-free/);
  assert.equal(await h1(page), 'Are you free?');
  assert.equal(await page.locator('.lesson').count(), 6);
  await page.click('.open-hall');
  await page.waitForURL(/\/what-is-truth/);
  assert.equal(await h1(page), 'What is truth?');
  assert.equal(await page.locator('.lesson').count(), 6);
  assert.deepEqual(page.errors, []);
});

test('the Chinese choice goes into the URL, follows links and survives a new visit', async (t) => {
  const page = await visit(t, '/');
  await page.click('#langBtn');
  assert.equal(new URL(page.url()).searchParams.get('lang'), 'zh');
  assert.equal(await lang(page), 'zh-Hant-HK');
  await page.click('.open-hall');
  await page.waitForURL(/what-is-real\?lang=zh/);
  assert.equal(await h1(page), '咩係真？');
  await page.goto(base + '/what-is-real');
  assert.equal(await h1(page), '咩係真？');
  await page.click('#langBtn');
  assert.equal(await h1(page), 'What is real?');
  assert.equal(await lang(page), 'en');
});

test('a shared link wins over the choice saved on the device', async (t) => {
  const page = await visit(t, '/what-is-real?lang=en', { init: () => localStorage.setItem('openmetaphysics-lang', 'zh') });
  assert.equal(await h1(page), 'What is real?');
  await page.goto(base + '/what-is-real?lang=zh#ai');
  assert.equal(await h1(page), '咩係真？');
  assert.match(await page.title(), /第一殿/);
  assert.ok(await page.locator('#ai h2').evaluate((e) => e.getBoundingClientRect().top < innerHeight), 'the link opens at its lesson');
});

test('the language switch works when the browser blocks storage', async (t) => {
  const page = await visit(t, '/what-is-real', { init: () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }) });
  await page.click('#langBtn');
  assert.equal(await h1(page), '咩係真？');
  assert.deepEqual(page.errors, []);
});

test('an answer stays closed until the reader asks for it', async (t) => {
  const page = await visit(t, '/what-is-real');
  const answer = page.locator('#cave details p');
  assert.equal(await answer.isVisible(), false);
  await page.click('#cave summary');
  assert.equal(await answer.isVisible(), true);
});

test('no page scrolls sideways on a 320 px phone, in either language', async (t) => {
  for (const path of PAGES) for (const l of ['en', 'zh']) {
    const page = await visit(t, `${path}?lang=${l}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} ${l}`);
  }
});

test('every text and label reads at 4.5:1 or better in both themes', async (t) => {
  for (const path of PAGES) for (const theme of ['dark', 'light']) {
    const page = await visit(t, path, { init: `localStorage.setItem('dawn-theme', '${theme}')` });
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const low = await page.evaluate(() => {
      const rgb = (s) => s.match(/[\d.]+/g).map(Number);
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ground = (el) => { for (; el; el = el.parentElement) { const c = rgb(getComputedStyle(el).backgroundColor); if (c.length < 4 || c[3] === 1) return c.slice(0, 3); } return [255, 255, 255]; };
      return [...document.querySelectorAll('main [data-en]')].map((el) => {
        const a = lum(rgb(getComputedStyle(el).color).slice(0, 3)), b = lum(ground(el));
        return [(Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), el.className + ' ' + el.textContent.slice(0, 30)];
      }).filter(([ratio]) => ratio < 4.5);
    });
    assert.deepEqual(low, [], `${path} ${theme}`);
  }
});

test('a page that does not exist answers 404', async (t) => {
  const page = await visit(t, '/');
  assert.equal((await page.request.get(base + '/no-such-hall')).status(), 404);
});
});
