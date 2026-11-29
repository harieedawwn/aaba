Status: CLAIMED 2026-11-29 17:42 UTC
Needs: P01
Touches: js/views/chieu/**, css/chieu*.css
Model: Opus 5.5 · medium — layout/taste on a big screen; must stay readable from the back of a classroom.
Chain: no
Deploy: yes · Screenshots: ≤8
Read: docs/history.md sections "Trình chiếu v3*", docs/DESIGN.md
## Problems seen (1920×1080, real data screenshots 0.4.0)
- Tổ slide: the colour panel takes ~40% of the width for just "Tổ 1"; content sits small in the top-left, bottom half empty. The tổ's final score is not shown at all; `+18 / −100` reads like a fraction.
- Long rule names wrap to 4 lines and dominate (e.g. "Thiếu nghiêm túc trong giờ học (không tập trung …) ×4").
- "Hay bị trừ": tổ cards wrap "Tổ / 1" onto two lines next to the number; drill-down list repeats the same rule text on every row.
- Bảng xếp hạng build: one short podium column in a mostly empty slide.
## Do
- Tổ slide = colour band (≤22% width or top band in portrait) with tile + name + **điểm tuần lớn** ("62 điểm", count-up) + delta vs base ("100 → 62"). Right side: `Cộng +18 (7 lần)` / `Trừ −56 (6 lần)` as two clear stat blocks, then rule rows: short rule name (first clause before "(" , full text in drill-down), `×4` chip, amount. Bạn nổi bật + bạn bị trừ nhiều nhất as a pair at the bottom. Content scales to fill 16:9 (use the existing --s/--fit system).
- Hay bị trừ: tổ cards never wrap the name (tile + "Tổ 1" one line, shrink via fit). Drill-down sheet groups by student: name + groupTag + count + total; rule text once in the header.
- Podium step: columns sized to the slide height; the empty build state shows all tổ placeholders.
## Done when
- [ ] Screenshots of every slide at 1920×1080, 1366×768, 1024×768 (old 4:3 classroom projector) and phone landscape 844×390 with the real-data-like demo (long rule names, 8 students per line) — no overflow, nothing smaller than today.
- [ ] build.selftest + motion.selftest pass; keyboard/swipe nav unchanged.
## Log
