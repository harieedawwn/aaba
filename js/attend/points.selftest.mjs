// node js/attend/points.selftest.mjs : Điểm danh → trừ điểm (create / void / undo / past day / offline retry).
import assert from 'node:assert/strict';
import * as P from './points.js';

const T = { id: 'rT', points: -2, active: true }, K = { id: 'rK', points: -10, active: true };
const cfg = { attendRules: { P: null, K: 'rK', T: 'rT' } }, rules = [T, K, { id: 'rOff', points: -5, active: false }];
const RM = P.ruleMap(cfg, rules);
assert.equal(RM.P, null); assert.equal(RM.T.id, 'rT'); assert.equal(P.ruleFor({ attendRules: { P: 'rOff' } }, rules, 'P'), null); // inactive = không trừ
assert.equal(P.ruleFor({}, rules, 'K'), null);
assert.equal(P.fmtPts(-10), '−10'); assert.equal(P.autoHint(K, '2026-11-30', '2026-11-30', false), 'Tự trừ −10');
assert.match(P.autoHint(K, '2026-11-20', '2026-11-30', false), /Ngày đã qua/); assert.equal(P.autoHint(K, '2026-11-20', '2026-11-30', true), 'Tự trừ −10');

// in-memory store: entries by id (set = idempotent like Firestore), marks by sid
function world({ admin = false, canVoid = true, failMark = 0 } = {}) {
  const w = { entries: new Map(), marks: new Map(), n: 0, fail: failMark, calls: [] };
  w.deps = {
    newId: () => 'e' + ++w.n, canVoid: () => canVoid, canBack: () => admin,
    addEntry: async e => { w.calls.push(['add', e.id, e.at ?? null]); w.entries.set(e.id, { ...e, status: 'ok' }); },
    voidEntry: async (id, why) => { w.calls.push(['void', id, why]); w.entries.get(id).status = 'void'; },
    attendSet: async (d, ses, sid, m) => { if (w.fail-- > 0) throw new Error('offline'); const k = ses === 'c' ? sid + '@c' : sid; w.sesSeen = ses; m ? w.marks.set(k, m) : w.marks.delete(k); },
  };
  w.live = () => [...w.entries.values()].filter(e => e.status === 'ok').map(e => e.id);
  w.set = async (next, o = {}) => {
    const ses = o.ses || 's', prev = w.marks.get(ses === 'c' ? 'a@c' : 'a') || null, student = { id: 'a', groupId: 'g1' }, date = o.date || '2026-11-30';
    const r = await P.applyMark(w.deps, { date, ses, now: '2026-11-30', student, prev, next, rule: next ? RM[next.s] : null, deduct: o.deduct, dead: o.dead });
    return r;
  };
  return w;
}

// set T (mapped) -> exactly 1 entry, saved in marks.e; entry carries the right fields
let w = world(); let r = await w.set({ s: 'T' });
assert.deepEqual(w.live(), ['e1']); assert.equal(w.marks.get('a').e, 'e1');
assert.deepEqual([w.entries.get('e1').ruleId, w.entries.get('e1').qty, w.entries.get('e1').note, w.entries.get('e1').groupId, w.entries.get('e1').studentId], ['rT', 1, 'Điểm danh sáng T2 30/11', 'g1', 'a']);
assert.equal(w.entries.get('e1').at, undefined);                            // today: no back-dating
// T -> T (same status): no-op for points; note edit keeps e
await w.set({ s: 'T' }); await w.set({ s: 'T', n: '5 phút', e: 'IGNORED?' });
assert.deepEqual(w.live(), ['e1']); assert.equal(w.marks.get('a').e, 'e1'); assert.equal(w.marks.get('a').n, '5 phút'); assert.equal(w.n, 1);
// T -> K: void old + create new
r = await w.set({ s: 'K' });
assert.deepEqual(w.live(), ['e2']); assert.equal(w.entries.get('e1').status, 'void'); assert.equal(w.calls.at(-1)[2], 'Sửa điểm danh'); assert.equal(w.marks.get('a').e, 'e2');
// undo of T->K: mark back to T and entry state back to ONE live T entry (old one is void -> fresh entry, old void is not reused)
r = await w.set({ s: 'T', e: 'e1' }, { dead: ['e1'] });
assert.equal(w.live().length, 1); assert.equal(w.entries.get(w.live()[0]).ruleId, 'rT'); assert.equal(w.entries.get('e2').status, 'void');
// clear -> void
r = await w.set(null);
assert.deepEqual(w.live(), []); assert.equal(w.marks.has('a'), false);
// undo of clear: mark + entry restored (once)
const lastDead = r.voided; await w.set({ s: 'T', e: lastDead }, { dead: [lastDead] });
assert.equal(w.live().length, 1); assert.equal(w.marks.get('a').s, 'T');
// clear then set again twice quickly -> never two live entries
await w.set(null); await w.set({ s: 'K' }); await w.set({ s: 'K' });
assert.equal(w.live().length, 1);

// unmapped status -> mark only
w = world(); await w.set({ s: 'P' }); assert.equal(w.entries.size, 0); assert.equal(w.marks.get('a').s, 'P'); assert.equal(w.marks.get('a').e, undefined);
// mapped -> unmapped: old entry voided, no new one
await w.set({ s: 'T' }); await w.set({ s: 'P' }); assert.deepEqual(w.live(), []);
// toggle off: mark only
w = world(); await w.set({ s: 'K' }, { deduct: false }); assert.equal(w.entries.size, 0);

// past day: teacher = mark only + note; admin = back-dated entry at noon VN of that day
w = world({ admin: false }); r = await w.set({ s: 'K' }, { date: '2026-11-20' });
assert.equal(w.entries.size, 0); assert.deepEqual(r.notes, [P.PAST_NOTE]); assert.equal(w.marks.get('a').s, 'K');
w = world({ admin: true }); r = await w.set({ s: 'K' }, { date: '2026-11-20' });
assert.equal(w.live().length, 1); assert.equal(w.calls[0][2], Date.UTC(2026, 10, 20, 5, 0, 0));   // 12:00 VN = 05:00 UTC
assert.deepEqual(r.notes, []);
w = world({ admin: true }); await w.set({ s: 'K' }, { date: '2026-04-01' });                    // > 198 days back: addEntry would refuse -> mark only
assert.equal(w.entries.size, 0);

// cannot void: entry kept + note; mark still changes
w = world({ canVoid: false }); await w.set({ s: 'T' }); r = await w.set(null);
assert.deepEqual(w.live(), ['e1']); assert.deepEqual(r.notes, [P.KEEP_NOTE]); assert.equal(w.marks.has('a'), false);
// ... undo of that clear re-attaches the kept (live) entry: no second entry
await w.set({ s: 'T', e: 'e1' }); assert.deepEqual(w.live(), ['e1']); assert.equal(w.marks.get('a').e, 'e1');

// offline -> online: mark write fails first (nothing left behind), retry creates exactly one live entry
w = world({ failMark: 1 });
await assert.rejects(() => w.set({ s: 'K' }), /offline/);
assert.deepEqual(w.live(), []); assert.equal(w.marks.has('a'), false);
await w.set({ s: 'K' }); assert.equal(w.live().length, 1);
// the same entry id replayed by the outbox is idempotent (set by id)
w.entries.set('e2', { ...w.entries.get('e2') }); assert.equal(w.live().length, 1);

// failed addEntry (e.g. rule switched off meanwhile): nothing written, error surfaces
w = world(); w.deps.addEntry = async () => { throw new Error('Nội dung không tồn tại'); };
await assert.rejects(() => w.set({ s: 'T' }), /Nội dung/); assert.equal(w.marks.size, 0);

// buổi: sáng and chiều of the same day/student are separate marks with separate entries; notes name the buổi
w = world(); await w.set({ s: 'T' }); await w.set({ s: 'T' }, { ses: 'c' });
assert.equal(w.live().length, 2); assert.equal(w.marks.get('a').e, 'e1'); assert.equal(w.marks.get('a@c').e, 'e2');
assert.equal(w.entries.get('e1').note, 'Điểm danh sáng T2 30/11'); assert.equal(w.entries.get('e2').note, 'Điểm danh chiều T2 30/11'); assert.equal(w.sesSeen, 'c');
await w.set(null, { ses: 'c' });                                              // clearing chiều voids only the chiều entry
assert.deepEqual(w.live(), ['e1']); assert.equal(w.marks.has('a@c'), false); assert.equal(w.marks.get('a').s, 'T');
// switch OFF (Ghi nhận vào tuần) on chiều: mark only; unmapped status: mark only
w = world(); await w.set({ s: 'K' }, { ses: 'c', deduct: false }); assert.equal(w.entries.size, 0); assert.equal(w.marks.get('a@c').s, 'K');
await w.set({ s: 'P' }, { ses: 'c' }); assert.equal(w.entries.size, 0);
// switch state: mapped rule -> effect text; unmapped -> greyed "nhờ dev cài"; past day w/o back-date -> greyed
assert.deepEqual(P.switchState({ points: -10, name: 'Đi trễ' }, '2026-11-30', '2026-11-30', false), { disabled: false, text: '−10 · Đi trễ' });
assert.deepEqual(P.switchState(null, '2026-11-30', '2026-11-30', false), { disabled: true, text: P.NO_RULE });
assert.equal(P.switchState({ points: -10, name: 'x' }, '2026-11-20', '2026-11-30', false).disabled, true);
assert.equal(P.switchState({ points: -10, name: 'x' }, '2026-11-20', '2026-11-30', true).disabled, false);
console.log('attend points selftest OK');
