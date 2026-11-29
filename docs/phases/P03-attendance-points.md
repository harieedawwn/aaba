Status: CLAIMED 2026-11-29T22:32Z
Needs: P02
Touches: js/attend/**, js/data/attendstore.js, js/views/admin/settings.js, tests/**, sw.js
Model: Sonnet 5.5 · high — it creates and voids real points entries; edge cases (undo, change status, past day, offline) must be exact.
Chain: no
Deploy: yes · Screenshots: ≤3
Read: docs/spec/attendance.md#points-link-p03
## Do
Implement "Points link" from the spec, then do a verify pass of the whole Điểm danh feature against the spec (fix what is off, list what you changed).
## Done when
- [ ] Selftest/table in Log for: set T (mapped) → 1 entry; T→T no-op; T→K void+create; clear → void; undo restores both mark and entry state; past day as admin (backdated) vs teacher (mark only); unmapped status → no entry; offline then online → no duplicates.
- [ ] Settings writes only `attendRules` (merge) and only when changed.
- [ ] Rules still unchanged. `node tests/run.mjs` passes.
## Log
