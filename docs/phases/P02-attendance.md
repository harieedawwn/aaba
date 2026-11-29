Status: CLAIMED 2026-11-29 17:41 UTC
Needs: P01
Touches: js/attend/**, js/data/attendstore.js, js/data/adapter.*.js, js/data/seed.js, js/data/store.js, js/app.js, js/router.js, js/session.js, js/ui/icons.js, js/views/home.js, js/views/me*.js, css/attend.css, css/tokens.css, tests/**, sw.js, index.html
Model: Opus 5.5 · medium — new touch-first UI with no precedent in the app; the look and the flow are the whole value.
Chain: no
Deploy: yes · Screenshots: ≤8
Read: docs/spec/attendance.md (all except "Points link"), docs/DESIGN.md
## Do
Build Điểm danh exactly as docs/spec/attendance.md describes (data, #/diemdanh with Hôm nay + Thống kê, home card, Tôi card, nav item). Rules are already written in firestore.rules — do not change them; if you find a real gap, stop and report it.
Reuse the app's tokens, sheet, act/toast, groupTag. Pure logic (summary, report text, stats, class days, diacritic search) in js/attend/logic.js with a selftest.
## Done when
- [ ] Local demo as admin at 360×740: mark 3 students (one per status, one via brush mode), add a reason, undo once, copy report → text matches the spec format. Under 20 s of taps for 3 absences.
- [ ] Student / guest: read-only page, no buttons that do nothing; home card + Tôi card show correct counts.
- [ ] Thống kê: month view counts match the demo marks (selftest covers it).
- [ ] 360 / 390 / 820 / 1366 / 1920, light + dark + glass full: no horizontal scroll, no console errors; tiles legible with 30-char names.
- [ ] Two marker tabs editing different students of the same day keep both marks (local adapter: simulate via patch semantics; describe in Log how Firestore merge guarantees it).
- [ ] `node tests/run.mjs` passes. Report starts with the rules-publish reminder (block already in repo, needs publishing before use).
## Log
