# Language button leaves html lang at en and forgets the choice (medium)
Source: .planning/audits/drift-2026-12-29.md F6. Files: index.html, tests/page.test.mjs.
Do: set document.documentElement.lang on each switch (zh-Hant-HK or en) and keep the choice across reloads. Check the fleet language rule first; it may already name the storage key or query parameter.
Done when: a unit test covers the lang attribute and the restored choice.

Closed 2026-12-31 with hall 1.
