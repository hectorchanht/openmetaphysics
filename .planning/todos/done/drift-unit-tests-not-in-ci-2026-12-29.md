# Unit tests run in no workflow (medium)
Source: .planning/audits/drift-2026-12-29.md F4. Files: .github/workflows/, tests/RESULTS.md.
Do: add a job on push and pull_request that runs `node --test 'tests/*.test.mjs'` on Node 24. Then correct the "Not covered" note in tests/RESULTS.md.
Done when: the job is green on main, and a deliberately broken test turns it red on a branch.

Closed 2026-12-31 with hall 1.
