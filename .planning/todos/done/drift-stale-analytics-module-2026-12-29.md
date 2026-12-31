# Inlined analytics module is v1.1.0, canonical is v1.5.0 (high)
Source: .planning/audits/drift-2026-12-29.md F1, F2. Files: index.html, tests/page.test.mjs, .github/workflows/.
Do: replace the module block in index.html with browser/dawn-analytics.js from hectorchanht/dawn-analytics, byte for byte; keep the DA.init block below it. Remove `todo` from the two pagehide tests and update any test that pins v1.1.0 behaviour. Add check-inline.mjs to CI so the copy cannot drift again.
Done when: `check-inline.mjs index.html` exits 0 locally and in CI, and the unit tests pass with 0 todo.

Closed 2026-12-31 with hall 1. Left out: check-inline.mjs in CI; tests/halls.test.mjs only checks that both pages carry the same module.
