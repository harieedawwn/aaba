// Điểm danh → trừ điểm (P03). Pure planner + an orchestrator whose store calls are injected (selftest uses mocks).
// config/main.attendRules = {P,K,T: ruleId|null}; marks[sid].e = id of the auto entry. Spec: docs/spec/attendance.md#points-link-p03
import { noonOf } from '../weeks.js';
import { STATUSES, LABEL, shortDay, daysBetween } from './logic.js';
import { SES_LOW } from './ses.js';

export const UNDO_REASON = 'Sửa điểm danh';
export const KEEP_NOTE = 'Điểm đã ghi vẫn giữ — thu hồi ở Nhật ký';
export const PAST_NOTE = 'Ngày đã qua: chưa trừ điểm';
export const fmtPts = n => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
// active rule mapped to a status, or null (= không trừ)
export const ruleFor = (config, rules, s) => { const id = config?.attendRules?.[s]; return (id && (rules || []).find(r => r.id === id && r.active !== false)) || null; };
export const ruleMap = (config, rules) => Object.fromEntries(STATUSES.map(s => [s, ruleFor(config, rules, s)]));
// can an auto entry be written for `date`? 'today' | 'back' (admin/dev, noon VN) | 'no'
export function entryMode(date, now, canBack) { return date === now ? 'today' : canBack && daysBetween(date, now) <= 198 ? 'back' : 'no'; }

// plan({prev, next, date, now, rule, canVoid, canBack, deduct, dead}) -> {mark, void, create, notes}
//  prev/next = mark | null; rule = rule mapped to next.s (or null); dead = entry ids already voided (undo must not reuse them).
export function plan({ prev, next, date, now, rule, canVoid = true, canBack = false, deduct = true, dead = [] }) {
  const gone = new Set(dead), alive = e => (e && !gone.has(e) ? e : null);
  const out = { mark: next ? { ...next } : null, void: null, create: null, notes: [] };
  if (out.mark) delete out.mark.e;
  if (prev && next && prev.s === next.s) { const e = alive(prev.e) || alive(next.e); if (e) out.mark.e = e; return out; } // same status: no-op for points
  const pe = alive(prev?.e);
  if (pe) { if (canVoid) out.void = pe; else out.notes.push(KEEP_NOTE); }
  if (!next) return out;
  const re = alive(next.e);                                   // undo restoring a still-live entry
  if (re) { out.mark.e = re; return out; }
  if (!rule || !deduct) return out;
  const m = entryMode(date, now, canBack);
  if (m === 'no') out.notes.push(PAST_NOTE); else out.create = m === 'back' ? { at: noonOf(date) } : {};
  return out;
}

// applyMark(deps, {date, ses, now, student, prev, next, rule, deduct, dead}) -> {mark, voided, created, notes}
// deps: {newId, addEntry, voidEntry, attendSet(date, ses, sid, mark), canVoid, canBack}. One entry per (day, buổi, student, status) via marks[sid].e. Order: create entry -> write mark (with e) -> void the old entry.
export async function applyMark(deps, a) {
  const p = plan({ ...a, canVoid: deps.canVoid(), canBack: deps.canBack() }), sid = a.student.id;
  let created = null;
  if (p.create) {
    created = deps.newId();
    await deps.addEntry({ id: created, groupId: a.student.groupId, studentId: sid, ruleId: a.rule.id, qty: 1, note: `Điểm danh ${SES_LOW[a.ses || 's']} ${shortDay(a.date)}`, ...p.create });
    p.mark.e = created;
  }
  try { await deps.attendSet(a.date, a.ses || 's', sid, p.mark); }
  catch (e) { if (created) await deps.voidEntry(created, UNDO_REASON).catch(() => {}); throw e; }
  if (p.void) await deps.voidEntry(p.void, UNDO_REASON).catch(() => { p.notes.push('Chưa thu hồi được điểm cũ — thu hồi ở Nhật ký'); });
  return { mark: p.mark, voided: p.void, created, notes: p.notes };
}
// hint under a status: 'Tự trừ −10' (or why not today)
export const autoHint = (rule, date, now, canBack) => (!rule ? '' : entryMode(date, now, canBack) === 'no' ? 'Ngày đã qua: không tự trừ điểm' : `Tự trừ ${fmtPts(rule.points)}`);
export const statusPts = (rules, s) => (rules[s] ? `${fmtPts(rules[s].points)} · ${LABEL[s]}` : '');
// "Ghi nhận vào tuần" switch: effect line under it + whether it can be used (no rule mapped / past day without back-date = greyed)
export const NO_RULE = 'Chưa cài luật — nhờ dev cài';
export function switchState(rule, date, now, canBack) {
  if (entryMode(date, now, canBack) === 'no') return { disabled: true, text: 'Ngày đã qua: chưa ghi vào tuần' };
  return rule ? { disabled: false, text: `${fmtPts(rule.points)} · ${rule.name}` } : { disabled: true, text: NO_RULE };
}
