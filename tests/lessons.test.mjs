// lessons.json: what other Dawn products read. Red when it differs from the hall pages, or drops a field they need.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build, serialize, hallLessons, FORMAT } from '../scripts/lessons.mjs';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const SITE = `https://${JSON.parse(read('dawn-publish.json')).host}/`;
const raw = read('lessons.json');
const file = JSON.parse(raw);

test('lessons.json is what the pages say now (stale? run node scripts/lessons.mjs)', () => assert.ok(raw === serialize(build())));

test('the site publishes it, and the home page points to it', () => {
  assert.ok(JSON.parse(read('_routes.json')).exclude.includes('/lessons.json'));
  assert.match(read('index.html'), /<link rel="alternate" type="application\/json" href="\/lessons\.json"/);
});

// Counted here from the raw pages, not with the generator.
test('every lesson on every hall page is in it, once, with a working link', () => {
  const onPages = [];
  for (const slug of [...read('sitemap.xml').matchAll(/<loc>[^<]*\/([a-z-]+)<\/loc>/g)].map((m) => m[1])) {
    for (const [, id] of read(`${slug}.html`).matchAll(/<section class="lesson" id="([^"]+)"/g)) if (id !== 'next') onPages.push(`${SITE}${slug}#${id}`);
  }
  assert.ok(onPages.length >= 34);
  assert.deepEqual(file.lessons.map((l) => l.url).sort(), onPages.sort());
});

test('contract v1: the fields OpenTeacher reads', () => {
  assert.equal(file.format, 'openmetaphysics.lessons/v1');
  assert.equal(FORMAT, file.format);
  assert.equal(new Set(file.lessons.map((l) => l.id)).size, file.lessons.length, 'ids are unique across halls');
  for (const l of file.lessons) {
    assert.match(l.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const t of [l.title, l.group, ...l.labels]) assert.ok(t.en.trim() && t.zh.trim(), l.id);
    assert.doesNotMatch(l.title.en, /^\d|&\w+;|</);
    assert.match(l.checked, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(l.sources.length && l.sources.every((s) => s.url.startsWith('https://') && s.title && s.title_zh), l.id);
  }
});

// Read here from the raw pages, not with the generator.
test('question: the reader question of the lesson, and the label our answer wears (OpenAcademy reads both)', () => {
  const text = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  for (const l of file.lessons) {
    const [slug, id] = l.url.slice(SITE.length).split('#');
    const ask = read(`${slug}.html`).split(`<section class="lesson" id="${id}"`)[1].split('</section>')[0].split('<div class="ask">')[1];
    assert.ok(ask.startsWith('<p class="q" '), l.id);
    assert.equal(l.question.en, text(ask.split('data-en="')[1].split('"')[0]), l.id);
    assert.equal(l.question.zh, text(ask.split('data-zh="')[1].split('"')[0]), l.id);
    assert.equal(l.question.answer.id, ask.split('lbl lbl-')[1].split('"')[0], l.id);
    assert.ok(l.question.answer.en && l.question.answer.zh, l.id);
  }
});

test('a published lesson id never changes: progress is saved under it', () => {
  const ids = file.lessons.map((l) => l.id);
  for (const id of ['what-is-real-cave', 'what-exists-there-is', 'what-is-a-mind-bat', 'what-is-a-cause-tie', 'what-stays-the-same-ship', 'are-you-free-wheel', 'what-is-truth-two-truths']) assert.ok(ids.includes(id), id);
});

test('a lesson with an open question is never labelled as settled', () => {
  for (const l of file.lessons) {
    const html = read(l.url.slice(SITE.length).split('#')[0] + '.html');
    const body = html.split(`<section class="lesson" id="${l.url.split('#')[1]}"`)[1].split('</section>')[0];
    const worn = body.slice(0, body.indexOf('class="ask"')).match(/lbl-\w+/g).map((x) => x.slice(4));
    assert.deepEqual(Object.fromEntries(l.labels.map((x) => [x.id, x.claims])), worn.reduce((n, x) => ({ ...n, [x]: (n[x] ?? 0) + 1 }), {}), l.id);
    if (worn.includes('open')) assert.equal(l.label, 'open', l.id);
  }
});

test('"Widely agreed" always links a source', () => {
  for (const slug of new Set(file.lessons.map((l) => l.url.slice(SITE.length).split('#')[0]))) {
    for (const c of read(`${slug}.html`).split('<div class="claim">').slice(1)) {
      const claim = c.slice(0, c.indexOf('</div>'));
      if (claim.includes('lbl-agreed')) assert.match(claim, /class="src"><a href="https:\/\//, `${slug}: ${claim.slice(-160)}`);
    }
  }
});

test('the generator stops on a page it cannot read whole', () => {
  const html = read('what-is-real.html');
  assert.equal(hallLessons(html, 'what-is-real', SITE).length, 4);
  for (const [cut, to] of [[/ data-checked="[^"]*"/, ''], [/lbl lbl-text/g, 'lbl lbl-fact'], [/<h1 /, '<h9 '], [/ data-zh="1\. [^"]*"/, ''], ['<p class="q"', '<p'], [/<div class="ask">/, '<div>']]) {
    assert.throws(() => hallLessons(html.replace(cut, to), 'what-is-real', SITE), String(cut));
  }
});

test('home says which bridge is open and links to it; both READMEs agree', () => {
  const home = read('index.html');
  const status = home.match(/<span class="status"[^>]*>([^<]*)</)[1];
  const links = ['https://openteacher.dawnstudio.app/#path=openmetaphysics', 'https://openacademy.dawnstudio.app/learn/metaphysics', 'https://openbook.dawnstudio.app/the-secret#halls', 'https://openschool.dawnstudio.app/#shelf'];
  assert.match(status, /OpenTeacher, .*OpenAcademy, .*OpenBook\. There is a door to these halls in OpenSchool \(2027-01-01\)\. Next: more of these questions in OpenBook, when its second book is out\./);
  assert.doesNotMatch(status, /roadmap/i);
  for (const link of links) assert.ok(home.includes(`<a class="go" href="${link}"`), link);
  for (const r of ['README.md', 'README.en.md']) for (const link of links) assert.ok(read(r).includes(link), `${r}: ${link}`);
});

test('OpenStudy, which does not exist, is promised nowhere; the OpenSchool door is open, not a plan', () => {
  const home = read('index.html');
  const status = home.match(/<span class="status"[\s\S]*?<\/span>/)[0];
  const roadmap = home.slice(home.indexOf('<h2 id="roadmap"'), home.indexOf('</main>'));
  const closing = read('what-is-truth.html').split('id="next"')[1].split('</section>')[0];
  const places = { status, roadmap, closing, 'README.md': read('README.md'), 'README.en.md': read('README.en.md') };
  for (const [where, text] of Object.entries(places)) {
    assert.doesNotMatch(text, /OpenStudy/, where);
    assert.match(text, /OpenSchool/, where);
    assert.doesNotMatch(text, /Next(?: is|:) a door|door in OpenSchool is next|does not list this one|下一步[^。]*OpenSchool/, where);
  }
});

test('the three lessons OpenBook links to link back to its claims', () => {
  const back = { 'what-is-a-cause': ['storm', 'steps'], 'what-is-truth': ['checking', 'names'], 'are-you-free': ['control', 'blame'] };
  for (const [hall, [lesson, claim]] of Object.entries(back)) {
    const section = read(`${hall}.html`).split('<section class="lesson" ').find((s) => s.startsWith(`id="${lesson}"`));
    assert.ok(section.includes(`<a class="go" href="https://openbook.dawnstudio.app/the-secret#${claim}"`), `${hall}#${lesson}`);
  }
});
