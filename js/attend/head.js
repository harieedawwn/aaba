// Điểm danh date switcher: ‹ T2 30/11 · Hôm nay › ; the label opens a 2-week strip of day pills (dot: chưa / đủ / có vắng-trễ).
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import * as store from '../data/store.js';
import { shortDay, stepDay, today, stripDays, dayState, classDayOn } from './logic.js';
import { sesOf, sesList, SES_LOW } from './ses.js';

const DOT = { none: 'chưa điểm danh', full: 'đủ', gap: 'có vắng/trễ' };
// dateNav({onDate(iso), ids(), config()}) -> {el, set(iso)}; each pill carries one dot per buổi offered (sáng · chiều)
export function dateNav({ onDate, ids, config = () => null }) {
  let date = null, open = false;
  const prev = h('button', { class: 'icon-btn pressable', type: 'button', 'aria-label': 'Ngày trước', onclick: () => onDate(stepDay(date, -1)) }, icon('chevron-left', 22));
  const next = h('button', { class: 'icon-btn pressable', type: 'button', 'aria-label': 'Ngày sau', onclick: () => onDate(stepDay(date, 1)) }, icon('chevron', 22));
  const lab = h('button', { class: 'att-date pressable', type: 'button', 'aria-expanded': 'false', onclick: () => { open = !open; paintStrip(); } });
  const strip = h('div', { class: 'att-strip', hidden: true });
  // far-past jump (sửa dữ liệu cũ): native date picker, capped at today
  const pick = h('input', { type: 'date', class: 'att-pick', 'aria-label': 'Chọn ngày khác',
    onchange: e => { const v = e.target.value; if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v <= today()) { open = false; onDate(v); } } });
  const more = h('label', { class: 'att-more pressable' }, icon('today', 18), h('span', null, 'Chọn ngày khác'), pick);
  const el = h('div', { class: 'att-dnav' }, h('div', { class: 'att-dnav-row' }, prev, lab, next), strip);
  async function paintStrip() {
    lab.setAttribute('aria-expanded', String(open));
    strip.hidden = !open;
    if (!open) return;
    const days = stripDays(date), now = today();
    const pills = (docs = []) => put(strip, days.map(d => {
      const list = sesList(config()), fut = d > now, [wd, dm] = shortDay(d).split(' ');
      const sts = list.map(k => [k, fut ? 'future' : dayState(docs.find(x => x.date === d && sesOf(x) === k), ids())]);
      return h('button', { class: 'att-pill pressable' + (fut ? ' is-future' : ''), type: 'button', disabled: fut, 'aria-current': d === date ? 'date' : null,
        'aria-label': shortDay(d) + (fut ? '' : ', ' + sts.map(([k, st]) => `${SES_LOW[k]} ${DOT[st]}`).join(', ')), onclick: () => { open = false; onDate(d); } },
        h('span', { class: 'wd' }, wd), h('span', { class: 'dm' }, dm), h('span', { class: 'dots', 'aria-hidden': 'true' }, sts.map(([k, st]) => h('i', { class: `is-${st} ses-${k}` }))));
    }));
    pills(); strip.append(more);
    try { const docs = await store.attendRange(days[0], days[days.length - 1] > now ? now : days[days.length - 1]); if (open) { pills(docs); strip.append(more); } } catch {}
  }
  function set(iso) {
    date = iso;
    const now = today();
    pick.max = now; pick.value = iso;
    put(lab, shortDay(iso), iso === now && ' · Hôm nay', icon('chevron', 16, 'att-caret'));
    next.disabled = stepDay(iso, 1) > now;
    prev.disabled = false;
    if (open) paintStrip();
  }
  return { el, set, latest: () => classDayOn(today()) };
}
