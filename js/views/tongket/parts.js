// Tổng kết: shared pieces (entry line, expandable ranking row).
import { h } from '../../ui/dom.js';
import { fmtPts, fmtNum, fmtDate, plusMinus } from '../../format.js';
import { WD_SHORT, dowOf } from '../../weeks.js';
import { chip, entrySheet } from '../../ui/components.js';
import { icon } from '../../ui/icons.js';
import { ruleBreakdown } from './insights.js';
import { studentNet } from '../../scoring.js';
import { can } from '../../session.js';

const sign = n => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
// ctx: {gm, sm, readOnly}
export function entryLine(e, ctx) {
  const who = e.studentId ? ctx.sm.get(e.studentId)?.name || 'Học sinh đã xoá' : 'Cả tổ';
  const sub = [who, e.qty > 1 ? `${e.qty} × ${fmtPts(e.unit)}` : '', `báo: ${e.byName}`].filter(Boolean).join(' · ');
  const open = () => entrySheet(e, { group: ctx.gm.get(e.groupId), student: ctx.sm.get(e.studentId), readOnly: ctx.readOnly });
  return h('div', { class: 'tk-e pressable' + (e.status === 'void' ? ' is-void' : ''), role: 'button', tabindex: '0', onclick: open,
    onkeydown: ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } } },
  h('span', { class: 'tk-d' }, WD_SHORT[dowOf(e.at)], h('br'), fmtDate(e.at)),
  h('div', { class: 'tk-m' },
    h('div', { class: 'tk-n' }, e.ruleName, ' ', e.status === 'pending' && chip('chờ xác nhận', 'warn'), ...(ctx.tags?.(e) || [])),
    h('div', { class: 'muted tk-s' }, sub)),
  h('span', { class: 'amt ' + sign(e.points) }, fmtPts(e.points)));
}

// One ranking row that expands in place: rule breakdown, members, then every line (tap = entrySheet).
// r: ranked row {group,total,plus,minus,rank}; rt = "1" | "=2"; entries = all entries of the week
export function rankRow(r, rt, entries, students, ctx) {
  const g = r.group, mine = entries.filter(e => e.groupId === g.id).sort((a, b) => a.at - b.at);
  const live = mine.filter(e => e.status !== 'void'), voided = mine.filter(e => e.status === 'void');
  const pend = live.filter(e => e.status === 'pending').length, rules = ruleBreakdown(g.id, entries);
  const net = studentNet(entries);
  const members = students.filter(s => s.groupId === g.id).map(s => [s, net.get(s.id) || 0]).sort((a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name, 'vi'));
  const sub = [r.plus || r.minus ? plusMinus(r) : '', pend ? `${pend} chờ xác nhận` : ''].filter(Boolean).join(' · ');
  return h('details', { class: `tk-x g-${g.color}` },
    h('summary', { class: 'lb-row pressable', 'aria-label': `Hạng ${rt}, ${g.name}, ${fmtNum(r.total)} điểm` },
      h('span', { class: 'rank' }, rt),
      h('span', { class: 'tile' }, ((g.name || '?').match(/\d+/) || [(g.name || '?')[0]])[0]),
      h('div', { class: 'lb-id' }, h('div', { class: 'lb-name-row' }, h('span', { class: 'lb-name' }, g.name)), sub && h('div', { class: 'lb-sub' }, sub)),
      h('div', { class: 'lb-score' }, h('span', { class: 'lb-total' }, fmtNum(r.total))),
      icon('chevron', 18)),
    h('div', { class: 'tk-body card' },
      h('div', { class: 'tk-h' }, 'Theo nội dung'),
      rules.length ? rules.map(x => h('div', { class: 'tk-mem' }, h('span', { class: 'tk-rn' }, x.name, h('span', { class: 'muted' }, ` · ${x.times} lần`)), h('b', { class: 'amt ' + sign(x.points) }, fmtPts(x.points))))
        : h('p', { class: 'muted' }, pend ? 'Chỉ có điểm đang chờ xác nhận.' : 'Không có điểm nào trong tuần.'),
      h('div', { class: 'tk-h' }, 'Thành viên'),
      members.length ? members.map(([s, p]) => h('div', { class: 'tk-mem' }, h('span', { class: 'tk-rn' }, s.name), h('span', { class: 'amt ' + sign(p) }, p ? fmtPts(p) : '0'))) : h('p', { class: 'muted' }, 'Tổ chưa có học sinh.'),
      ctx.jump && h('button', { class: 'btn btn-ghost tk-jump', type: 'button', onclick: () => ctx.jump(g.id) }, 'Xem trong Bảng cả lớp'),
      live.length > 0 && h('details', { class: 'tk-void' }, h('summary', { class: 'muted' }, `Từng dòng (${live.length})`), live.map(e => entryLine(e, ctx))),
      voided.length > 0 && can('purge', { entry: { status: 'void' } }) && h('details', { class: 'tk-void' }, h('summary', { class: 'muted' }, `Đã thu hồi (${voided.length})`),
        voided.map(e => h('div', { class: 'tk-vr' }, entryLine(e, ctx), h('div', { class: 'muted tk-s tk-why' }, `Lý do: ${e.voidReason || '—'}`))),
        ctx.voidExtra?.(voided))));
}
