Status: DONE
Needs: P02
Touches: js/attend/**, js/data/attendstore.js, js/views/admin/settings.js, tests/**, sw.js
Model: Sonnet 5.5 · high — it creates and voids real points entries; edge cases (undo, change status, past day, offline) must be exact.
Chain: no
Deploy: yes · Screenshots: ≤3
Read: docs/spec/attendance.md#points-link-p03
## Do
Implement "Points link" from the spec, then do a verify pass of the whole Điểm danh feature against the spec (fix what is off, list what you changed).
## Done when
- [x] Selftest/table in Log for: set T (mapped) → 1 entry; T→T no-op; T→K void+create; clear → void; undo restores both mark and entry state; past day as admin (backdated) vs teacher (mark only); unmapped status → no entry; offline then online → no duplicates.
- [x] Settings writes only `attendRules` (merge) and only when changed.
- [x] Rules still unchanged. `node tests/run.mjs` passes.
## Log
- 0.6.1. New js/attend/points.js (pure `plan` + `applyMark` with injected store calls) + points.selftest.mjs (all Done-when cases: set/no-op/T→K/clear/undo/past day teacher vs admin/unmapped/can't-void/offline retry/failed addEntry).
- Flow in one act(): addEntry (id pre-generated, saved in marks[sid].e) → attendSet → void old entry (reason `Sửa điểm danh`). If the mark write fails the new entry is voided again, so a retry never leaves two live entries.
- Undo: day.js passes `dead` (entries the forward step voided); plan never reuses them, so undo T→K = void K entry + fresh T entry (void can't be undone). `st.known` carries `e` until the snapshot arrives.
- Settings (settings.js): 3 selects → `attendRules {P,K,T}`, included in the config merge only when changed; inactive/deleted rule shows as "Nội dung đã tắt/xoá". Quick sheet: `Trừ điểm luôn` toggle (hidden on past days for non-admin: "Ngày đã qua: chưa trừ điểm"); brush bar hint `Tự trừ −20`.
- Gotchas: admin back-dating limited to ≤198 days (entrystore refuses 199+) → mark only. Void failing offline adds a toast note, entry then needs voiding in Nhật ký. firestore.rules unchanged (config allows any field; marks.e already allowed).
- Verify pass vs spec: no mismatches found beyond P03; "Lớp đủ" still has no Hoàn tác (deliberate, rules: delete = dev only; see P02 log). Browser (local backend, 360px, admin): K set → 1 entry; clear → voided; set again → 1 live; K→T → void+create; undo → back to single live K entry; no horizontal scroll, no console errors.
