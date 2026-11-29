Status: CLAIMED 2026-11-29 22:37 UTC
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
- [ ] 360 / 820 / 1366 / 1920 light+dark+glass: no duplicate tổ list, no empty half-card, no horizontal scroll.
- [ ] Numbers equal to the current version for 3 demo weeks (selftest on any new pure helper).
## Log
