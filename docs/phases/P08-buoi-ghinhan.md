Status: CLAIMED 2026-11-30T11:39Z
Needs: -
Touches: js/attend/**, js/data/attendstore.js, js/data/adapter.*.js, js/data/seed.js, js/views/admin/settings.js, js/views/dev/**, js/views/home.js, js/views/me*.js, js/ui/icons.js, js/ui/toast.js, css/attend.css, css/tokens.css, css/components.css, tests/**, sw.js, js/config.js
Model: Sonnet 5.5 · high — exact spec, but it touches live attendance data and real points entries; edge cases (12:00 switch, old docs, undo with entries) must be right.
Chain: no
Deploy: yes · Screenshots: ≤8
Read: docs/spec/attendance.md sections "Buổi sáng / buổi chiều" and "Ghi nhận vào tuần" (+ "Points link" for context)
## Do
Implement both sections. firestore.rules is already updated in the repo (sáng = old id, chiều = id-c + ses:'c') — don't change it; report must start with the rules-publish reminder. Old docs must keep showing as Sáng with no migration.
## Done when
- [ ] logic selftest: session at 11:59 / 12:00 VN (device TZ ≠ VN), doc id ↔ (date, ses) both ways, stats per buổi, report line with buổi; points selftest: entry per buổi, switch OFF → no entry, unmapped → no entry, undo.
- [ ] Local demo: an old-style doc shows under Sáng; mark chiều for the same student → two separate marks, two entries; stats Cả ngày = sum.
- [ ] Screenshots 390×844 and 1920×1080, light + dark: Sáng vs Chiều recognisable at a glance (switch, band, title); quick sheet with switch ON/OFF; dev tools mapping section.
- [ ] Admin settings no longer show the mapping; dev tools do; config writes only `attendRules` / `attendSes` when changed.
- [ ] `node tests/run.mjs` passes.
## Log
