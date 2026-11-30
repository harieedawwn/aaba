// node js/attend/logic.selftest.mjs : Điểm danh pure logic (summary, report, stats, days, search).
import assert from 'node:assert/strict';
import * as L from './logic.js';

// days
assert.equal(L.dow('2026-11-30'), 1);
assert.equal(L.isClassDay('2026-11-29'), false);
assert.equal(L.stepDay('2026-11-30', -1), '2026-11-28');           // T2 -> T7 (skips CN)
assert.equal(L.stepDay('2026-11-28', 1), '2026-11-30');
assert.equal(L.classDayOn('2026-11-29'), '2026-11-28');
assert.equal(L.classDays('2026-11-23', '2026-11-29').length, 6);
assert.equal(L.shortDay('2026-11-30'), 'T2 30/11');
assert.equal(L.longDay('2026-11-30'), 'Thứ Hai 30/11/2026');
assert.ok(L.editable('2026-11-30', '2026-11-30'));
assert.ok(L.editable('2026-10-31', '2026-11-30'));                    // 30 days back
assert.ok(L.editable('2026-05-15', '2026-11-30'));                    // 199 days back
assert.ok(!L.editable('2026-05-14', '2026-11-30'));
assert.ok(L.editable('2026-01-01', '2026-11-30', true));              // dev: any past day
assert.ok(!L.editable('2026-12-01', '2026-11-30', true));             // never future
assert.ok(L.validIso('2026-02-28') && !L.validIso('2026-02-30') && !L.validIso('x'));
const strip = L.stripDays('2026-12-02');
assert.equal(strip.length, 12); assert.equal(strip[0], '2026-11-23'); assert.equal(strip[11], '2026-12-05');
const R = L.ranges('2026-12-02');
assert.deepEqual([R.week.a, R.week.b], ['2026-11-28', '2026-12-02']);
assert.deepEqual([R.month.a, R.prev.a, R.prev.b], ['2026-12-01', '2026-11-01', '2026-11-30']);
assert.equal(L.ranges('2026-01-10').prev.a, '2025-12-01');
assert.equal(R.d30.a, '2026-11-03');

// search
assert.ok(L.matches('Nguyễn Thị Đào', 'dao'));
assert.ok(L.matches('Nguyễn Thị Đào', 'NGUYEN thi'));
assert.ok(!L.matches('Lê Văn Cường', 'cuong x'));

// roster + summary + report
const groups = [{ id: 'g2', name: 'Tổ 2', order: 2 }, { id: 'g1', name: 'Tổ 1', order: 1 }];
const students = [
  { id: 'c', name: 'Lê Văn C', groupId: 'g2' }, { id: 'a', name: 'Nguyễn Văn A', groupId: 'g1' },
  { id: 'b', name: 'Trần Thị B', groupId: 'g1' }, { id: 'x', name: 'Đã nghỉ', groupId: 'g1', active: false },
];
for (let i = 0; i < 37; i++) students.push({ id: 'z' + i, name: 'Phạm ' + i, groupId: i % 2 ? 'g1' : 'g2' });
const ros = L.roster(groups, students);
assert.equal(ros.length, 40);
assert.equal(ros[0].groupId, 'g1');
const doc = { date: '2026-11-30', marks: { a: { s: 'P', n: 'Ốm' }, b: { s: 'K' }, c: { s: 'T', n: '15 phút' }, x: { s: 'K' } } };
const s = L.summary(ros, doc);
assert.deepEqual([s.total, s.present, s.P, s.K, s.T], [40, 37, 1, 1, 1]);
assert.equal(L.summary(ros, { marks: {} }).present, 40);
assert.equal(L.summary(ros, null).done, false);
assert.equal(L.reportText({ className: '11A3', date: '2026-11-30', students: ros, doc }), [
  'Điểm danh lớp 11A3 · Buổi sáng · Thứ Hai 30/11/2026', 'Sĩ số 40 · Có mặt 37',
  'Vắng có phép (1): Nguyễn Văn A (ốm)', 'Vắng không phép (1): Trần Thị B', 'Đi trễ (1): Lê Văn C (15 phút)'].join('\n'));
assert.equal(L.reportText({ className: 'Lớp 11A3', date: '2026-11-30', students: ros, doc: null }), 'Điểm danh Lớp 11A3 · Buổi sáng · Thứ Hai 30/11/2026\nChưa điểm danh');
assert.equal(L.reportText({ className: '11A3', date: '2026-11-30', students: ros, doc: { marks: {} } }).split('\n').length, 2);
const gs = L.groupSummary(ros, doc);
assert.equal(gs.get('g1').present, gs.get('g1').total - 2);
assert.equal(L.filterStudents(ros, doc, { onlyMarked: true }).length, 3);
assert.deepEqual(L.filterStudents(ros, doc, { status: ['K'] }).map(x => x.id), ['b']);
assert.equal(L.filterStudents(ros, doc, { q: 'tran' }).length, 1);
assert.equal(L.filterStudents(ros, doc, { onlyMarked: true, q: 'tran' }).length, 1); // search ignores 'only marked'
assert.equal(L.filterStudents(ros, doc, { onlyMarked: true, keep: new Set(ros.map(x => x.id)) }).length, ros.length); // touched stay visible
assert.equal(L.dayState(null, ['a']), 'none');
assert.equal(L.dayState({ marks: {} }, ['a']), 'full');
assert.equal(L.dayState(doc, ['a']), 'gap');

// stats: a month of demo marks
const docs = [
  doc,
  { date: '2026-11-02', marks: { b: { s: 'K' }, c: { s: 'T' } } },
  { date: '2026-11-03', marks: {} },
  { date: '2026-11-04', marks: { b: { s: 'K' }, a: { s: 'T', n: '5 phút' } } },
];
const st = L.stats(docs, ros);
assert.deepEqual(st.days, ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-30']);
assert.deepEqual(st.totals, { P: 1, K: 3, T: 3 });
const b = st.perStudent.get('b'), a = st.perStudent.get('a');
assert.deepEqual([b.K, b.total], [3, 3]);
assert.deepEqual([a.P, a.T, a.total], [1, 1, 2]);
assert.deepEqual(a.list.map(x => x.date), ['2026-11-04', '2026-11-30']);
assert.deepEqual(st.perGroup.get('g1'), { P: 1, K: 3, T: 1 });
assert.deepEqual(st.perGroup.get('g2'), { P: 0, K: 0, T: 2 });
const rows = L.statRows(ros, st);
assert.deepEqual(rows.shown.map(r => r.student.id), ['b', 'a', 'c']);
assert.equal(rows.zero.length, 37);
assert.equal(L.countLine(a), 'có phép 1 · không phép 0 · trễ 1');
console.log('attend logic selftest OK');
{ const { attendRows } = await import('./export.js');
  const r = attendRows([{ id: 's1', name: 'Á', groupId: 'g' }], [{ id: 'g', name: 'Tổ 1' }], [{ date: '2026-11-02', marks: { s1: { s: 'K' } } }], '2026-11-02', '2026-11-03');
  assert.deepEqual(r[1], ['Á', 'Tổ 1', 'K', '', '', '', 0, 1, 0]);                      // one column per day × buổi (sáng, chiều)
  assert.deepEqual(r[0].slice(2, 4), ['T2 2/11 · Sáng', 'T2 2/11 · Chiều']);
  const r1 = attendRows([{ id: 's1', name: 'Á', groupId: 'g' }], [{ id: 'g', name: 'Tổ 1' }], [{ date: '2026-11-02', marks: { s1: { s: 'K' } } }], '2026-11-02', '2026-11-03', ['s']);
  assert.deepEqual(r1[1], ['Á', 'Tổ 1', 'K', '', 0, 1, 0]);                              // sáng only: old layout
  const r2 = attendRows([{ id: 's1', name: 'Á', groupId: 'g' }], [{ id: 'g', name: 'Tổ 1' }], [{ date: '2026-11-02', ses: 'c', marks: { s1: { s: 'T' } } }], '2026-11-02', '2026-11-02');
  assert.deepEqual(r2[1], ['Á', 'Tổ 1', '', 'T', 0, 0, 1]); }
