// Điểm danh · tab Hôm nay: summary (sticky), search + filters, tiles by tổ, mark-mode bar (markers). Optimistic per-student writes.
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import * as store from '../data/store.js';
import { toast } from '../ui/toast.js';
import { errMsg, saved } from '../ui/act.js';
import { copyText } from '../ui/form.js';
import { fmtTime } from '../format.js';
import { can, role } from '../session.js';
import { STATUSES, LABEL, SHORT, summary, reportText, editable, today, shortDay, EDIT_DAYS } from './logic.js';
import { tileGrid, ICON } from './grid.js';
import { openQuick } from './quick.js';
import { applyMark, ruleMap, switchState } from './points.js';
import { SES_LOW } from './ses.js';
import { switchRow, sesTitle } from './sesui.js';

const MODES = [['one', 'Từng bạn'], ['P', LABEL.P], ['K', LABEL.K], ['T', LABEL.T]];
const TONE = { P: 'p', K: 'k', T: 't' };
// dayView(ctx): ctx = {S (config, groups, roster), date, ses} -> {el, setData(), setView(date, ses), destroy()}
export function dayView(ctx) {
  const st = { doc: undefined, denied: false, opt: new Map(), known: new Map(), mode: 'one', status: [], q: '', onlyMarked: null, flash: null, keep: new Set() };
  const swr = switchRow({ label: 'Ghi nhận vào tuần' });   // brush mode: applied to each tap (default ON)
  const marker = () => can('attend') && editable(ctx.date, today(), role() === 'dev');
  const sum = h('div', { class: 'att-sum' }), acts = h('div', { class: 'att-acts' }), note = h('div', { class: 'att-notebox' }), bar = h('div', { class: 'att-bar', hidden: true });
  const search = h('input', { class: 'input att-search', type: 'search', placeholder: 'Tìm tên…', 'aria-label': 'Tìm tên', autocomplete: 'off',
    oninput: e => { st.q = e.target.value; paintGrid(); }, onkeydown: e => { if (e.key === 'Escape') { search.value = st.q = ''; paintGrid(); } } });
  const only = h('button', { class: 'fchip pressable', type: 'button', onclick: () => { st.onlyMarked = !onlyOn(); st.keep.clear(); paintGrid(); } }, 'Chỉ hiện vắng/trễ');
  let grid = null, gridFor = null;
  const el = h('div', { class: 'att-day' }, sum, acts, note, h('div', { class: 'att-tools' }, search, only), h('div', { class: 'att-gridbox' }), bar);
  const onlyOn = () => (st.onlyMarked == null ? !marker() : st.onlyMarked);
  // effective doc = snapshot + optimistic overrides
  const eff = () => {
    if (!st.opt.size) return st.doc;
    const marks = { ...(st.doc?.marks || {}) };
    for (const [id, m] of st.opt) m ? (marks[id] = m) : delete marks[id];
    return { ...(st.doc || { date: ctx.date }), marks };
  };
  const curMark = id => eff()?.marks?.[id] || null;
  const who = id => ctx.S.roster.find(s => s.id === id);

  const rm = () => ruleMap(ctx.S.config, ctx.S.rules);
  const deps = { newId: store.newEntryId, addEntry: store.addEntry, voidEntry: store.voidEntry, attendSet: store.attendSet, canVoid: () => can('void', { entry: {} }), canBack: () => can('backdate') };
  // apply: mark + (mapped status) points entry in ONE act. `known` = last written mark per student (carries `e` before the snapshot arrives).
  async function apply(id, mark, { undo = false, dead = [], deduct = true } = {}) {
    let prev = curMark(id); const s = who(id), kn = st.known.get(id);
    if (prev && !prev.e && kn && kn.s === prev.s && kn.e) prev = { ...prev, e: kn.e };
    if (!s || (!prev && !mark) || (prev && mark && prev.s === mark.s && (prev.n || '') === (mark.n || ''))) return;
    st.opt.set(id, mark); st.flash = id; st.keep.add(id); paint();
    let r;
    try { r = await applyMark(deps, { date: ctx.date, ses: ctx.ses, now: today(), student: s, prev, next: mark, rule: mark ? rm()[mark.s] : null, deduct, dead }); }
    catch (e) { toast(errMsg(e)); st.opt.delete(id); paint(); return; }
    st.known.set(id, r.mark); st.opt.delete(id);
    if (st.doc !== undefined) paint();
    const extra = r.notes.length ? ' · ' + r.notes.join(' · ') : '';
    const tk = 'att:' + id;     // one toast per student: a new change replaces the previous one
    if (undo) return toast(saved('Đã hoàn tác' + extra), { key: 'att:' + id });
    toast(saved(`${s.name}: ${mark ? LABEL[mark.s] + (mark.n ? ' · ' + mark.n : '') : 'có mặt'}${extra}`), { action: { label: 'Hoàn tác', onClick: () => apply(id, prev, { undo: true, dead: r.voided ? [r.voided] : [] }) }, key: tk });
  }
  function tap(id) {
    if (st.mode === 'one') return long(id);
    const m = curMark(id);
    apply(id, m?.s === st.mode ? null : { s: st.mode }, { deduct: swr.on });
  }
  function long(id) {
    const s = who(id); if (!s) return;
    openQuick({ student: s, group: ctx.S.groups.find(g => g.id === s.groupId), mark: curMark(id), date: ctx.date, ses: ctx.ses, doc: eff(), rules: rm(), canBack: can('backdate'), onPick: (m, o) => apply(id, m, o) });
  }
  async function classFull(btn) {
    btn.disabled = true;
    try { await store.attendDone(ctx.date, ctx.ses); } catch (e) { btn.disabled = false; return toast(errMsg(e)); }
    const n = ctx.S.roster.length;
    // no Hoàn tác: undoing needs deleting the day's doc, which firestore.rules allow only for dev (see P02 log)
    toast(saved(`Đã ghi: lớp đủ ${n}/${n} · ${SES_LOW[ctx.ses]}`));
  }
  const report = () => reportText({ className: ctx.S.config.className, date: ctx.date, ses: ctx.ses, students: ctx.S.roster, doc: eff() });

  function paintSum() {
    const d = eff(), s = summary(ctx.S.roster, d), mk = marker();
    const chips = STATUSES.filter(k => mk || s[k]).map(k => h('button', { class: `fchip att-chip is-${TONE[k]} pressable`, type: 'button', 'aria-pressed': String(st.status.includes(k)),
      onclick: () => { st.status = st.status.includes(k) ? st.status.filter(x => x !== k) : [...st.status, k]; st.keep.clear(); paint(); } }, icon(ICON[k], 16), `${SHORT[k]} ${s[k]}`));
    const t = d?.at ? fmtTime(d.at).replace(/^0/, '') : '';
    put(acts,
      mk && !d && h('button', { class: 'btn btn-accent pressable', type: 'button', onclick: e => classFull(e.currentTarget) }, icon('check', 20), 'Lớp đủ'),
      h('button', { class: 'btn btn-ghost pressable', type: 'button', onclick: () => copyText(report(), 'Đã sao chép báo cáo') }, icon('copy', 20), 'Sao chép báo cáo'),
      navigator.share && h('button', { class: 'btn btn-ghost pressable', type: 'button', onclick: () => navigator.share({ text: report() }).catch(() => {}) }, 'Chia sẻ'));
    sum.className = 'att-sum is-' + ctx.ses;
    put(sum, sesTitle(ctx.date, ctx.ses), d ? h('div', { class: 'att-big' }, h('b', null, `${s.present}/${s.total}`), ' có mặt') : h('div', { class: 'att-big is-none' }, h('b', null, 'Chưa điểm danh'), ` · sĩ số ${s.total}`),
      chips.length ? h('div', { class: 'fchips wrap att-chips' }, chips) : null,
      h('div', { class: 'att-status' + (d ? '' : ' warn') }, d ? ['Đã điểm danh', t && ' · ' + t, d.byName && ' · ' + d.byName] : (marker() ? 'Chạm bạn vắng/trễ, hoặc bấm “Lớp đủ”.' : 'Ban cán sự chưa điểm danh buổi này.')));
  }
  function paintBar() {
    bar.hidden = !marker();
    if (bar.hidden) return;
    if (st.mode !== 'one') swr.set(switchState(rm()[st.mode], ctx.date, today(), can('backdate')));
    put(bar, h('div', { class: 'seg att-seg', role: 'group', 'aria-label': 'Cách điểm danh' }, MODES.map(([k, l]) => h('button', { type: 'button', class: k === 'one' ? '' : 'is-' + TONE[k],
      'aria-pressed': String(st.mode === k), onclick: () => { st.mode = k; paintBar(); } }, l))),
    h('p', { class: 'att-hint muted' }, st.mode === 'one' ? 'Chạm một bạn để chọn trạng thái.' : `Chạm để đánh dấu “${LABEL[st.mode]}”, chạm lại để bỏ. Giữ lâu để mở chi tiết.`),
    st.mode !== 'one' && swr.el);
  }
  function paintGrid() {
    const mk = marker();
    if (!grid || gridFor !== mk) { grid = tileGrid({ marker: mk, onTap: tap, onLong: long }); gridFor = mk; put(el.querySelector('.att-gridbox'), grid.el); }
    only.setAttribute('aria-pressed', String(onlyOn()));
    grid.paint(ctx.S.roster, ctx.S.groups, eff(), { status: st.status, onlyMarked: onlyOn(), q: st.q, keep: st.keep }, st.flash);
    st.flash = null;
  }
  function paint() {
    if (st.denied) {
      put(sum); put(acts); bar.hidden = true; grid = null;
      return put(el.querySelector('.att-gridbox'), h('div', { class: 'card att-denied' }, h('b', null, 'Chưa mở được Điểm danh'),
        h('p', { class: 'muted' }, can('dev') ? 'Cần publish lại firestore.rules (khối attendance).' : 'Tính năng này đang được bật. Hãy thử lại sau.')));
    }
    if (st.doc === undefined) return;
    const past = marker() && ctx.date !== today();
    put(note, can('attend') && !marker() ? h('p', { class: 'muted att-ro' }, `Chỉ sửa được trong ${EDIT_DAYS} ngày gần nhất (${shortDay(ctx.date)} chỉ xem).`)
      : past ? h('p', { class: 'att-past' }, icon('history', 18), `Đang sửa ngày đã qua: ${shortDay(ctx.date)}. Mọi thay đổi được lưu ngay.`) : null);
    el.classList.toggle('has-bar', marker());
    el.classList.toggle('is-c', ctx.ses === 'c');
    paintSum(); paintBar(); paintGrid();
  }
  let stop = null;
  function watch() {
    stop?.(); st.doc = undefined; st.denied = false; st.opt.clear(); st.known.clear();
    put(sum, h('div', { class: 'card skeleton', 'aria-hidden': 'true' }));
    stop = store.attendWatch(ctx.date, ctx.ses, d => { st.doc = d; st.denied = false; paint(); }, { onDenied: () => { st.denied = true; paint(); } });
  }
  watch();
  return { el, setData: paint, setView: (date, ses) => { ctx.date = date; ctx.ses = ses; st.status = []; st.keep.clear(); watch(); }, destroy: () => stop?.() };
}
