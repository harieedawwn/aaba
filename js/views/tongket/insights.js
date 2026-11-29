// Tổng kết: pure helpers (no DOM) for tie labels, per-tổ rule breakdown and the 3 insight cards.
import { groupScore } from '../../scoring.js';

const n = e => (Number(e.qty) > 0 ? Number(e.qty) : 1);
const byName = (a, b) => String(a).localeCompare(String(b), 'vi');

// Map(groupId -> "1" | "=2"): "=" when another tổ shares the rank.
export function rankTexts(ranked) {
  const c = new Map(); ranked.forEach(r => c.set(r.rank, (c.get(r.rank) || 0) + 1));
  return new Map(ranked.map(r => [r.group.id, (c.get(r.rank) > 1 ? '=' : '') + r.rank]));
}

// ok entries of one tổ grouped by rule: [{name, times, points}] (biggest |points| first).
export function ruleBreakdown(groupId, entries) {
  const m = new Map();
  for (const e of entries) {
    if (e.groupId !== groupId || e.status !== 'ok') continue;
    const k = e.ruleName || '—', v = m.get(k) || { name: k, times: 0, points: 0 };
    v.times += n(e); v.points += e.points; m.set(k, v);
  }
  return [...m.values()].sort((a, b) => Math.abs(b.points) - Math.abs(a.points) || b.times - a.times || byName(a.name, b.name));
}

// prev = entries of the week before, or null when unknown.
// -> {improved: {groups, delta} | null, topStudent: {ids, points} | null, topRule: {name, times, groups:[[groupId,times]]} | null}
export function insights({ groups, entries, prev, config }) {
  let improved = null;
  if (prev && groups.length) {
    const d = groups.map(g => [g, groupScore(g.id, entries, config).total - groupScore(g.id, prev, config).total]);
    const best = Math.max(...d.map(x => x[1]));
    improved = { delta: best, groups: d.filter(x => x[1] === best).map(x => x[0]).sort((a, b) => byName(a.name, b.name)) };
  }
  const ok = entries.filter(e => e.status === 'ok');
  const plus = new Map();
  ok.forEach(e => { if (e.studentId && e.points > 0) plus.set(e.studentId, (plus.get(e.studentId) || 0) + e.points); });
  let topStudent = null;
  if (plus.size) { const p = Math.max(...plus.values()); topStudent = { points: p, ids: [...plus].filter(x => x[1] === p).map(x => x[0]) }; }
  const rules = new Map();
  ok.forEach(e => {
    if (e.points >= 0) return;
    const k = e.ruleName || '—', v = rules.get(k) || { name: k, times: 0, by: new Map() };
    v.times += n(e); v.by.set(e.groupId, (v.by.get(e.groupId) || 0) + n(e)); rules.set(k, v);
  });
  const top = [...rules.values()].sort((a, b) => b.times - a.times || byName(a.name, b.name))[0];
  const topRule = top ? { name: top.name, times: top.times, groups: [...top.by].sort((a, b) => b[1] - a[1]) } : null;
  return { improved, topStudent, topRule };
}
