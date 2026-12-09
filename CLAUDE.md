# aaba — notes for Claude
Class tổ-points PWA (lớp 11A3). Vanilla ES modules, no build step, no npm deps, Firebase (Firestore + anon auth), GitHub Pages (`main`, repo root). All UI copy Vietnamese; terms in docs/DESIGN.md.
**The app is live with real class data.** Never rename/remove Firestore fields, collections or doc ids; never write on load; additive changes only. What looks odd is usually deliberate: check docs/history.md before "fixing" it.

## Where things are
- Work queue: docs/phases/P*.md (one file per phase: Status/Needs/Touches/Model + Do + Done when + Log). Bugs/wishes: docs/INBOX.md.
- Specs: docs/spec/*.md (attendance.md = Điểm danh). Design + Terms: docs/DESIGN.md. Old log: docs/history.md (read only the section you need). Firebase setup: docs/SETUP.md.
- Shell/nav: js/app.js (NAV array, phone bar), js/router.js (ROUTES, guards), index.html (CSS order), sw.js (`CACHE`).
- Data: js/data/store.js = the only data API for views (entries: addEntry/addEntries/editEntry/voidEntry/approveEntry…); weekstore.js (week queries, outbox: one item = one batch); adapter.firebase.js / adapter.local.js (same API); seed.js (demo). js/config.js `BACKEND` ('firebase' live; `?demo` in the URL = local fake data, add `&role=admin|teacher|recorder|student|guest`; for testing the live site safely).
- Permissions: js/session.js `can()` / `role()`. Roles: student Học sinh · recorder Tổ trưởng · teacher Giáo viên · admin Ban cán sự · dev Quản trị · guest Khách.
- UI kit: js/ui/dom.js `h()`/`put()`, components.js (entryRow, entrySheet, groupTag, live(), pageHeader, emptyState), sheet.js (openSheet), act.js (`act(fn,{btn,ok})`, errMsg, saved), toast.js, form.js (confirmSheet, formSheet), draft.js.
- Views: js/views/{home,feed(Nhật ký),group,add*,me*,review,rules,join,chao}.js · tongket/ · chieu/ (Trình chiếu slideshow) · admin/ (Quản lý) · dev/ (Công cụ dev).
- CSS: tokens.css (colours; tổ --gc/--gt/--go/--tb/--tf) → base → layout → components → admin → weeks → phone (<600px) → motion → chieu* → appearance (accent + Liquid Glass, loaded last).
- Week math: js/weeks.js (pure, VN = fixed UTC+7).

## Week model
Tuần = Thứ Bảy 00:00 → hết Thứ Sáu (giờ VN); key = ISO date of the Saturday; month = month of the Friday; scores restart each week from baseOf(config). Back-dated (admin/dev) entries use noonOf(day) = 12:00 VN, max 199 days.

## Conventions
- Files ≲200 lines, one purpose each; split rather than grow. Pure logic in its own file + `*.selftest.mjs`.
- DOM via h()/put(); async buttons via act(); feedback via toast(); views never touch Firestore directly (go through store / a *store.js).
- Every UI change works in light + dark, glass off/lite/full, phone (<600 bar) + rail (≥600) + sidebar (≥1024), 360px wide without horizontal scroll, long Vietnamese names.
- Touch targets ≥40px; inputs 16px on phones; chrome is user-select:none. Animate transform/opacity only; respect reduced motion.

## Firestore rules
firestore.rules is published by hand in the Firebase console. If a phase changes it, the report must START with "⚠️ FIRESTORE RULES CHANGED – republish in Firebase console" and show the diff. Pending publish: the `attendance` block (updated 0.7: buổi chiều ids `YYYY-MM-DD-c`).

## Checks + deploy
- `node tests/run.mjs` (node --check on all js + every *.selftest.mjs; tokens selftest lives in tests/).
- Browser: `git archive HEAD | tar -x -C /tmp/aw`, set BACKEND='local' there, `python3 -m http.server`, Playwright (preinstalled Chromium). Widths 360, 390, 820, 1366, 1920; light+dark.
- Release: bump sw.js CACHE + js/config.js APP_VERSION, log in the phase file, push to main. Installed PWAs update after close + reopen.
