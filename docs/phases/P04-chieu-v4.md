Status: DONE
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
- [x] Screenshots of every slide at 1920×1080, 1366×768, 1024×768 (old 4:3 classroom projector) and phone landscape 844×390 with the real-data-like demo (long rule names, 8 students per line) — no overflow, nothing smaller than today.
- [x] build.selftest + motion.selftest pass; keyboard/swipe nav unchanged.
## Log
- 2026-11-29 (0.5.1, aaba-rt-7): Tổ slide v4 (`.ch-v4`): colour band 22% (portrait: top strip) with tile, name, week score count-up, "base → score"; Cộng/Trừ stat blocks; rule rows show `shortRule()` (text before "(") + `×n` chip, full text in the modal; pair "Bạn nổi bật" + "Bị trừ nhiều nhất" at the bottom. build.js adds group `base/total/worst`, line `short`, and `group` on Hay bị trừ detail items (additive, selftest §11). Modal `byStudent` (tổ lines + "Nội quy hay bị vi phạm"): one row per student with tổ chip, count, total; rule text only in the header. Hay bị trừ: tổ name nbsp + nowrap, cards size to content; rule names clamp 2 lines. Podium: unrevealed columns are equal dashed "?" slots (no height spoiler). Edge click zones on mouse screens 14vw → max(64px,7vw) so content uses the width (Hay bị trừ fit 0.6 → 0.65+ at 1920).
- Checked (Playwright, demo + 40 long-rule entries, 8 students/tổ with long names): every slide + every podium step at 1920×1080, 1366×768, 1024×768, 844×390 (light), 1366/844 dark, 390×844, 360×740 — no overflow, fit ≥0.6, modal + Esc + ← work, no page errors.
- Gotchas: sw.js/config.js bumped although sw.js is in P02 Touches (release rule). 360×740 portrait "Hay bị trừ" still falls back to scroll (pre-existing last resort). Phone landscape (844×390) is readable but small: height-bound --s.
