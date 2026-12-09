Status: CLAIMED 2026-12-09T12:43:22Z
Needs: -
Touches: js/views/tongket/**, js/tracuu/**, js/csv.js, js/router.js, js/views/chieu/**, css/weeks.css, css/chieu*.css, css/tracuu.css, sw.js, js/config.js, tests/**
Model: Sonnet 5.5 · medium — clear spec + mockups; queries and CSV already exist (studentEntries, csv.js).
Chain: no
Deploy: yes · Screenshots: ≤8
Read: docs/spec/update-2026-12/SPEC-UPDATE.md §2A, §2B, §3.5 · look at mockups/02-tong-ket-tuan.jpg, mockups/03-tra-cuu-hoc-sinh.jpg and feedback-goc/01,03,04 (the class monitor's real request). Mockups are direction only, not pixels.
## Do
A. Tổng kết, tab Tuần: keep everything that exists (ranking + expand rows, insights, Trình chiếu, Tuần|Tháng|3 tháng, existing exports). Add block "Bảng cả lớp": every student grouped by tổ, scrolls straight down; columns `Tên · Nội dung · Lí do · Điểm`; a student with several entries = one row with stacked lines (cộng green, trừ red) + net; a student with none shows `Không` (muted) and `0`. Group-scope entries (scope:'group') shown once under the tổ header. Filters: `Cả lớp | Chỉ có điểm`, tổ chips (tapping a tổ in the ranking jumps here filtered), search name (diacritics-insensitive). Phone: rows become 2-line cards, no horizontal scroll at 360. Button `Xuất Excel tuần` (csv.js, UTF-8 BOM): one row per entry + one `Không` row per clean student, columns Tổ, Học sinh, Nội dung, Lí do, Điểm, Ngày, Người ghi; plus tổ totals at the bottom.
B. Tra cứu học sinh: 4th tab in Tổng kết `Tra cứu` (route #/tongket/tracuu[/:studentId], deep-linkable). Search by name + tổ chips → pick student. Range `Từ trước → nay | Tháng này | Tuần này`. Summary: số lần vi phạm, tổng trừ, tổng cộng, net. Table grouped by rule: tên tiêu chí · số lần · tổng điểm (tap → its dates). Timeline of every entry (both cộng and trừ; voided ones hidden) with order toggle `Mới → Cũ | Cũ → Mới`. `Xuất Excel` for this student. Data: store.studentEntries (single-field query, no new index). Also link student names in Bảng cả lớp and in group page to this tab. Respect existing read permissions (guest/openView same as Nhật ký).
C. Small fixes (SPEC §3.5): Tháng table's last `Tổng` column clipped on desktop; Trình chiếu `.ch-side` 28px white strip at the bottom (`.ch-box` --lane); ArrowRight on the opening slide; score alignment when rule names are long.
## Done when
- [ ] Demo data with a student having 2 cộng + 3 trừ, a clean student, a 30-char name: correct rows at 360 / 390 / 1366 / 1920, light+dark.
- [ ] Week CSV opens in Excel with diacritics; totals equal the ranking. Student CSV equals the timeline.
- [ ] Tra cứu: Từ trước → nay matches Nhật ký filtered by that student (selftest on the grouping/summary helper).
- [ ] No existing Tổng kết/Trình chiếu feature lost (list them in Log and tick). `node tests/run.mjs` passes.
## Log
