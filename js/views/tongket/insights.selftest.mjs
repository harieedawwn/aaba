import assert from 'node:assert/strict';
import { rankTexts, ruleBreakdown, insights } from './insights.js';
import { rankGroups } from '../../scoring.js';
const G = [1, 2, 3, 4].map(i => ({ id: 'g' + i, name: 'Tổ ' + i }));
const cfg = { baseScore: 100 };
const E = (g, pts, rule, o = {}) => ({ groupId: g, points: pts, ruleName: rule, status: 'ok', qty: 1, ...o });
// empty week: all tied at 1
let r = rankGroups(G, [], cfg); assert.deepEqual([...rankTexts(r).values()], ['=1', '=1', '=1', '=1']);
let ins = insights({ groups: G, entries: [], prev: null, config: cfg });
assert.equal(ins.improved, null); assert.equal(ins.topStudent, null); assert.equal(ins.topRule, null);
// week A: g1 leads, g2..g4 tied
const A = [E('g1', 5, 'Phát biểu', { studentId: 's1' }), E('g1', 3, 'Phát biểu', { studentId: 's2' }), E('g2', -2, 'Đi muộn', { qty: 2, points: -4 }), E('g3', -4, 'Đi muộn'), E('g4', -4, 'Không làm bài'),
  E('g2', -9, 'Đi muộn', { status: 'void' }), E('g3', 7, 'Phát biểu', { status: 'pending', studentId: 's9' })];
r = rankGroups(G, A, cfg);
assert.deepEqual(r.map(x => x.total), [108, 96, 96, 96]);
const t = rankTexts(r); assert.equal(t.get('g1'), '1'); assert.equal(t.get('g2'), '=2'); assert.equal(t.get('g4'), '=2');
assert.deepEqual(ruleBreakdown('g2', A), [{ name: 'Đi muộn', times: 2, points: -4 }]);
assert.deepEqual(ruleBreakdown('g1', A), [{ name: 'Phát biểu', times: 2, points: 8 }]);
ins = insights({ groups: G, entries: A, prev: [], config: cfg });
assert.equal(ins.improved.delta, 8); assert.deepEqual(ins.improved.groups.map(g => g.id), ['g1']);
assert.deepEqual(ins.topStudent, { points: 5, ids: ['s1'] });
assert.equal(ins.topRule.name, 'Đi muộn'); assert.equal(ins.topRule.times, 3); assert.deepEqual(ins.topRule.groups, [['g2', 2], ['g3', 1]]);
// week B vs A: everyone worse except g4 (same) -> best delta 0, tie list
const B = [E('g1', -8, 'Nói chuyện'), E('g2', -1, 'Nói chuyện'), E('g3', -1, 'Nói chuyện', { studentId: 's3' }), E('g4', -4, 'Đi muộn')];
ins = insights({ groups: G, entries: B, prev: A, config: cfg });
assert.equal(ins.improved.delta, 3); assert.deepEqual(ins.improved.groups.map(g => g.id), ['g2', 'g3']);
assert.equal(ins.topStudent, null); assert.equal(ins.topRule.name, 'Nói chuyện');
// tie in plus students
ins = insights({ groups: G, entries: [E('g1', 2, 'X', { studentId: 'a' }), E('g2', 2, 'Y', { studentId: 'b' })], prev: null, config: cfg });
assert.deepEqual(ins.topStudent.ids, ['a', 'b']);
console.log('tongket insights selftest OK');
