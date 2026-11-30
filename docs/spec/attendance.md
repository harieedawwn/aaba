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

## Buổi sáng / buổi chiều (0.7, P08)
**Data (rules already updated in repo — must be republished):** buổi sáng = existing doc id `YYYY-MM-DD`, no `ses` field (every doc written before 0.7 is sáng, untouched). Buổi chiều = doc id `YYYY-MM-DD-c`, fields `date: 'YYYY-MM-DD'` + `ses: 'c'`. `attendRange(a,b)` (query on `date`) returns both buổi; split by `ses`. Never rewrite old docs.
- Auto buổi: VN time < 12:00 → Sáng, ≥ 12:00 → Chiều (weeks.js VN offset, not the device timezone). On the open page, if the clock crosses 12:00 while viewing today, switch to Chiều only when the user has not picked a buổi manually and no sheet is open; show toast "Đã sang buổi chiều".
- Past days open on Sáng. Route `#/diemdanh/:date[/c]` (deep-linkable; `/c` = chiều).
- Dev setting `config/main.attendSes`: `'sc'` (default, both) | `'s'` (only sáng: hide the switch, home shows sáng). Merge write, only when changed.

**Look — must be recognisable at a glance, without reading:**
- Big segmented switch at the top of the Hôm nay tab: `☀ Sáng | 🌇 Chiều` (inline SVG icons sun / sunset, not emoji), the active side filled with its buổi colour.
- Buổi colours (add to tokens.css, light + dark, AA contrast in tokens selftest): Sáng = warm amber/sunrise (e.g. light `--ses-s:#B76A00` on `--ses-s-tint:#FFF4E0`; dark `#F2B24C` on `#2E2410`), Chiều = indigo/dusk (light `--ses-c:#4F46C8` on `#ECEBFF`; dark `#A5A0FF` on `#1E1C3A`). Must not clash with status colours (P amber-ish → keep P on --warn but make Sáng clearly more orange/sunny; verify side by side).
- The summary card gets a 4px top band + soft tint in the buổi colour, and its title reads `Buổi sáng · T2 30/11` / `Buổi chiều · T2 30/11`. Date strip pills show two dots (sáng · chiều).
- Home card, Tôi card, report text, export and stats always name the buổi: report first line `Điểm danh lớp 11A3 · Buổi chiều · Thứ Hai 30/11/2026`. Home card shows the current buổi, plus a small line for the other buổi if it has been taken (`Sáng: đủ 42/42`).
- Thống kê: counts are per buổi (`buổi vắng`); filter chips `Cả ngày | Sáng | Chiều` (default Cả ngày). Student sheet lists `T2 30/11 · Chiều · Không phép`.

## Ghi nhận vào tuần (0.7, P08) — replaces the old "Trừ điểm luôn" checkbox
- Mapping status → rule moves from Quản lý → Cài đặt to **Công cụ dev** (dev only): section `Điểm danh → ghi nhận vào tuần`: for each of Có phép / Không phép / Đi trễ pick a rule from Thể lệ (showing its points) or `Không trừ`. Same field `config/main.attendRules` (no data change). Remove the section from admin settings.
- Quick sheet: after a status is chosen (selected button stays highlighted), show a real switch (role="switch", ≥44px) labelled **`Ghi nhận vào tuần`** with the effect under it (`−10 · Đi trễ` / `Chưa cài luật — nhờ dev cài` greyed). Default ON. Hidden for Có mặt. The sheet no longer closes on the first tap: tap status → (optional reason/switch) → `Lưu` button; a second tap on the same status also saves (fast path keeps the one-tap feel). Ban cán sự (admin) and teachers can use the switch; past days follow the existing back-date rule.
- Brush mode: the bar shows the same switch for the selected brush status (default ON), applied to each tap.
- Entry note: `Điểm danh sáng T2 30/11` / `Điểm danh chiều T2 30/11`. One entry per (day, buổi, student, status) via `marks[sid].e` — sáng and chiều are separate docs so no double-count logic is needed beyond that.
- Toasts: one toast per student change — replace the previous toast for the same student instead of stacking (the screenshot showed "Có phép" and "có mặt" toasts stacked over the summary on desktop); on ≥1024 place toasts bottom-centre, never over the summary card.
