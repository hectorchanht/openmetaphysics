// index.html inline scripts: the language toggle and the analytics client (privacy + events).
// Runs the shipped script text in a vm with a small fake browser; no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const toggle = scripts.find((s) => s.includes('langBtn'));
const analytics = scripts.find((s) => s.includes('window.DA'));
const DAY = 86400000;

test('both inline scripts are present', () => {
  assert.ok(toggle);
  assert.ok(analytics);
});

test('every translated element has both languages and starts in English', () => {
  const els = [...html.matchAll(/<(\w+)\b([^>]*\bdata-(?:en|zh)="[^>]*)>([^<]*)</g)];
  assert.ok(els.length >= 10, 'found too few translated elements');
  for (const [, tag, attrs, text] of els) {
    const en = attrs.match(/data-en="([^"]*)"/)?.[1];
    const zh = attrs.match(/data-zh="([^"]*)"/)?.[1];
    assert.ok(en && zh, `<${tag}> lacks a language: ${text}`);
    assert.equal(text, en);
  }
});

test('language button flips all copy to Chinese and back', () => {
  const btn = { textContent: '繁中', addEventListener(type, fn) { this[type] = fn; } };
  const els = [{ dataset: { en: 'one', zh: '一' }, textContent: 'one' }, { dataset: { en: 'two', zh: '二' }, textContent: 'two' }];
  vm.runInNewContext(toggle, {
    document: {
      documentElement: {},
      getElementById: (id) => (id === 'langBtn' ? btn : null),
      querySelectorAll: (q) => (q === '[data-en]' ? els : []),
    },
  });
  const seen = () => [btn.textContent, ...els.map((e) => e.textContent)];
  btn.click();
  assert.deepEqual(seen(), ['EN', '一', '二']);
  btn.click();
  assert.deepEqual(seen(), ['繁中', 'one', 'two']);
});

function visit({ storage = {}, dnt, beacon = true, brokenStorage = false, width = 1200, uuid = true } = {}) {
  const ls = new Map(Object.entries(storage));
  const on = {};
  const beacons = [], fetches = [], timers = new Set();
  const listen = (type, fn) => { (on[type] ||= []).push(fn); };
  const guard = (fn) => (...a) => { if (brokenStorage) throw new Error('storage blocked'); return fn(...a); };
  const document = { documentElement: { lang: 'en' }, visibilityState: 'visible', addEventListener: listen };
  const window = {
    innerWidth: width, crypto: uuid ? crypto : undefined, addEventListener: listen,
    localStorage: {
      getItem: guard((k) => ls.get(k) ?? null),
      setItem: guard((k, v) => { ls.set(k, String(v)); }),
      removeItem: guard((k) => { ls.delete(k); }),
    },
  };
  const ctx = {
    window, document, crypto, URL,
    location: { pathname: '/', host: 'openmetaphysics.dawnstudio.app', href: 'https://openmetaphysics.dawnstudio.app/' },
    navigator: { doNotTrack: dnt, sendBeacon: (url, blob) => { if (beacon === 'throws') throw new Error('beacon blocked'); if (beacon) beacons.push({ url, body: blob.text }); return beacon; } },
    Blob: class { constructor(parts) { this.text = parts.join(''); } },
    fetch: async (url, opts) => { fetches.push({ url, body: opts.body }); },
    setInterval: (fn, ms) => { fn.ms = ms; timers.add(fn); return fn; },
    clearInterval: (fn) => timers.delete(fn),
  };
  // In a browser a global and a window property are the same thing.
  Object.defineProperty(ctx, 'DA', { get: () => window.DA });
  vm.runInNewContext(analytics, ctx);
  const events = () => [...beacons, ...fetches].flatMap((s) => JSON.parse(s.body).batch);
  return { DA: window.DA, ls, document, beacons, fetches, timers, events,
    names: () => events().map((e) => e.event),
    fire: (type, ev) => (on[type] || []).forEach((fn) => fn(ev)) };
}

function link(document, { href, cta }) {
  const a = { href, parentNode: document, getAttribute: (k) => (k === 'data-cta' ? cta ?? null : null) };
  a.closest = (q) => (q === 'a[href]' && href ? a : null);
  // Click lands on a child, as with an icon or <span> inside a link.
  return { parentNode: a, getAttribute: () => null, closest: a.closest };
}

test('first visit sends session_start and pageview as this product', () => {
  const v = visit({ width: 320 });
  v.DA.flush();
  assert.deepEqual(v.names(), ['session_start', 'pageview']);
  const [, pv] = v.events();
  assert.equal(pv.properties.game, 'openmetaphysics');
  assert.equal(pv.properties.product_type, 'site');
  assert.equal(pv.properties.page, '/');
  assert.equal(pv.properties.platform, 'mobile');
  assert.equal(pv.properties.is_returning, false);
  assert.equal(pv.distinct_id, v.ls.get('dawn-anon-id'));
});

test('returning visitor keeps the id and reports days since last visit', () => {
  const v = visit({ storage: { 'dawn-anon-id': 'abc', 'dawn-last-visit': String(Date.now() - 3 * DAY - 1000) } });
  v.DA.flush();
  assert.deepEqual(v.names(), ['session_start', 'return_visit', 'pageview']);
  assert.equal(v.events()[1].properties.days_since_last, 3);
  assert.ok(v.events().every((e) => e.distinct_id === 'abc' && e.properties.is_returning));
});

for (const [name, opts] of [['stored opt-out', { storage: { 'dawn-analytics-off': '1' } }], ['Do Not Track', { dnt: '1' }]]) {
  test(`${name}: nothing is sent and no id is created`, () => {
    const v = visit(opts);
    v.fire('click', { target: link(v.document, { href: 'https://example.com/' }) });
    v.DA.flush();
    v.fire('pagehide');
    assert.deepEqual(v.names(), []);
    assert.equal(v.ls.has('dawn-anon-id'), false);
    assert.equal(v.timers.size, 0);
  });
}

test('opting out mid-session sends one last event, drops the id, then stays silent', () => {
  const v = visit();
  v.DA.setOptOut(true);
  assert.equal(v.names().at(-1), 'analytics_optout');
  const sent = v.events().length;
  v.DA.track('pageview', {});
  v.DA.flush();
  v.fire('pagehide');
  assert.equal(v.events().length, sent);
  assert.equal(v.ls.has('dawn-anon-id'), false);
  assert.equal(v.ls.get('dawn-analytics-off'), '1');
  assert.equal(v.timers.size, 0);
  v.DA.setOptOut(false);
  assert.equal(v.ls.has('dawn-analytics-off'), false);
});

test('clicks: outbound host and data-cta are tracked, same-site links are not', () => {
  const v = visit();
  v.fire('click', { target: link(v.document, { href: 'https://dawnstudio.app/apps?secret=1' }) });
  v.fire('click', { target: link(v.document, { href: 'https://openmetaphysics.dawnstudio.app/' }) });
  v.fire('click', { target: link(v.document, { cta: 'start' }) });
  v.DA.flush();
  const got = v.events().slice(2);
  assert.deepEqual(got.map((e) => e.event), ['outbound', 'cta_click']);
  assert.equal(got[0].properties.dest, 'dawnstudio.app');
  assert.equal(got[1].properties.cta_id, 'start');
});

test('hiding the tab flushes the queue', () => {
  const v = visit();
  v.document.visibilityState = 'hidden';
  v.fire('visibilitychange');
  assert.deepEqual(v.names(), ['session_start', 'pageview']);
});

// Known product bug (2026-12-28): endSession() sets state.enabled = false and then calls flush(),
// which returns early when disabled. Remove `todo` once the shared analytics module is fixed.
const BUG = { todo: 'endSession() disables tracking before flush(), so nothing is sent on pagehide' };

test('leaving the page sends session_end once', BUG, () => {
  const v = visit();
  v.fire('pagehide');
  v.fire('pagehide');
  assert.deepEqual(v.names(), ['session_start', 'pageview', 'session_end']);
  assert.equal(v.events()[2].properties.duration_bucket, '<60');
});

test('an outbound click that leaves the page is not lost', BUG, () => {
  const v = visit();
  v.DA.flush();
  v.fire('click', { target: link(v.document, { href: 'https://dawnstudio.app/' }) });
  v.fire('pagehide');
  assert.ok(v.names().includes('outbound'));
});

test('queue flushes by itself at 10 events', () => {
  const v = visit();
  for (let i = 0; i < 7; i++) v.DA.track('x', {});
  assert.equal(v.events().length, 0);
  v.DA.track('x', {});
  assert.equal(v.events().length, 10);
});

test('refused beacon falls back to fetch without losing or doubling events', () => {
  const v = visit({ beacon: false });
  v.DA.flush();
  assert.equal(v.beacons.length, 0);
  assert.equal(v.fetches.length, 1);
  assert.deepEqual(v.names(), ['session_start', 'pageview']);
});

test('blocked localStorage does not break the page', () => {
  const v = visit({ brokenStorage: true });
  v.DA.flush();
  assert.deepEqual(v.names(), ['session_start', 'pageview']);
});

test('the 5 second timer sends the queue to PostHog with the project key', () => {
  const v = visit();
  assert.equal(v.timers.size, 1);
  const [tick] = v.timers;
  assert.equal(tick.ms, 5000);
  tick();
  assert.deepEqual(v.names(), ['session_start', 'pageview']);
  assert.equal(v.beacons[0].url, 'https://us.i.posthog.com/batch/');
  assert.match(JSON.parse(v.beacons[0].body).api_key, /^phc_\w+$/);
  tick();
  assert.equal(v.beacons.length, 1, 'an empty queue sends nothing');
});

test('a beacon that throws falls back to fetch', () => {
  const v = visit({ beacon: 'throws' });
  v.DA.flush();
  assert.equal(v.fetches.length, 1);
  assert.deepEqual(v.names(), ['session_start', 'pageview']);
});

test('opting out in another tab stops this one', () => {
  const v = visit();
  v.DA.flush();
  const sent = v.events().length;
  v.ls.set('dawn-analytics-off', '1');
  v.fire('click', { target: link(v.document, { href: 'https://example.com/' }) });
  v.DA.flush();
  v.fire('pagehide');
  assert.equal(v.events().length, sent);
});

test('browsers without crypto.randomUUID still get a valid id', () => {
  const v = visit({ uuid: false });
  v.DA.flush();
  assert.match(v.events()[0].distinct_id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
