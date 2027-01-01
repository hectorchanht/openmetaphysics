// Hall pages: the truth-label rule, the quotations, and the links between home, halls, sitemap and media card.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const home = read('index.html');
const HOST = `https://${JSON.parse(read('dawn-publish.json')).host}/`;
const halls = [...new Set([...home.matchAll(/href="\/([a-z][a-z-]*)"/g)].map((m) => m[1]))];
const LABELS = ['text', 'agreed', 'tradition', 'open', 'dawn'];
const block = (s, re) => s.match(re)?.[0];

test('home links to every open hall', () => assert.deepEqual(halls, ['what-is-real', 'what-exists', 'what-is-a-mind', 'what-is-a-cause', 'what-stays-the-same', 'are-you-free', 'what-is-truth']));

for (const slug of halls) {
  const html = read(slug + '.html');
  const one = (re) => { const m = [...html.matchAll(re)]; assert.equal(m.length, 1, String(re)); return m[0][1]; };
  const lessons = html.split('<section class="lesson"').slice(1, -1);

  test(`${slug}: every claim wears exactly one known label, and a text claim links its source`, () => {
    const claims = html.split('<div class="claim">').slice(1).map((c) => c.slice(0, c.indexOf('</div>')));
    assert.ok(claims.length >= 10);
    for (const c of claims) {
      const got = [...c.matchAll(/lbl lbl-(\w+)/g)].map((m) => m[1]);
      assert.equal(got.length, 1, c.slice(0, 120));
      assert.ok(LABELS.includes(got[0]));
      if (got[0] === 'text') assert.match(c, /class="src"><a href="https:\/\//);
    }
  });

  test(`${slug}: every lesson has an open question and a question for the reader`, () => {
    assert.ok(lessons.length >= 3);
    for (const l of lessons) {
      const claims = l.slice(0, l.indexOf('class="ask"'));
      assert.ok(claims.includes('lbl-open'), l.slice(0, 60));
      assert.equal(l.split('class="ask"').length, 2);
    }
  });

  test(`${slug}: search and preview tags name this page`, () => {
    const url = HOST + slug, card = `${HOST}og-${slug}.png`;
    assert.equal(one(/<link rel="canonical" href="([^"]*)"/g), url);
    assert.equal(one(/property="og:url" content="([^"]*)"/g), url);
    assert.equal(one(/property="og:image" content="([^"]*)"/g), card);
    assert.equal(one(/name="twitter:image" content="([^"]*)"/g), card);
    const png = fs.readFileSync(new URL(`../og-${slug}.png`, import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    assert.equal(JSON.parse(one(/ld\+json">([^<]*)</g)).url, url);
    assert.ok(read('sitemap.xml').includes(`<loc>${url}</loc>`));
    assert.doesNotMatch(html, /noindex/i);
  });

  test(`${slug}: theme and analytics blocks are the same as on the home page`, () => {
    for (const re of [/<script data-dawn-theme[\s\S]*?<\/script>/, /\/\* Dawn Game Analytics[\s\S]*?\n\}\)\(\);/]) {
      assert.ok(block(home, re));
      assert.equal(block(html, re), block(home, re));
    }
  });
}

// Copied from the sources linked on the page, checked 2026-12-31.
test('quotations are word for word', () => {
  const quotes = {
    'what-is-real': ['To them, I said, the truth would be literally nothing but the shadows of the images.',
      '凡所有相，皆是虛妄。若見諸相非相，即見如來。',
      '如月在天，只一而已；及散在江湖，則隨處而見，不可謂月已分也。'],
    'what-exists': ['I sometimes get disturbed, and begin to think that there is nothing without an idea',
      'the idea may be like the day which is one and the same in many places at once, and yet continuous with itself',
      'utterly destroy the power of reasoning',
      'in the English language; and it is impossible that this word should lie visibly on a page or be heard in any voice',
      'It does not exist; it only determines things that do exist.',
      '‘Everything’—and everyone will accept this answer as true.',
      'To be is to be the value of a variable',
      'Let no man add to these, neither let him take ought from these.',
      'A document is evidence in support of a fact.',
      '未曾有一法，不從因緣生。是故一切法，無不是空者。'],
    'what-is-a-mind': ['I am, I exist, is necessarily true each time it is expressed by me, or conceived in my mind.',
      '「即能推者，我將爲心。」佛言：「咄！阿難，此非汝心。」',
      '惠子曰：「子非魚，安知魚之樂？」莊子曰：「子非我，安知我不知魚之樂？」',
      'what do I see from the window beyond hats and cloaks that might cover artificial machines, whose motions might be determined by springs?',
      'I want to know what it is like for a bat to be a bat.',
      'Why is the performance of these functions accompanied by experience?',
      'they could never use words or other signs arranged in such a manner as is competent to us in order to declare our thoughts to others',
      'it is usual to have the polite convention that everyone thinks',
      'I do not wish to give the impression that I think there is no mystery about consciousness.',
      'Nobody just looking at my answers can tell that I don’t speak a word of Chinese.'],
    'what-is-a-cause': ["men do not think they know a thing till they have grasped the 'why' of (which is to grasp its primary cause)",
      'One event follows another; but we never can observe any tie between them.',
      '諸法不自生，亦不從他生，不共不無因，是故知無生。',
      'Interventional questions cannot be answered from purely observational information',
      'if the first object had not been, the second never had existed',
      'The motion of our body follows upon the command of our will. Of this we are every moment conscious.'],
    'what-stays-the-same': ['On those stepping into rivers staying the same other and other waters flow.',
      '子在川上曰：「逝者如斯夫！不舍晝夜。」',
      'this ship became a standing example among the philosophers, for the logical question of things that grow',
      'an oak growing from a plant to a great tree, and then lopped, is still the same oak',
      'It was burning all through the night dependent on just itself.',
      'as far as this consciousness can be extended backwards to any past action or thought, so far reaches the identity of that person',
      'Once a versioned package has been released, the contents of that version MUST NOT be modified.',
      'the behavior of the "same" LLM service can change substantially in a relatively short amount of time'],
    'are-you-free': ['Some things are in our control and others not.',
      'he is not at liberty not to stay, he has not freedom to be gone',
      'Such a stone, being conscious merely of its own endeavour and not at all indifferent, would believe itself to be completely free',
      'But it’s not up to us what went on before we were born, and neither is it up to us what the laws of nature are.',
      'if we choose to remain at rest, we may; if we choose to move, we also may',
      'Those who believe that past deeds are the most important thing have no enthusiasm or effort',
      'It is intention that I call deeds.',
      'Innocence is the child, and forgetfulness, a new beginning, a game, a self-rolling wheel, a first movement, a holy Yea.',
      'systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks'],
    'what-is-truth': ['To say of what is that it is not, or of what is not that it is, is false, while to say of what is that it is, and of what is not that it is not, is true',
      'The sentence "snow is white" is true if, and only if, snow is white.',
      '故言必有三表。何謂三表？子墨子言曰：有本之者，有原之者，有用之者。',
      '必以衆之耳目之實知有與亡爲儀者也。',
      'Truth lives, in fact, for the most part on a credit system.',
      'they are not of much value until they are fastened by the tie of the cause',
      'it is equally clear that Smith does not know that (e) is true',
      '知之爲知之，不知爲不知，是知也。',
      '諸佛依二諦，為眾生說法，一以世俗諦，二第一義諦。',
      '若不依俗諦，不得第一義。',
      '使同乎若者正之，旣與若同矣，惡能正之？使同乎我者正之，旣同乎我矣，惡能正之？',
      'large language models sometimes guess when uncertain, producing plausible yet incorrect statements instead of admitting uncertainty'],
  };
  for (const slug of halls) {
    assert.ok(quotes[slug]?.length, `${slug}: list its quotations here`);
    for (const q of quotes[slug]) assert.ok(read(slug + '.html').includes(q), q);
  }
});

// Whether a machine has experiences is not settled: the page may not label it as anything but open.
test('what-is-a-mind: AI experience is an open question', () => {
  const claims = read('what-is-a-mind.html').split('<div class="claim">');
  const c = claims.find((x) => x.includes('Does any language model have experiences?'));
  assert.match(c, /lbl lbl-open/);
});

// The same for what moves the hand, and for whether a machine reasons about causes.
test('what-is-a-cause: the will and machine reasoning are open questions', () => {
  const claims = read('what-is-a-cause.html').split('<div class="claim">');
  for (const q of ['Did your decision move your hand?', 'Do such models reason about causes']) {
    assert.match(claims.find((x) => x.includes(q)), /lbl lbl-open/);
  }
});

// The same for what makes you the child you were, and for an assistant that runs a new model.
test('what-stays-the-same: personal identity and the updated assistant are open questions', () => {
  const claims = read('what-stays-the-same.html').split('<div class="claim">');
  for (const q of ['What makes the child and you one person?', 'Is an assistant with a new model under the old name still the same assistant?']) {
    assert.match(claims.find((x) => x.includes(q)), /lbl lbl-open/);
  }
});

// The same for whether you could have done otherwise, and for whether an AI agent is free.
test('are-you-free: free will and the free agent are open questions', () => {
  const claims = read('are-you-free.html').split('<div class="claim">');
  for (const q of ['With exactly the same past, could you have done otherwise?', 'Is such an agent free']) {
    assert.match(claims.find((x) => x.includes(q)), /lbl lbl-open/);
  }
});

// The same for the liar sentence, and for whether a language model knows what it gets right.
test('what-is-truth: the liar and the knowing machine are open questions', () => {
  const claims = read('what-is-truth.html').split('<div class="claim">');
  for (const q of ['“This sentence is false.”', 'When a language model gives you a right answer, does it know it?']) {
    assert.match(claims.find((x) => x.includes(q)), /lbl lbl-open/);
  }
});

test('sitemap lists only pages that exist, and robots.txt points to it', () => {
  for (const [, u] of read('sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)) {
    assert.ok(u.startsWith(HOST));
    assert.ok(read((u.slice(HOST.length) || 'index') + '.html'));
  }
  assert.ok(read('robots.txt').includes(`Sitemap: ${HOST}sitemap.xml`));
});
