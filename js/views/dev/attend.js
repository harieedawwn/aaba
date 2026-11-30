// Dev: Điểm danh → ghi nhận vào tuần (status → rule, config.attendRules) + buổi chiều on/off (config.attendSes). Writes only what changed (merge).
import { h } from '../../ui/dom.js';
import * as store from '../../data/store.js';
import { live } from '../../ui/components.js';
import { field, selectInput, errBox } from '../../ui/form.js';
import { act } from '../../ui/act.js';
import { STATUSES, LABEL } from '../../attend/logic.js';
import { fmtPts } from '../../attend/points.js';

// -> data to merge into config (only the keys that changed), or null
export function attendChanges(c, ar, ses) {
  const cur = Object.fromEntries(STATUSES.map(k => [k, c.attendRules?.[k] || null])), out = {};
  if (STATUSES.some(k => (ar[k] || null) !== cur[k])) out.attendRules = Object.fromEntries(STATUSES.map(k => [k, ar[k] || null]));
  if (ses !== (c.attendSes === 's' ? 's' : 'sc')) out.attendSes = ses;
  return Object.keys(out).length ? out : null;
}
export default function attendDev() {
  const body = h('div', { class: 'stack' });
  const stop = live(body, ['config', 'rules'], ({ config: c, rules }) => {
    const usable = (rules || []).filter(r => r.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
    const sel = Object.fromEntries(STATUSES.map(k => {
      const id = c.attendRules?.[k] || null;
      const opts = [{ value: '', label: 'Không trừ' }, ...usable.map(r => ({ value: r.id, label: `${r.name} (${fmtPts(r.points)})` }))];
      if (id && !usable.some(r => r.id === id)) opts.push({ value: id, label: 'Nội dung đã tắt/xoá (nên đổi)' });
      return [k, selectInput(opts, id || '', { 'aria-label': 'Ghi nhận vào tuần khi ' + LABEL[k] })];
    }));
    const ses = selectInput([{ value: 'sc', label: 'Hai buổi: sáng và chiều' }, { value: 's', label: 'Chỉ buổi sáng' }], c.attendSes === 's' ? 's' : 'sc', { 'aria-label': 'Các buổi điểm danh' });
    const err = errBox(), ok = h('button', { class: 'btn', type: 'submit' }, 'Lưu');
    const form = h('form', { class: 'form', novalidate: true },
      h('div', { class: 'sec-h' }, h('h2', null, 'Điểm danh → ghi nhận vào tuần')),
      h('p', { class: 'muted' }, 'Khi điểm danh một bạn và bật “Ghi nhận vào tuần”, tự ghi điểm theo luật chọn ở đây. Mặc định không trừ.'),
      STATUSES.map(k => field(LABEL[k], sel[k])),
      h('div', { class: 'sec-h' }, h('h2', null, 'Các buổi')), field('Điểm danh theo buổi', ses, 'Chọn “Chỉ buổi sáng” để ẩn buổi chiều.'), err, ok);
    form.addEventListener('submit', ev => {
      ev.preventDefault(); err.hidden = true;
      const data = attendChanges(c, Object.fromEntries(STATUSES.map(k => [k, sel[k].value])), ses.value);
      if (!data) return act(async () => {}, { btn: ok, ok: 'Không có gì thay đổi' });
      act(() => store.saveDoc('config', null, data), { btn: ok, ok: 'Đã lưu' });
    });
    return h('section', { class: 'card' }, form);
  });
  return { el: body, destroy: stop };
}
