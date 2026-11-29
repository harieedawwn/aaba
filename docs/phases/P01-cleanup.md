Status: DONE
Needs: -
Touches: js/notes/**, js/data/**, js/app.js, js/router.js, js/session.js, js/views/home.js, js/views/dev/**, index.html, sw.js, css/**, tests/**, *.selftest.mjs
Model: Sonnet 5.5 · medium — mechanical removal + file moves; tests and grep catch mistakes, no taste decisions.
Chain: no
Deploy: yes · Screenshots: ≤3
Read: CLAUDE.md only.
## Do
1. Remove the Notes feature from the app: js/notes/, css/notes.css (+ its <link>), js/data/notestore.js, store re-export, NAV item `/notes`, route, can('postNote'/'myNote'), notes.selftest.mjs, notes code in adapters (watch branches, notesBetween) and seed/local demo, any home/Tôi references, sw.js precache entries. **Data stays:** do not delete Firestore docs, do not touch the notes/pnotes rules. Dev export: if it exported notes, keep exporting `notes` (read-only list) so old data can still be backed up; otherwise leave export alone.
   Leave the NAV slot empty for now (P02 puts Điểm danh there).
2. Tests: move root `tokens.selftest.mjs` into `tests/` (fix its relative paths); add `tests/run.mjs` = `node --check` on every js file + run every `*.selftest.mjs` in the repo, non-zero exit on any failure, short summary. Update CLAUDE.md "Checks" line if the command differs.
3. Code health, behaviour unchanged: split js/data/store.js (>200 lines) by topic (e.g. entries writes → entrystore.js, session/join → authstore.js) keeping `store.js` as the re-exporting facade so no view import changes. Merge css/chieu.css + chieu2/3/4.css into one or two files in the same cascade order (they are adjacent in index.html); delete selectors the logs call dead only if `grep` finds no use in js/.
4. Bump sw.js CACHE + APP_VERSION 0.5.0.
## Done when
- [ ] `node tests/run.mjs` passes; `grep -rni "notes\|pnote" js css index.html sw.js` only hits the dev export (if kept).
- [ ] Local demo: every page opens with no console errors at 360 and 1366 (admin + student + guest); Trình chiếu unchanged visually (compare 2 screenshots before/after).
- [ ] firestore.rules unchanged by this phase.
## Log
- 0.5.0: Notes removed (js/notes, notes.css, notestore, NAV/route/can, adapters, seed, sw). Firestore data + rules untouched; dev export never had notes, so unchanged.
- tests/run.mjs added (node --check all + all selftests); tokens.selftest moved to tests/, `contrast` inlined there (appearance.js needs the DOM).
- store.js split: entry writes → data/entrystore.js (bind(A) like weekstore); store.js re-exports, 176 lines. chieu.css..chieu4.css concatenated into chieu.css (same cascade, no selectors deleted).
- Phone bar now 6 cells for guests/students (was 7 with Notes); phone.css had no fixed column count, checked at 360 — no hscroll. P02 re-adds Điểm danh.
- Gotcha: copying the tree for browser tests via `git ls-files` misses new untracked files.
