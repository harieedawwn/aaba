# Điểm danh (attendance) — spec
Goal: Ban cán sự/Giáo viên take roll in under 20 seconds on a phone. Default = everyone present; you only mark the exceptions. Everyone else can see the day's result.

## Data (Firestore, collection `attendance` — rules already in firestore.rules, block "attendance")
- Doc id = VN date `YYYY-MM-DD` (weeks.js isoDate). Fields exactly: `date` (= id), `marks` (map), `by` (uid of last writer), `byName`, `at` (serverTimestamp, every write).
- `marks[studentId] = { s, n?, e?, b? }`: `s` ∈ `'P'` vắng có phép · `'K'` vắng không phép · `'T'` đi trễ; `n` reason ≤120 chars; `e` entry id of an auto points entry (P03); `b` byName of who set this mark.
- Student missing from `marks` = có mặt. Doc exists = "đã điểm danh" (an empty `marks` = lớp đủ). No doc = "chưa điểm danh".
- Writes are per student and merge-safe: `update(ref, { ['marks.'+sid]: mark | deleteField(), by, byName, at })`; create the doc with `set(..., {merge:true})` when missing. Two markers editing different students never overwrite each other. Rules re-validate the whole doc (≤80 marks).
- Reads: live listener on ONE doc (the open day); ranges = one-time query `where('date','>=',a), where('date','<=',b)` (single field, no index). Memory cache per range, invalidated by local writes.
- Permission: `can('attend')` = teacher | admin | dev. Everyone else (incl. guests with openView) = read-only. Days editable: today and the previous 199 days (dev: any past day; changed 0.6.5 at user request). Never future days.
- If reads/writes fail with permission-denied (rules not published yet): page shows a calm notice; for dev: "Cần publish lại firestore.rules (khối attendance)".

## Screens
### #/diemdanh[/:date] — one page, two tabs: `Hôm nay` (the day) | `Thống kê`
Header: title "Điểm danh"; date switcher `‹  T2 30/11 · Hôm nay  ›` (arrows skip Sundays; tapping the label opens a 2-week strip of day pills with a dot: grey = chưa điểm danh, green = đủ, red = có vắng/trễ; future days disabled).

Summary block (sticky under header):
- Big line: `37/40 có mặt` (sĩ số = number of students).
- Chips with counts, each a filter toggle: `Có phép 1` · `Không phép 1` · `Đi trễ 1` (hide zero chips for viewers; markers always see all three).
- Status line: `Chưa điểm danh` (warn colour) or `Đã điểm danh · 7:05 · Lan` (time of `at`, byName).
- Actions (markers): `Lớp đủ` (only when no doc yet: one tap writes an empty-marks doc, toast "Đã ghi: lớp đủ 40/40" + Hoàn tác) · `Sao chép báo cáo` (everyone) · `Chia sẻ` (navigator.share when available).

Mark mode bar (markers only; sticky at the bottom above the phone nav, inline top on ≥1024): segmented `Từng bạn | Có phép | Không phép | Đi trễ`. Default `Từng bạn`.
- `Từng bạn`: tap a student → quick sheet (below).
- A status ("brush"): tap a student = set that status; tap again = back to có mặt. Fast for many at once. Long-press (450ms) any tile = quick sheet.

Student grid: grouped by tổ (section head: groupTag + `Tổ 1 · 9/10 có mặt`), tiles in a responsive grid (`repeat(auto-fill,minmax(150px,1fr))`; 2 columns at 360px). Search box `Tìm tên…` (diacritics-insensitive, filters tiles live; Esc clears). Toggle `Chỉ hiện vắng/trễ` (default ON for viewers, OFF for markers).
- Tile: full name (wraps to 2 lines, never ellipsis on phones), quiet surface when present. Marked tile = status tint + icon + short label (`Có phép`, `Không phép`, `Trễ`) + reason in small text. Never colour-only: icon + word always. P = warn tokens, K = neg tokens, T = accent/blue tokens; AA contrast in light and dark (extend tokens.selftest).
- Viewers: tiles are not buttons (no hover/press styles).
- A tile that just changed gets a short scale/flash (transform/opacity, off for reduced motion).

Quick sheet (openSheet): student name + groupTag; four big buttons in a 2×2 grid `Có mặt` · `Có phép` · `Không phép` · `Đi trễ` — one tap saves and closes. Under them: reason chips for the selected status (P: `Ốm`, `Việc gia đình`, `Đi thi/thi đấu`; T: `5 phút`, `15 phút`, `Cả tiết 1`) + text field `Ghi chú` (≤120). Footer line: this student's month so far `Tháng 11: có phép 1 · không phép 0 · trễ 2`.

Saving: optimistic (tile updates instantly), write in background via act(); toast for each change with `Hoàn tác` (restores the previous mark, including "no doc" → keeps the doc but clears the mark). Offline → saved() message "Đã lưu trên máy, sẽ gửi khi có mạng". Errors → errMsg + tile reverts.

Report text (`Sao chép báo cáo`), skip empty sections, names sorted by tổ then name:
```
Điểm danh lớp 11A3 · Thứ Hai 30/11/2026
Sĩ số 40 · Có mặt 37
Vắng có phép (1): Nguyễn Văn A (ốm)
Vắng không phép (1): Trần Thị B
Đi trễ (1): Lê Văn C (15 phút)
```
Class name from config.className (same logic as chieu/slides.js). No doc → first line + "Chưa điểm danh".

### Tab Thống kê
Range chips: `Tuần này` (week model) · `Tháng này` · `Tháng trước` · `30 ngày`. Top: days marked / class days in range, total P/K/T. Table per student: name + groupTag + P · K · T counts, sorted by K desc, then total; students with zero hidden behind `Hiện tất cả (n)`. Tap a row → sheet with that student's dates + reasons. Per-tổ totals row above (4 small cards).

### Elsewhere
- Nav: replace the Notes item with `Điểm danh` (new icon, e.g. clipboard-check) shown when `can('attend')`. Viewers reach the page from the home card / Tôi.
- Home (all roles, not Sunday): small card `Điểm danh hôm nay` → `Đủ 40/40` | `Vắng 2 · Trễ 1` + up to 3 names then `+n` | markers when not taken: `Chưa điểm danh` + button `Điểm danh`. Tap → #/diemdanh.
- Tôi (when a student is linked: member studentId or guest's picked name): card `Chuyên cần` with this month's counts and the dates list.

## Points link (P03)
- Setting in Quản lý → Cài đặt, section `Điểm danh → trừ điểm`: for each status pick a rule from Thể lệ or `Không trừ` (default all `Không trừ`). Stored in `config/main.attendRules = { P: ruleId|null, K: ruleId|null, T: ruleId|null }` (merge write, only when changed).
- When a mapped status is set and the day is today: create the entry through store.addEntry({groupId, studentId, ruleId, qty:1, note:'Điểm danh T2 30/11'}) and save its id in `marks[sid].e` (same act()). Past day: only if can('backdate') (store.addEntry({at: noonOf(day)})), else mark only + toast "Ngày đã qua: chưa trừ điểm".
- Quick sheet shows `Trừ điểm luôn: −10 · Đi trễ` toggle (default ON) when mapped; brush bar shows a hint `Tự trừ −10` under that status.
- Changing/clearing a mark that has `e`: void that entry (store.voidEntry, reason `Sửa điểm danh`) if can('void', {entry}); otherwise keep it and toast "Điểm đã ghi vẫn giữ — thu hồi ở Nhật ký". Changing T→K with both mapped = void old + create new. Same status again = no-op.
- Never double-create: one entry per (day, student, status) via `e`.

## Files (suggested)
js/data/attendstore.js (API: attendWatch(date,cb), attendRange(a,b), attendSet(date,sid,mark|null), attendDone(date)) · js/attend/{logic.js (pure: summary, filters, report text, stats, class days) + logic.selftest.mjs, index.js (route+tabs), day.js, grid.js, quick.js (sheet), stats.js} · css/attend.css (lazy, like notes.css was) · adapters: `patch(col,id,fields,{del:[paths]})`, `watchDoc(col,id,cb)`, `attendBetween(a,b)`; local adapter + seed demo (a few marks on recent days).
