Status: DONE
Needs: -
Touches: js/attend/**, js/data/attendstore.js, js/data/adapter.*.js, js/data/seed.js, js/views/admin/settings.js, js/views/dev/**, js/views/home.js, js/views/me*.js, js/ui/icons.js, js/ui/toast.js, css/attend.css, css/tokens.css, css/components.css, tests/**, sw.js, js/config.js
Model: Sonnet 5.5 · high — exact spec, but it touches live attendance data and real points entries; edge cases (12:00 switch, old docs, undo with entries) must be right.
Chain: no
Deploy: yes · Screenshots: ≤8
Read: docs/spec/attendance.md sections "Buổi sáng / buổi chiều" and "Ghi nhận vào tuần" (+ "Points link" for context)
## Do
Implement both sections. firestore.rules is already updated in the repo (sáng = old id, chiều = id-c + ses:'c') — don't change it; report must start with the rules-publish reminder. Old docs must keep showing as Sáng with no migration.
## Done when
- [x] logic selftest: session at 11:59 / 12:00 VN (device TZ ≠ VN), doc id ↔ (date, ses) both ways, stats per buổi, report line with buổi; points selftest: entry per buổi, switch OFF → no entry, unmapped → no entry, undo.
- [x] Local demo: an old-style doc shows under Sáng; mark chiều for the same student → two separate marks, two entries; stats Cả ngày = sum.
- [x] Screenshots 390×844 and 1920×1080, light + dark: Sáng vs Chiều recognisable at a glance (switch, band, title); quick sheet with switch ON/OFF; dev tools mapping section.
- [x] Admin settings no longer show the mapping; dev tools do; config writes only `attendRules` / `attendSes` when changed.
- [x] `node tests/run.mjs` passes.
## Log
- 0.7.0 (sw `aaba-rt-14`). New: js/attend/ses.js (pure: docId/parseId/sesOf/sesNow VN clock/sesList) + ses.selftest.mjs (11:59/12:00 VN under any TZ, ids both ways, stats per buổi, report line), sesui.js (buổi switch, role=switch row, title), views/dev/attend.js (+selftest).
- Data: sáng = id `date`, no `ses` (old docs untouched, shown as Sáng); chiều = `date-c` + `ses:'c'`. attendWatch(date,ses,cb) / attendSet(date,ses,sid,mark) / attendDone(date,ses). Local adapter `attendBetween` now filters by `date` field (was by id → `-c` ids fell outside the range). store.js backup import accepts `-c` ids (was silently skipped) and writes `ses:'c'`.
- Points: note `Điểm danh sáng|chiều T2 30/11`; one entry per (day, buổi, student, status). Mapping UI moved from Quản lý → Công cụ dev → "Điểm danh: ghi nhận vào tuần" (also `attendSes` 'sc'|'s'); settings.js no longer touches `attendRules`. Dev form writes only changed keys.
- UI: quick sheet = choose → (reason/note/switch) → `Lưu`, 2nd tap on same status also saves; Có mặt = 1 tap. Switch hidden when status unchanged; greyed with `Chưa cài luật — nhờ dev cài` / `Ngày đã qua…`. Brush bar has same switch. Toasts: `key` per student replaces the old one, max 3; ≥1024 bottom-centre of content area. Pills show 2 dots (ring = buổi colour, fill = đủ/vắng). Thống kê: `Cả ngày|Sáng|Chiều`, counts per buổi; Excel export = column per day × buổi. Home card = current buổi + small line for the other; Tôi list names buổi.
- Auto 12:00: checked every 20 s, only when viewing today, buổi not picked (any tap on the switch counts), no `.sheet-wrap` open; route `#/diemdanh/:date[/c]`. Verified with Playwright fake clock (11:59:30 → Sáng, 12:00:30 → Chiều + URL `/c`; manual pick and open sheet block it).
- Browser (local backend, 360/390/1920, light+dark): old doc under Sáng, chiều separate marks + 2 entries, switch OFF → no entry, unmapped → greyed, no h-scroll, no console errors. Tokens: `--ses-*` AA-checked (light sáng amber darkened to #A35B00 for AA with white text).
- Gotcha: Playwright screenshots right after a switch click catch the 180 ms transition mid-way. `.att-day.has-bar` padding grows when the brush switch is shown.
