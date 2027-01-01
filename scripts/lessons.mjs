#!/usr/bin/env node
// Writes lessons.json: every lesson of every open hall, read from the hall pages. Nothing in it is typed by hand.
//   node scripts/lessons.mjs           write lessons.json
//   node scripts/lessons.mjs --check   exit 1 if lessons.json differs from the pages
// Readers: OpenTeacher, src/lib/teachback.js. It needs format and, per lesson, id, url, title, label, checked and
// sources (contract: hectorchanht/opendefi GRILLING.md, "Q4a format fit"). Removing or changing one of those is a v2.
//   id       <hall>-<lesson>, permanent: learners' progress is saved under it
//   label    the least settled label in the lesson, for a reader that shows only one
//   labels   every kind of claim in the lesson, with its name and how many claims wear it
//   question the lesson's reader question, and the label our own answer to it wears (reader: OpenAcademy,
//            learn/halls.js). The answer itself stays on the hall page. OpenBook, halls.js, reads id, url, title
//            and question of the lessons its pages name.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const FORMAT = 'openmetaphysics.lessons/v1';
const SETTLED = ['agreed', 'text', 'tradition', 'dawn', 'open']; // most to least settled
const ROOT = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, ROOT), 'utf8');

const plain = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);
const pair = (attrs, at) => {
  const [en, zh] = ['en', 'zh'].map((l) => attrs.match(new RegExp(`\\bdata-${l}="([^"]*)"`))?.[1]);
  if (!en || !zh) throw new Error(`${at}: a text has no English or no Chinese`);
  return { en: plain(en), zh: plain(zh) };
};

export function hallLessons(html, slug, site) {
  const need = (s, re, what) => { const m = s.match(re); if (!m) throw new Error(`${slug}: no ${what}`); return m[1]; };
  const hall = pair(need(html, /<h1([^>]*)>/, 'h1'), slug);
  const number = need(html, /<title data-en="[^"]*? Hall (\d+) /, 'hall number in the title');
  const group = { en: `Hall ${number}: ${hall.en}`, zh: `${need(html, /<title [^>]*data-zh="[^"]*?(第[^ "]+殿) /, 'Chinese hall number in the title')}：${hall.zh}` };
  const sections = [...html.matchAll(/<section class="lesson"([^>]*)>([\s\S]*?)<\/section>/g)].filter(([, a]) => !/ id="next"/.test(a));
  if (!sections.length) throw new Error(`${slug}: no lessons`);
  return sections.map(([, attrs, body]) => {
    const anchor = need(attrs, / id="([a-z0-9-]+)"/, 'lesson id');
    const at = `${slug}#${anchor}`;
    const checked = need(attrs, / data-checked="(\d{4}-\d{2}-\d{2})"/, `data-checked on #${anchor}`);
    const numbered = pair(need(body, /<h2([^>]*)>/, `heading in #${anchor}`), at);
    const title = { en: numbered.en.replace(/^\d+\. /, ''), zh: numbered.zh.replace(/^\d+\. /, '') };
    const labels = [];
    for (const claim of body.split('<div class="claim">').slice(1)) {
      const [, id, rest] = claim.match(/^<span class="lbl lbl-(\w+)"([^>]*)>/) ?? [];
      if (!SETTLED.includes(id)) throw new Error(`${at}: a claim has no known label`);
      const seen = labels.find((l) => l.id === id);
      if (seen) seen.claims++; else labels.push({ id, ...pair(rest, at), claims: 1 });
    }
    if (!labels.length) throw new Error(`${at}: no claims`);
    const ask = need(body, /<div class="ask">([\s\S]*?)<\/div>/, `reader question in #${anchor}`);
    const [, answerId, answerName] = need(ask, /<\/summary>([\s\S]*)/, `answer in #${anchor}`).match(/^<span class="lbl lbl-(\w+)"([^>]*)>/) ?? [];
    if (!SETTLED.includes(answerId)) throw new Error(`${at}: our answer has no known label`);
    const question = { ...pair(need(ask, /<p class="q"([^>]*)>/, `question text in #${anchor}`), at), answer: { id: answerId, ...pair(answerName, at) } };
    const sources = new Map();
    for (const [, url, rest] of body.matchAll(/<p class="src"><a href="([^"]+)"([^>]*)>/g)) {
      const name = pair(rest, at);
      if (!sources.has(url)) sources.set(url, { url: plain(url), title: name.en, title_zh: name.zh });
    }
    if (!sources.size) throw new Error(`${at}: no sources`);
    return {
      id: `${slug}-${anchor}`, url: `${site}${slug}#${anchor}`, group, title,
      label: SETTLED.findLast((l) => labels.some((x) => x.id === l)), labels, question, checked, sources: [...sources.values()],
    };
  });
}

/** The halls are the pages the home page links to, in its order. */
export function build() {
  const site = `https://${JSON.parse(read('dawn-publish.json')).host}/`;
  const halls = [...new Set([...read('index.html').matchAll(/href="\/([a-z][a-z-]*)"/g)].map((m) => m[1]))];
  return {
    format: FORMAT, site,
    note: 'Generated from the hall pages by scripts/lessons.mjs; the pages own every field.',
    lessons: halls.flatMap((slug) => hallLessons(read(`${slug}.html`), slug, site)),
  };
}
export const serialize = (o) => JSON.stringify(o, null, 1) + '\n';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = serialize(build());
  const out = new URL('lessons.json', ROOT);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== want) { console.error('lessons.json differs from the pages: run node scripts/lessons.mjs'); process.exit(1); }
    console.log('lessons.json matches the pages');
  } else {
    fs.writeFileSync(out, want);
    console.log(`wrote lessons.json (${JSON.parse(want).lessons.length} lessons)`);
  }
}
