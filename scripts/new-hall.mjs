#!/usr/bin/env node
// Writes <slug>.html from a content file, inside the shell of a hall that is already open.
//   node scripts/new-hall.mjs <content.json> [shell slug, default what-is-real]
// Every text is an [English, 中文] pair. The content file:
//   { slug, number, title, zhNumber: "第三殿", description: "…", teaches: ["…"], date: "YYYY-MM-DD", intro,
//     sources: { key: [url, english, chinese] },
//     lessons: [{ id, title, claims: [{ label, text, quote?, original?, source? }],
//                 ask: { question, label, answer } }],
//     takeaways: [pair, …], next: pair, back?: { href, cta, text } }
// date is also each lesson's data-checked: the day its sources were last checked. Change it on the page when you check again.
// The page is the source afterwards: edit it by hand, do not keep the content file.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const LABELS = {
  text: ['What the text says', '原文所載'], agreed: ['Widely agreed', '普遍共識'], tradition: ['What a tradition holds', '傳統所持'],
  open: ['Open question', '未有定論'], dawn: ["Dawn's own reading", 'Dawn 自家解讀'],
};
const text = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const attr = (s) => text(s).replace(/"/g, '&quot;');
const el = (tag, [en, zh], more = '') => `<${tag}${more} data-en="${attr(en)}" data-zh="${attr(zh)}">${text(en)}</${tag}>`;
const label = (k) => {
  if (!LABELS[k]) throw new Error(`unknown label: ${k}`);
  return el('span', LABELS[k], ` class="lbl lbl-${k}"`);
};

export function buildHall(c, shell) {
  const swap = (s, re, to) => { if (!re.test(s)) throw new Error(`shell has no ${re}`); return s.replace(re, () => to); };
  const claim = (x) => {
    const src = x.source && c.sources[x.source];
    if (x.source && !src) throw new Error(`unknown source: ${x.source}`);
    if (x.label === 'text' && !src) throw new Error(`a text claim needs a source: ${x.text[0]}`);
    return `<div class="claim">${label(x.label)}${el('p', x.text)}${x.quote ? el('blockquote', x.quote) : ''}`
      + (x.original ? `<p class="orig" lang="zh-Hant">${text(x.original)}</p>` : '')
      + (src ? `<p class="src">${el('a', src.slice(1), ` href="${attr(src[0])}"`)}</p>` : '') + '</div>';
  };
  const ask = (a) => `<div class="ask">${el('p', a.question, ' class="q"')}${el('p', ['Answer in your own words first.', '請先用自己的話作答。'])}`
    + `<details>${el('summary', ['Compare with ours', '對照參考答案'])}${label(a.label)}${el('p', a.answer)}</details></div>`;
  const legend = shell.match(/<h3 data-en="How to read the labels"[\s\S]*?<\/ul>/)?.[0];
  if (!legend) throw new Error('shell has no label guide');
  const main = ['<main class="hall">', el('h1', c.title), el('p', c.intro, ' class="sub"'),
    '<ol class="toc">', ...c.lessons.map((l) => `<li>${el('a', l.title, ` href="#${l.id}"`)}</li>`), '</ol>', legend,
    ...c.lessons.flatMap((l, i) => [`<section class="lesson" id="${l.id}" data-checked="${c.date}">`, el('h2', l.title.map((t) => `${i + 1}. ${t}`)),
      ...l.claims.map(claim), ask(l.ask), '</section>']),
    '<section class="lesson" id="next">', el('h2', ['What to take with you', '臨別三句']), '<ol>', ...c.takeaways.map((t) => el('li', t)), '</ol>',
    el('p', c.next),
    ...(c.back ? [`<p>${el('a', c.back.text, ` class="go" href="${attr(c.back.href)}" data-cta="${attr(c.back.cta)}"`)}</p>`] : []),
    `<p>${el('a', ['See the whole roadmap', '查看完整路線圖'], ' class="go" href="/#roadmap"')}</p>`, '</section>', '</main>'].join('\n');

  const old = JSON.parse(shell.match(/ld\+json">([^<]*)</)[1]);
  const oldSlug = old.url.split('/').pop();
  const name = [`${c.title[0]} Hall ${c.number} — OpenMetaphysics`, `${c.title[1]}${c.zhNumber} — OpenMetaphysics`];
  const ld = { ...old, name: c.title[0], description: c.description, url: old.url.replace(oldSlug, c.slug),
    image: old.image.replace(oldSlug, c.slug), datePublished: c.date, teaches: c.teaches };
  let [head, rest] = shell.split(/<main class="hall">[\s\S]*?<\/main>/);
  head = swap(head, /<title [\s\S]*?<\/title>/, el('title', name));
  head = swap(head, /(?<=ld\+json">)[^<]*/, JSON.stringify(ld).replace(/</g, '\\u003c'));
  for (const [key, value] of [['name="description"', c.description], ['property="og:description"', c.description], ['name="twitter:description"', c.description],
    ['property="og:title"', name[0]], ['name="twitter:title"', name[0]], ['property="og:image:alt"', `${c.title[0]} Hall ${c.number} of OpenMetaphysics`]]) {
    head = swap(head, new RegExp(`<meta ${key} content="[^"]*">`), `<meta ${key} content="${attr(value)}">`);
  }
  return head.replaceAll(oldSlug, c.slug) + main + rest;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, from = 'what-is-real'] = process.argv.slice(2);
  if (!file) { console.error('usage: new-hall.mjs <content.json> [shell slug]'); process.exit(2); }
  const root = new URL('../', import.meta.url);
  const c = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!/^[a-z][a-z-]*$/.test(c.slug)) { console.error(`bad slug: ${c.slug}`); process.exit(2); }
  const html = buildHall(c, fs.readFileSync(new URL(`${from}.html`, root), 'utf8'));
  fs.writeFileSync(new URL(`${c.slug}.html`, root), html, { flag: 'wx' }); // never over an existing page
  console.log(`wrote ${c.slug}.html`);
}
