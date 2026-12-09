Status: CLAIMED 2026-12-09T12:43:34Z
Needs: -
Touches: js/views/add*.js, js/add/**, css/components.css, css/phone.css, css/add*.css, sw.js, js/config.js, tests/**
Model: Opus 5.5 · medium — the most-used screen; reorganising it without losing any fast path is a taste + risk call.
Chain: no
Deploy: yes · Screenshots: ≤8
Read: docs/spec/update-2026-12/SPEC-UPDATE.md §2C · mockups/01-ghi-diem-desktop.jpg, mockups/04-ghi-diem-mobile.jpg, feedback-goc/02-giay-ghi-diem.jpg. Direction only.
## Do
Before touching code, list in Log every current Ghi điểm capability (grep the code): multi-select students, chọn cả tổ, Trừ/Cộng switch, Thường dùng, perUnit qty, scope:'group' rules, draft hand-over (draft.js), add-date (backdate only with can('backdate')), add-done screen, outbox/offline, role differences (recorder limited to own tổ, pending approval…). All must still work.
Then reorder into one straight top-to-bottom flow a newcomer understands: `1 Tổ → 2 Học sinh (chạm chọn, nhiều bạn) → 3 Nội dung (Trừ|Cộng, Thường dùng first, search) → 4 Lí do (optional note) → 5 Ngày (Hôm nay, đổi chỉ khi được phép)` + sticky summary/submit (`Ghi −20 cho 2 bạn`). Numbered step headers, each step shows its choice when done; on desktop two columns (steps left, live summary right); phone one column, big chips/grid, one-hand reach, no dropdowns for tổ/student/rule. Group-scope rules skip the student step automatically. Experienced users: picking a rule first must still work (steps don't lock order).
## Done when
- [ ] Every capability from the Log list re-tested in local demo (admin, recorder, teacher); none lost.
- [ ] A new user can record "2 bạn tổ 3 nói chuyện riêng" in ≤6 taps on 390×844; screenshots 390 / 820 / 1366, light+dark, glass full.
- [ ] `node tests/run.mjs` passes.
## Log
