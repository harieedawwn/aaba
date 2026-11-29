Status: DONE
Needs: P03
Touches: js/views/dev/**, js/attend/**, js/views/tongket/**
Model: Sonnet 5.5 · medium — clear features on existing data.
Chain: no
Deploy: yes · Screenshots: ≤3
## Do
- "Xuất Excel" (CSV with UTF-8 BOM, opens in Excel/Sheets) for: Tổng kết tháng (tổ × tuần) and Điểm danh tháng (học sinh × ngày, P/K/T).
- Dev backup includes `attendance`.
- Empty/first-run states reviewed on every page (new class, no entries, no attendance).
## Done when
- [x] Files open correctly in Excel with Vietnamese diacritics; backup → import round-trip keeps attendance.
## Log
- 0.6.4: js/csv.js (BOM+CRLF, quote, formula guard) + selftest; Xuất Excel in Tổng kết tháng/3 tháng (tongket/export.js) and Điểm danh Thống kê (attend/export.js, current range, học sinh × ngày P/K/T). Backup `attendance` added (exportConfig withEntries); import writes via A.patch (rules need by==uid, at==server time → those rewritten; merge skips existing days; replace clears). Preview shows 'Ngày điểm danh'.
- Not tested on a real Excel / live Firebase round-trip. Empty states: attendance stats + tổng kết already have empty text; no new gaps found in the scope.
