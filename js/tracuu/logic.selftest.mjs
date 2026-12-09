import assert from 'node:assert/strict';
import { pick, summarize, byRule, order, studentCsv, shown } from './logic.js';
const NOW = Date.UTC(2026, 11, 9, 5);
const E = (id, o) => ({ id, status: 'ok', ruleId: 'r1', ruleName: 'Nói chuyện', points: -2, qty: 1, at: NOW - id * 864e5, ...o });
const es = [E(0), E(1), E(2, { ruleId: 'r2', ruleName: 'Phát biểu', points: 3 }), E(3, { status: 'void' }), E(40, { points: -4, qty: 2 }), E(5, { status: 'pending', points: -7 })];
assert.equal(shown(es).length, 5);
const all = pick(es, 'all', NOW), s = summarize(all);
assert.deepEqual(s, { times: 4, minus: -8, plus: 3, net: -5 }); // pending excluded; qty 2 counts 2
const rules = byRule(all);
assert.equal(rules[0].name, 'Nói chuyện'); assert.equal(rules[0].times, 4); assert.equal(rules[0].points, -8);
assert.ok(pick(es, 'week', NOW).length <= all.length); assert.ok(pick(es, 'month', NOW).length <= all.length);
assert.equal(order(all, 'new')[0].at, Math.max(...all.map(e => e.at))); assert.equal(order(all, 'old')[0].at, Math.min(...all.map(e => e.at)));
const csv = studentCsv('An', 'Tổ 1', all); assert.equal(csv.length, all.length + 1);
assert.equal(csv.slice(1).filter(r => r[6] === 'Đã xác nhận').reduce((t, r) => t + r[5], 0), s.net); // CSV net == summary net
console.log('tracuu logic ok');
