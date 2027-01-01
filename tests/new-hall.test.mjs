// The hall builder: a page made from a content file keeps the shell and follows the label rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildHall } from '../scripts/new-hall.mjs';

const shell = fs.readFileSync(new URL('../what-is-real.html', import.meta.url), 'utf8');
const pair = (s) => [s, `中${s}`];
const content = (claim) => ({
  slug: 'try-hall', number: 9, zhNumber: '第九殿', title: ['Try?', '試？'], description: 'A "quoted" line', teaches: ['x'], date: '2027-01-01', intro: pair('intro'),
  sources: { s: ['https://example.com/a', 'Source', '出處'] },
  lessons: [{ id: 'one', title: pair('One'), claims: [claim], ask: { question: pair('q'), label: 'open', answer: pair('a') } }],
  takeaways: [pair('t')], next: pair('next'),
});
const good = { label: 'text', text: pair('a < b & "c"'), quote: pair('$& quote'), source: 's' };
const outside = (h) => h.slice(h.indexOf('<!--dawn-chrome:style-->')).replace(/<main[\s\S]*?<\/main>/, '');

test('a built hall names itself everywhere and keeps the shared shell', () => {
  const html = buildHall(content(good), shell);
  assert.doesNotMatch(html, /what-is-real|What is real|咩係真/);
  assert.ok(outside(html) === outside(shell), 'header, footer and scripts are the shell\'s own');
  assert.match(html, /<title data-en="Try\? Hall 9 — OpenMetaphysics" data-zh="試？第九殿 — OpenMetaphysics">/);
  assert.match(html, /<meta name="description" content="A &quot;quoted&quot; line">/);
  const ld = JSON.parse(html.match(/ld\+json">([^<]*)</)[1]);
  assert.deepEqual([ld.name, ld.url, ld.datePublished], ['Try?', 'https://openmetaphysics.dawnstudio.app/try-hall', '2027-01-01']);
});

test('text is escaped, and a claim keeps its label, quotation and source', () => {
  const html = buildHall(content(good), shell);
  assert.ok(html.includes('lbl lbl-text'));
  assert.ok(html.includes('data-en="a &lt; b &amp; &quot;c&quot;" data-zh="中a &lt; b &amp; &quot;c&quot;">a &lt; b &amp; "c"</p>'));
  assert.ok(html.includes('>$& quote</blockquote>'.replace('&', '&amp;')));
  assert.ok(html.includes('<p class="src"><a href="https://example.com/a"'));
  assert.ok(html.includes('<section class="lesson" id="one" data-checked="2027-01-01">'), 'lessons.mjs reads the checked date');
});

test('an unknown label or source, or a text claim with no source, stops the build', () => {
  assert.throws(() => buildHall(content({ ...good, label: 'fact' }), shell), /unknown label/);
  assert.throws(() => buildHall(content({ ...good, source: 'z' }), shell), /unknown source/);
  assert.throws(() => buildHall(content({ ...good, source: undefined }), shell), /needs a source/);
});
