Status: DONE
Needs: P01
Touches: js/views/tongket/**, js/views/home.js, css/weeks.css, css/components.css, css/layout.css
Model: Opus 5.5 · medium — information design; deciding what to show is the hard part.
Chain: no
Deploy: yes · Screenshots: ≤6
Read: docs/history.md "Step 3 (Tổng kết)", docs/DESIGN.md
## Problems seen
- Tổng kết lists the 4 tổ twice (ranking, then "Chi tiết từng tổ" with the same numbers). "Nổi bật" is a plain list of rules with "1 lần". Helper "Tuần tính vào tháng của ngày thứ 6" is noise for most users.
- Home desktop (≥1024): leader card + the #2 card side by side leave a big empty card; ranks 2/3/4 tied all show "2" with "Chưa có ghi điểm" repeated three times.
## Do
- Tổng kết: ranking rows expand in place (tap → rule breakdown + students) — remove the duplicate list. Replace "Nổi bật" with 3 compact insight cards: tổ tiến bộ nhất vs tuần trước (↑/↓ + số), bạn được cộng nhiều nhất, lỗi hay gặp nhất (lần + tổ). Move the Friday helper into an (i) tooltip.
- Home ≥1024: two balanced columns (left: hero + ranking; right: Cần xác nhận, Điểm danh hôm nay, Hoạt động gần đây). Tied ranks show "=2". Replace repeated "Chưa có ghi điểm" with nothing (score alone) or this week's change vs last week.
## Done when
- [x] 360 / 820 / 1366 / 1920 light+dark+glass: no duplicate tổ list, no empty half-card, no horizontal scroll.
- [x] Numbers equal to the current version for 3 demo weeks (selftest on any new pure helper).
## Log
- 0.6.2 (rt-10): Tổng kết · Tuần: ranking rows are `details.tk-x` (summary = lb-row) expanding in place → "Theo nội dung" (rule · n lần · điểm, ok only, n = sum of qty), Thành viên, "Từng dòng (n)" (entryLine → entrySheet for Sửa/Thu hồi), Đã thu hồi. "Chi tiết từng tổ" + old Nổi bật removed. 3 insight cards (Tiến bộ nhất vs tuần trước ↑/↓, Được cộng nhiều nhất = sum of positive ok points per student, Lỗi hay gặp nhất = lần + tổ). Friday helper → (i) popover next to the label (details.tk-info).
- Pure helper js/views/tongket/insights.js (rankTexts "=2", ruleBreakdown, insights) + insights.selftest.mjs. Previous week fetched via store.weekEntries (cached read only; failure → "Không tải được tuần trước").
- Home: tied ranks "=2", hero "Đồng dẫn đầu" on a tie at 1; "Chưa có ghi điểm" hidden (lb-sub empty). ≥1024: grid 1.25fr | minmax(300px,1fr), board one column, Cần xác nhận moved first (CSS order). .rank width 24→30px.
- Fixed in passing (components.css): long tổ name in `.entry-meta .gtag` caused 56px horizontal scroll at 360 (pre-existing) → ellipsis.
- Checked: totals identical to the old build for weeks 14/11, 21/11, 28/11 (local seed); no horizontal scroll 360/390/820/1366/1920 × light/dark × glass off/full with long names; no page errors. Gotcha: Lỗi hay gặp nhất counts qty (old Nổi bật counted lines).
