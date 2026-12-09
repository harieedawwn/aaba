import assert from 'node:assert/strict';
import { classRows, weekCsv, fold } from './classrows.js';
import { rankGroups } from '../../scoring.js';
const groups = [{ id: 'g1', name: 'Tổ 1', color: 'blue' }, { id: 'g2', name: 'Tổ 2', color: 'green' }];
const students = [{ id: 's1', name: 'Nguyễn Thị Thuỳ Linh', groupId: 'g1' }, { id: 's2', name: 'An', groupId: 'g1' }, { id: 's3', name: 'Đặng Bình', groupId: 'g2' }];
const E = (id, o) => ({ id, status: 'ok', groupId: 'g1', studentId: 's1', ruleName: 'Nói chuyện', points: -2, qty: 1, at: 1e12 + +id, note: 'x, "y"', byName: 'T', ...o });
const entries = [E(1), E(2, { points: 3, ruleName: 'Phát biểu' }), E(3, { points: -1 }), E(4, { status: 'void' }), E(5, { studentId: null, points: 5, ruleName: 'Tổ sạch' }), E(6, { status: 'pending', points: -9, studentId: 's2' })];
const config = { baseScore: 100 };
const all = classRows({ groups, students, entries });
assert.equal(all.length, 2);
const r1 = all[0].rows.find(r => r.id === 's1');
assert.equal(r1.lines.length, 3); assert.equal(r1.net, 0);
assert.equal(all[0].gEntries.length, 1);
assert.equal(all[0].rows.find(r => r.id === 's2').net, 0); // pending not counted
assert.equal(all[1].rows[0].clean, true);
assert.equal(classRows({ groups, students, entries, f: { only: true } }).length, 1);
assert.equal(classRows({ groups, students, entries, f: { q: 'dang binh' } }).flatMap(b => b.rows).length, 1);
assert.equal(classRows({ groups, students, entries, f: { g: 'g2' } }).length, 1);
assert.equal(fold('Đặng Thuỳ'), 'dang thuy');
// csv totals == ranking
const csv = weekCsv({ groups, students, entries, config });
const rk = rankGroups(groups, entries, config);
for (const g of rk) assert.equal(csv.find(r => r[0] === g.group.name && r[1] === 'ĐIỂM TỔ')[4], g.total);
assert.ok(csv.some(r => r[1] === 'Đặng Bình' && r[2] === 'Không' && r[4] === 0));
assert.equal(csv.filter(r => r[1] === 'Nguyễn Thị Thuỳ Linh').length, 3);
console.log('classrows ok');
