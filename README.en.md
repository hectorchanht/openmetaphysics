# OpenMetaphysics

**[繁體中文](README.md) | [English](README.en.md)**

The most underestimated, most needed subject of the AI era.

Live: https://openmetaphysics.dawnstudio.app/

Status: Hall 1, "What is real?", hall 2, "What exists?", hall 3, "What is a mind?", hall 4, "What is a cause?", hall 5, "What stays the same?", hall 6, "Are you free?", and hall 7, "What is truth?", are open (2026-12-31). Three bridges are open (2027-01-01): every hall lesson is a card to teach back in OpenTeacher, https://openteacher.dawnstudio.app/#path=openmetaphysics, its question is asked again after a growing gap in OpenAcademy, https://openacademy.dawnstudio.app/learn/metaphysics, and three lessons are tied both ways to the claims of a book in OpenBook, https://openbook.dawnstudio.app/the-secret#halls . OpenSchool, the front door of Dawn's halls, has a door to these halls on its shelf, https://openschool.dawnstudio.app/#shelf . Next: more of these questions in OpenBook, when its second book is out.

Hall 1: https://openmetaphysics.dawnstudio.app/what-is-real

Hall 2: https://openmetaphysics.dawnstudio.app/what-exists

Hall 3: https://openmetaphysics.dawnstudio.app/what-is-a-mind

Hall 4: https://openmetaphysics.dawnstudio.app/what-is-a-cause

Hall 5: https://openmetaphysics.dawnstudio.app/what-stays-the-same

Hall 6: https://openmetaphysics.dawnstudio.app/are-you-free

Hall 7: https://openmetaphysics.dawnstudio.app/what-is-truth

Source: founding idea file in Dawn's records (2026-11-21).

## Development

- Tests: `node --test tests/*.test.mjs`, then `npm ci --prefix tests/browser && npm test --prefix tests/browser` (`BASE_URL=https://…` tests a live site).
- A new hall: write its content file and run `node scripts/new-hall.mjs <content.json>` (format at the top of the script), which adds `<slug>.html` at the root; list it in `dawn-chrome.json` and `sitemap.xml`, draw `og-<slug>.png` with `tests/browser/og.mjs`, then run `node scripts/dawn-chrome.mjs sync`, `node scripts/lessons.mjs` and `dawn-publish.mjs sync .`. Every claim wears exactly one label; `tests/halls.test.mjs` checks it.
- `/lessons.json` (format `openmetaphysics.lessons/v1`) lists every lesson for other Dawn products: id, link, title, the labels its claims wear, its reader question, checked date and sources. Readers: OpenTeacher (`src/lib/teachback.js`), OpenAcademy (`learn/halls.js`) and OpenBook (`halls.js`), each with a daily contract check. It is made from the pages: after changing a hall, run `node scripts/lessons.mjs`; `tests/lessons.test.mjs` is red until you do. A lesson id is permanent, because learners' progress is saved under it.
- See a page as a phone shows it: `npm run look --prefix tests/browser -- <url> "<css selector>" [file.png]` prints the rendered text and saves a screenshot.
- A push to `main` deploys.
