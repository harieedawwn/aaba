Status: DONE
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
- [x] Local demo as admin at 360×740: mark 3 students (one per status, one via brush mode), add a reason, undo once, copy report → text matches the spec format. Under 20 s of taps for 3 absences.
- [x] Student / guest: read-only page, no buttons that do nothing; home card + Tôi card show correct counts.
- [x] Thống kê: month view counts match the demo marks (selftest covers it).
- [x] 360 / 390 / 820 / 1366 / 1920, light + dark + glass full: no horizontal scroll, no console errors; tiles legible with 30-char names.
- [x] Two marker tabs editing different students of the same day keep both marks (local adapter: simulate via patch semantics; describe in Log how Firestore merge guarantees it).
- [x] `node tests/run.mjs` passes. Report starts with the rules-publish reminder (block already in repo, needs publishing before use).
## Log
- 0.6.0 (sw aaba-rt-8): Điểm danh built per spec. js/attend/{logic(+selftest),index,head,day,grid,quick,stats,card}.js, js/data/attendstore.js (store re-exports attendWatch/attendRange/attendSet/attendDone), css/attend.css (lazy, inserted before appearance.css). Adapters gained watchDoc / patch / attendBetween; local seed has demo marks on the last 4 class days (old local data gets them once). can('attend') = teacher|admin|dev; nav item after Ghi điểm; route #/diemdanh[/YYYY-MM-DD] (date via history.replaceState, no re-render). Home card (not Sunday) + Tôi card "Chuyên cần". Tokens: --info/--info-tint/--info-text; tokens.selftest checks P/K/T word + name on tint, both themes.
- Có mặt = sĩ số − P − K − T (spec example 1+1+1 of 40 → 37/40): đi trễ is not counted present.
- Merge safety: Firestore patch = setDoc(ref, data, {mergeFields:[FieldPath('marks',sid), date, by, byName, at]}) → only marks.<sid> is replaced/deleted, so two markers on different students never overwrite each other, and a replaced mark loses its old `n`. Local adapter: same path semantics; tested with two tabs (both marks kept).
- Gotcha / gap (not rules-blocking): "Lớp đủ" writes marks:{} which REPLACES marks — only offered while the day has no doc; a marker writing in the same second could lose that one mark. Its toast has no Hoàn tác: undoing needs deleting the doc, which rules allow only for dev.
- Checked (local, Chromium, clock fixed to Mon 30/11): admin 360×740 flow (P via sheet + reason, K via brush, undo, T + "15 phút", report text exact) ≈7 s incl. waits; long-press in brush mode opens the sheet; 30+-day-old day read-only; guest/student read-only, no nav item; 360/390/820/1366/1920 × light/off + dark/full for admin/teacher/student pages, home, Tôi: no hscroll, no console errors. Not tested against Firebase / real phones.
- 0.6.5 (manager, user request): "Chỉ hiện vắng/trễ" + status chips now keep tiles touched in this view visible (no vanishing on unmark; resets on toggle/date change); a search looks through the whole class even with the filter on, so a marker can find and mark anyone. Edit window 30 → 199 days (EDIT_DAYS, same as back-dated points); past day shows a warn banner "Đang sửa ngày đã qua"; date strip has "Chọn ngày khác" (native date picker, max today). Checked in Chromium 390×844 (local): filter + search + mark/unmark, 2026-09-14 editable, jump to 2026-08-03.
