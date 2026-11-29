// Điểm danh: student tiles grouped by tổ. Markers get buttons (tap / long-press 450 ms); viewers get plain tiles.
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { groupTag, emptyState } from '../ui/components.js';
import { SHORT, groupSummary, filterStudents } from './logic.js';
import { reduced } from '../ui/anim.js';

export const ICON = { P: 'excused', K: 'x', T: 'clock' };
const TONE = { P: 'p', K: 'k', T: 't' };
export const markBadge = m => h('span', { class: 'att-st is-' + TONE[m.s] }, icon(ICON[m.s], 16), h('span', null, SHORT[m.s]));

function tile(s, m, marker) {
  const kids = [h('span', { class: 'att-name' }, s.name), m && markBadge(m), m?.n && h('span', { class: 'att-why' }, m.n)];
  const cls = 'att-tile' + (m ? ' is-' + TONE[m.s] : '');
  const label = s.name + (m ? ', ' + SHORT[m.s] + (m.n ? ', ' + m.n : '') : ', có mặt');
  return marker ? h('button', { class: cls + ' pressable', type: 'button', 'data-id': s.id, 'aria-label': label }, kids)
    : h('div', { class: cls, 'aria-label': label, role: 'listitem' }, kids);
}

// tileGrid({marker, onTap(id), onLong(id)}) -> {el, paint(roster, groups, doc, filter, flashId)}
export function tileGrid({ marker, onTap, onLong }) {
  const el = h('div', { class: 'att-groups' });
  let lp = 0, fired = false, x0 = 0, y0 = 0;
  const clear = () => { clearTimeout(lp); lp = 0; };
  if (marker) {
    el.addEventListener('pointerdown', e => {
      const t = e.target.closest('.att-tile'); if (!t || e.button > 0) return;
      fired = false; x0 = e.clientX; y0 = e.clientY; clear();
      lp = setTimeout(() => { lp = 0; fired = true; navigator.vibrate?.(10); onLong(t.dataset.id); }, 450);
    });
    el.addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clear(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => el.addEventListener(k, clear));
    el.addEventListener('contextmenu', e => { if (e.target.closest('.att-tile')) e.preventDefault(); });
    el.addEventListener('click', e => {
      const t = e.target.closest('.att-tile'); if (!t) return;
      if (fired) { fired = false; return; }
      onTap(t.dataset.id);
    });
  }
  function paint(roster, groups, doc, filter, flashId) {
    const shown = new Set(filterStudents(roster, doc, filter).map(s => s.id)), gs = groupSummary(roster, doc);
    const secs = [...groups].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).map(g => {
      const list = roster.filter(s => s.groupId === g.id && shown.has(s.id));
      if (!list.length) return null;
      const c = gs.get(g.id) || { present: 0, total: 0 };
      return h('section', { class: 'att-sec' },
        h('div', { class: 'att-sec-h' }, groupTag(g), h('span', { class: 'muted' }, `${c.present}/${c.total} có mặt`)),
        h('div', { class: 'att-grid', role: marker ? null : 'list' }, list.map(s => tile(s, doc?.marks?.[s.id], marker))));
    }).filter(Boolean);
    if (!secs.length) {
      const any = filter.q || filter.status.length;
      return put(el, emptyState(any ? { icon: 'search', title: 'Không có ai khớp', text: 'Thử bỏ bớt bộ lọc hoặc tìm tên khác.' }
        : doc ? { icon: 'check', title: 'Lớp đủ', text: 'Không ai vắng hay đi trễ.' } : { icon: 'clock', title: 'Chưa điểm danh', text: 'Kết quả sẽ hiện ở đây.' }));
    }
    put(el, secs);
    if (flashId && !reduced()) el.querySelector(`[data-id="${CSS.escape(flashId)}"]`)?.animate(
      [{ transform: 'scale(.94)', opacity: .6 }, { transform: 'scale(1.03)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
  }
  return { el, paint };
}
