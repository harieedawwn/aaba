// node js/attend/ses.selftest.mjs : buổi sáng/chiều (VN clock, doc ids). Run it under another TZ too: TZ=America/Los_Angeles node ...
import assert from 'node:assert/strict';
import * as S from './ses.js';
import * as L from './logic.js';

// 11:59 / 12:00 VN (UTC+7) = 04:59 / 05:00 UTC, whatever the device timezone
assert.equal(S.sesNow(Date.UTC(2026, 10, 30, 4, 59, 59, 999)), 's');
assert.equal(S.sesNow(Date.UTC(2026, 10, 30, 5, 0, 0, 0)), 'c');
assert.equal(S.sesNow(Date.UTC(2026, 10, 29, 17, 0, 0)), 's');      // 00:00 VN of 30/11
assert.equal(S.sesNow(Date.UTC(2026, 10, 29, 16, 59, 59)), 'c');    // 23:59 VN of 29/11
assert.equal(S.sesNow(Date.UTC(2026, 10, 30, 0, 0, 0)), 's');       // 07:00 VN
assert.equal(S.sesNow(Date.UTC(2026, 10, 30, 11, 0, 0)), 'c');       // 18:00 VN
// ids both ways
assert.equal(S.docId('2026-11-30', 's'), '2026-11-30'); assert.equal(S.docId('2026-11-30', 'c'), '2026-11-30-c');
assert.deepEqual(S.parseId('2026-11-30'), { date: '2026-11-30', ses: 's' }); assert.deepEqual(S.parseId('2026-11-30-c'), { date: '2026-11-30', ses: 'c' });
assert.equal(S.parseId('2026-11-30-x'), null); assert.equal(S.parseId(null), null);
for (const ses of S.SES) assert.deepEqual(S.parseId(S.docId('2026-02-03', ses)), { date: '2026-02-03', ses });
// old docs (no ses) = sáng; unknown ses = sáng; only 'c' is chiều
assert.equal(S.sesOf({ date: '2026-11-20', marks: {} }), 's'); assert.equal(S.sesOf({ ses: 'c' }), 'c'); assert.equal(S.sesOf({ ses: 'x' }), 's'); assert.equal(S.sesOf(null), 's');
// dev setting
assert.deepEqual(S.sesList({}), ['s', 'c']); assert.deepEqual(S.sesList({ attendSes: 'sc' }), ['s', 'c']); assert.deepEqual(S.sesList({ attendSes: 's' }), ['s']);
assert.equal(S.sesPick({ attendSes: 's' }, 'c'), 's'); assert.equal(S.sesPick({}, 'c'), 'c');

// stats per buổi: counts are per buổi, 'all' = sum
const st = [{ id: 'a', groupId: 'g1' }, { id: 'b', groupId: 'g1' }];
const docs = [
  { date: '2026-11-30', marks: { a: { s: 'K' }, b: { s: 'T', n: '5 phút' } } },                 // old-style doc = sáng
  { date: '2026-11-30', ses: 'c', marks: { a: { s: 'K', n: 'Về sớm' } } },
  { date: '2026-11-27', ses: 'c', marks: { a: { s: 'P' } } },
];
const all = L.stats(docs, st), sa = L.stats(docs, st, 's'), ch = L.stats(docs, st, 'c');
assert.deepEqual([all.totals.K, all.totals.P, all.totals.T], [2, 1, 1]); assert.equal(all.perStudent.get('a').total, 3);
assert.deepEqual([sa.totals.K, sa.totals.P, sa.totals.T], [1, 0, 1]); assert.deepEqual([ch.totals.K, ch.totals.P], [1, 1]);
assert.deepEqual(all.days, ['2026-11-27', '2026-11-30']); assert.deepEqual(sa.days, ['2026-11-30']);
assert.deepEqual(all.perStudent.get('a').list.map(x => x.date + x.ses + x.s), ['2026-11-27cP', '2026-11-30sK', '2026-11-30cK']);
// report line names the buổi
const ros = [{ id: 'a', name: 'Nguyễn Văn A', groupId: 'g1' }, { id: 'b', name: 'Trần Thị B', groupId: 'g1' }];
const rep = L.reportText({ className: '11A3', date: '2026-11-30', ses: 'c', students: ros, doc: docs[1] });
assert.equal(rep.split('\n')[0], 'Điểm danh lớp 11A3 · Buổi chiều · Thứ Hai 30/11/2026');
assert.match(rep, /Vắng không phép \(1\): Nguyễn Văn A \(về sớm\)/);
assert.equal(L.reportText({ className: '11A3', date: '2026-11-30', ses: 's', students: ros, doc: null }).split('\n')[0], 'Điểm danh lớp 11A3 · Buổi sáng · Thứ Hai 30/11/2026');
assert.equal(L.reportText({ className: '11A3', date: '2026-11-30', students: ros, doc: null }).split('\n')[1], 'Chưa điểm danh');
console.log('attend ses selftest OK');
