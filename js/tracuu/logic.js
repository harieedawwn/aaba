// Tra cứu học sinh: pure helpers (range, summary, group by rule, order, CSV rows).
import * as W from '../weeks.js';
export const RANGES = [['all', 'Từ trước → nay'], ['month', 'Tháng này'], ['week', 'Tuần này']];
export const shown = es => es.filter(e => e.status === 'ok' || e.status === 'pending'); // voided hidden
export function inRange(e, range, now = Date.now()) {
  if (range === 'week') return W.weekStart(e.at) === W.weekStart(now);
  if (range === 'month') return W.monthOfWeek(W.weekStart(e.at)).key === W.monthOfWeek(W.weekStart(now)).key;
  return true;
}
export const pick = (es, range, now) => shown(es).filter(e => inRange(e, range, now));
// Counts only confirmed ('ok') entries. times = số lần vi phạm (qty summed over trừ entries).
export function summarize(es) {
  let times = 0, minus = 0, plus = 0;
  for (const e of es) { if (e.status !== 'ok') continue; if (e.points < 0) { times += e.qty > 1 ? e.qty : 1; minus += e.points; } else plus += e.points; }
  return { times, minus, plus, net: plus + minus };
}
// -> [{key, name, times, points, ats:[ms]}] sorted by |points| desc then name. Confirmed only.
export function byRule(es) {
  const m = new Map();
  for (const e of es) {
    if (e.status !== 'ok') continue;
    const k = e.ruleId || e.ruleName, r = m.get(k) || { key: k, name: e.ruleName, times: 0, points: 0, ats: [] };
    r.times += e.qty > 1 ? e.qty : 1; r.points += e.points; r.ats.push(e.at); m.set(k, r);
  }
  return [...m.values()].map(r => ({ ...r, ats: r.ats.sort((a, b) => b - a) })).sort((a, b) => Math.abs(b.points) - Math.abs(a.points) || a.name.localeCompare(b.name, 'vi'));
}
export const order = (es, dir) => [...es].sort((a, b) => (dir === 'old' ? a.at - b.at : b.at - a.at));
const d = t => new Date(+t + 7 * 36e5).toISOString().slice(0, 10).split('-').reverse().join('/');
export function studentCsv(name, groupName, es) {
  return [['Học sinh', 'Tổ', 'Ngày', 'Nội dung', 'Lí do', 'Điểm', 'Trạng thái', 'Người ghi'],
    ...order(es, 'old').map(e => [name, groupName, d(e.at), e.ruleName + (e.qty > 1 ? ` ×${e.qty}` : ''), e.note || '', e.points, e.status === 'pending' ? 'Chờ xác nhận' : 'Đã xác nhận', e.byName || ''])];
}
