# Test results — openmetaphysics

Run: 2026-12-29, Node 26.11.1, base commit `d822ac4`.

| suite | command | result |
|---|---|---|
| unit | `node --test 'tests/*.test.mjs'` | 44 pass, 0 fail, 2 todo (known bug below) |
| landing smoke, repo + live | `python3 .smoke/check-site.py` | PASS |
| shared chrome | `node scripts/dawn-chrome.mjs check` | OK (v1) |
| publish allowlist | `dawn-publish.mjs check .` (fetched, see `dawn-publish.yml`) | OK |

## Covered by the unit tests

- `functions/_middleware.js`: which paths are public, the 404 for repo-only files.
- `index.html`: language toggle, English/Chinese copy pairs, analytics client (opt-out, Do Not Track, events, timer, fallback).
- `index.html` head and `404.html`: canonical, preview tags, noindex, links home, the language button the script needs.
- `scripts/dawn-chrome.mjs`: fails on fetch error, silent component and drift.
- `.smoke/check-site.py`: goes red when this page breaks (needs `python3`). It is vendored; its parsing tests live in dawn-test-kit.

## Known bug (not fixed here)

`index.html`, `endSession()`: sets `state.enabled = false`, then calls `flush()`, which returns early when
disabled. `session_end` is never sent, and events still queued at `pagehide` are lost, such as an outbound
click that leaves the page. Flushing before disabling makes both `todo` tests pass. The analytics block is a
shared module, so fix it at its source and re-sync.

## Not covered

- The unit tests are not run in CI; no workflow calls them.
- The page scripts run against a fake browser, not a real one.
- Full gap list: `.planning/audits/coverage-2026-12-29.md`.
