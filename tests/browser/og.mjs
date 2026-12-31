// Draws a hall's 1200x630 link card in the look of og.png.
//   npm run og -- <file.png> "<title>" "<line>"     (a line break in the title is kept; from tests/browser)
import { chromium } from 'playwright-core';

const [file, title, line] = process.argv.slice(2);
if (!line) { console.error('usage: og.mjs <file.png> "<title>" "<line>"'); process.exit(2); }
const text = (s) => s.replace(/[&<]/g, (c) => (c === '&' ? '&amp;' : '&lt;'));
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#0b0b10;border-top:15px solid #9b7bea;
padding:0 70px;color:#f2f0ea;font-family:"DejaVu Sans",Verdana,"PingFang HK","Noto Sans TC",sans-serif;display:flex;flex-direction:column;justify-content:center}
h1{font-size:92px;line-height:1.1;white-space:pre-line}p{font-size:40px;line-height:1.4;color:#9b7bea;margin-top:22px;max-width:980px}
b{position:absolute;left:70px;bottom:58px;font-size:25px;color:#9a98a2}</style>
<h1>${text(title)}</h1><p>${text(line)}</p><b>OPENMETAPHYSICS · DAWN STUDIO</b>`);
await page.screenshot({ path: file });
await browser.close();
