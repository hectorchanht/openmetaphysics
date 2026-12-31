# Test results — openmetaphysics

Run: 2026-12-31, Node 26.11.1. Unit and browser tests also run in CI (`test.yml`).

| suite | command | result |
|---|---|---|
| unit | `node --test tests/*.test.mjs` | 53 pass, 0 fail |
| browser | `npm test --prefix tests/browser` | 8 pass, 0 fail |
| landing smoke, repo + live | `python3 .smoke/check-site.py` | PASS |
| shared chrome | `node scripts/dawn-chrome.mjs check` | OK (v1) |
| publish allowlist | `dawn-publish.mjs check .` (fetched, see `dawn-publish.yml`) | OK |

## Covered by the browser tests

- Home to hall 1, the language in the URL and on the device, blocked storage, the closed answers, 320 px width, text contrast in both themes, 404.

## Covered by the unit tests

- `tests/halls.test.mjs`: one truth label per claim, sources, quotations word for word, preview tags, sitemap.
- `functions/_middleware.js`: which paths are public, the 404 for repo-only files.
- `index.html`: English/Chinese copy pairs, analytics client (opt-out, Do Not Track, events, timer, fallback).
- `index.html` head and `404.html`: canonical, preview tags, noindex, links home, the language button the script needs.
- `scripts/dawn-chrome.mjs`: fails on fetch error, silent component and drift.
- `.smoke/check-site.py`: goes red when this page breaks (needs `python3`). It is vendored; its parsing tests live in dawn-test-kit.

## Not covered

- Real phones and Safari: the browser tests run in Chrome at 320 px.
- Full gap list: `.planning/audits/coverage-2026-12-29.md`.
