// Prints what a visitor reads on a page, as a 375 px phone shows it, and can save a screenshot.
//   npm run look -- <url> "<css selector>" [file.png]     (from tests/browser; the shot starts at the first match)
// Analytics is off, so a look never counts as a visit. Exit 1 when nothing matches.
import { chromium } from 'playwright-core';

const [url, selector, file] = process.argv.slice(2);
if (!selector) { console.error('usage: look.mjs <url> "<css selector>" [file.png]'); process.exit(2); }
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 900 } });
  await page.addInitScript(() => localStorage.setItem('dawn-analytics-off', '1'));
  await page.goto(url);
  const found = page.locator(selector);
  const texts = await found.allInnerTexts();
  for (const t of texts) console.log(t);
  if (!texts.length) { console.error(`nothing matches ${selector}`); process.exitCode = 1; }
  else if (file) {
    await found.first().evaluate((e) => e.scrollIntoView());
    await page.screenshot({ path: file });
  }
} finally { await browser.close(); }
