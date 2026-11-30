// Điểm danh · UI bits for buổi (sáng/chiều) and "Ghi nhận vào tuần": the big buổi switch, a real on/off switch, the buổi title.
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { SES, SES_LABEL, SES_LONG, SES_ICON } from './ses.js';
import { shortDay } from './logic.js';

// sesSwitch({onPick(ses)}) -> {el, paint(ses, list)}: ☀ Sáng | 🌇 Chiều (inline SVG), the active side filled with its buổi colour; hidden with 1 buổi.
export function sesSwitch({ onPick }) {
  const el = h('div', { class: 'att-ses', role: 'group', 'aria-label': 'Buổi' });
  return { el, paint(ses, list) {
    el.hidden = list.length < 2;
    put(el, SES.filter(k => list.includes(k)).map(k => h('button', { type: 'button', class: `att-ses-b is-${k} pressable`, 'aria-pressed': String(ses === k), onclick: () => onPick(k) },
      icon(SES_ICON[k], 24), h('span', null, SES_LABEL[k]))));
  } };
}
// switchRow({label, onchange}) -> {el, set({on, disabled, text})}: role="switch" (≥44px) + the effect/explanation under it
export function switchRow({ label, onchange }) {
  let on = true, base = '', dis = false;
  const show = () => { txt.textContent = !on && !dis ? 'Không ghi vào tuần' : base; txt.hidden = !txt.textContent; };
  const txt = h('p', { class: 'att-sw-t muted' });
  const b = h('button', { type: 'button', class: 'att-sw pressable', role: 'switch', 'aria-checked': 'true',
    onclick: () => { if (b.disabled) return; on = !on; b.setAttribute('aria-checked', String(on)); show(); onchange?.(on); } },
  h('span', { class: 'att-sw-l' }, label), h('span', { class: 'att-sw-k', 'aria-hidden': 'true' }, h('i')));
  const el = h('div', { class: 'att-swrow' }, b, txt);
  return { el, get on() { return on && !b.disabled; }, set({ disabled = false, text = '' }) { dis = disabled; base = text; b.disabled = disabled; el.classList.toggle('is-off', disabled); show(); } };
}
// "Buổi chiều · T2 30/11" title line of the summary card
export const sesTitle = (date, ses) => h('div', { class: 'att-sum-t' }, icon(SES_ICON[ses], 20), h('b', null, `${SES_LONG[ses]} · ${shortDay(date)}`));
