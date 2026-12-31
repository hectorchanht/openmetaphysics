# Stale smoke results, wrong CI name, old Node pin (low)
Source: .planning/audits/drift-2026-12-29.md F8. Files: .smoke/RESULTS.md, scripts/dawn-chrome.mjs, .github/workflows/dawn-chrome.yml.
Do: re-run the smoke check and refresh its results; move the chrome workflow to Node 24. The "dawn-gate CI" comment may come from a shared wrapper: check its source before editing it here.
Done when: the results match a fresh run and both workflows use the same Node version.
