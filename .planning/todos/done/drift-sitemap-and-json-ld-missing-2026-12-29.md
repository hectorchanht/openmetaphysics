# No sitemap and no structured data (medium)
Source: .planning/audits/drift-2026-12-29.md F5. Files: index.html, sitemap.xml (new), _routes.json.
Do: add sitemap.xml and a JSON-LD block, then run dawn-publish.mjs sync so the sitemap is on the allowlist.
Done when: /sitemap.xml answers 200 live, the JSON-LD parses, and dawn-publish check is OK.

Closed 2026-12-31 with hall 1.
