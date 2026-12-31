# Analytics opt-out cannot be reached from this site (medium)
Source: .planning/audits/drift-2026-12-29.md F3. Files: index.html.
Do: give this origin a control that calls DA.setOptOut. Every Dawn subdomain has the same per-origin limit, so prefer a fix in the shared chrome or the analytics module over a one-off here. Do it after the module update.
Done when: a visitor can opt out on openmetaphysics.dawnstudio.app and no event is sent after a reload.
