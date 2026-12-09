// Tổng kết · Tuần: ranking (rows expand in place) + 3 insight cards.
import { h } from '../../ui/dom.js';
import { fmtNum, fmtPts } from '../../format.js';
import { rankGroups } from '../../scoring.js';
import { emptyState } from '../../ui/components.js';
import { rankRow } from './parts.js';
import { rankTexts, insights } from './insights.js';
import { tags } from './tags.js';
import { classBlock } from './classtable.js';
import * as W from '../../weeks.js';

const names = (list, more) => list.slice(0, 2).join(', ') + (list.length > 2 ? ` và ${list.length - 2} ${more} khác` : '');
const card = (label, value, sub, cls = '') => h('div', { class: 'card tk-in ' + cls }, h('div', { class: 'tk-in-l' }, label), h('div', { class: 'tk-in-v' }, value), sub && h('div', { class: 'tk-in-s muted' }, sub));

// prev = entries of the week before (null = unknown)
function insightCards({ entries, prev, M, gm, sm }) {
  const I = insights({ groups: M.groups, entries, prev, config: M.config });
  const gn = id => gm.get(id)?.name || 'Tổ đã xoá';
  const a = I.improved;
  const c1 = !a ? card('Tiến bộ nhất', '—', prev ? 'Chưa có tổ nào' : 'Không tải được tuần trước')
    : card('Tiến bộ nhất', names(a.groups.map(g => g.name), 'tổ'), a.delta ? `${a.delta > 0 ? '↑' : '↓'} ${fmtNum(Math.abs(a.delta))} so với tuần trước` : 'Bằng tuần trước', a.delta > 0 ? 'is-pos' : a.delta < 0 ? 'is-neg' : '');
  const t = I.topStudent, st = t && t.ids.map(id => sm.get(id)).filter(Boolean);
  const c2 = !t ? card('Được cộng nhiều nhất', '—', 'Chưa có bạn nào được cộng')
    : card('Được cộng nhiều nhất', names(t.ids.map(id => sm.get(id)?.name || 'Học sinh đã xoá'), 'bạn'),
      [fmtPts(t.points), st.length === 1 && st[0].groupId ? gn(st[0].groupId) : ''].filter(Boolean).join(' · '), 'is-pos');
  const r = I.topRule;
  const c3 = !r ? card('Lỗi hay gặp nhất', '—', 'Chưa có lỗi nào')
    : card('Lỗi hay gặp nhất', r.name, `${r.times} lần · ` + r.groups.slice(0, 3).map(([g, n]) => `${gn(g)} (${n})`).join(', ') + (r.groups.length > 3 ? '…' : ''), 'is-neg');
  return h('section', { class: 'tk-ins', 'aria-label': 'Nổi bật' }, c1, c2, c3);
}

export function renderWeek({ start, entries, prev, truncated, M, isCurrent, readOnly, extra }) {
  const ranked = rankGroups(M.groups, entries, M.config), rt = rankTexts(ranked);
  const ctx = { gm: new Map(M.groups.map(g => [g.id, g])), sm: new Map(M.students.map(s => [s.id, s])), readOnly, tags, voidExtra: extra?.voidExtra };
  const out = [], cls = { jump: null };
  ctx.jump = gid => cls.jump?.(gid);
  if (truncated) out.push(h('div', { class: 'note' }, 'Chỉ hiển thị 1000 điểm đầu tiên của tuần.'));
  if (isCurrent) out.push(h('div', { class: 'note' }, 'Tuần đang diễn ra, điểm có thể còn thay đổi.'));
  out.push(h('section', { class: 'lb tk-lb', 'aria-label': 'Xếp hạng (bấm để xem chi tiết)' }, ranked.map(r => rankRow(r, rt.get(r.group.id), entries, M.students, ctx))));
  if (!entries.length) out.push(emptyState({ icon: 'history', title: 'Tuần này chưa có điểm nào' }));
  else out.push(insightCards({ entries, prev, M, gm: ctx.gm, sm: ctx.sm }));
  if (entries.length || M.students.length) { const cb = classBlock({ entries, M, ctx, weekKey: W.weekKey(start) }); cls.jump = cb.jump; out.push(cb.el); }
  if (extra?.top) out.push(extra.top);
  return out;
}
