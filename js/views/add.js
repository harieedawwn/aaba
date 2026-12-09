// Ghi điểm: one straight flow in a sheet. 1 Tổ -> 2 Học sinh -> 3 Nội dung (+qty) -> 4 Lí do -> 5 Ngày, live summary + submit
// (sticky bottom bar; right column >=1024). Steps never lock order: picking a rule first still works.
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import * as store from '../data/store.js';
import { fmtPts } from '../format.js';
import { dot, pageHeader, live, entryRow, entrySheet, emptyState, weekSrc } from '../ui/components.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { getSession, can, role } from '../session.js';
import { navigate } from '../router.js';
import { act } from '../ui/act.js';
import { doneView } from './add-done.js';
import { dateRow } from './add-date.js';
import { takeDraft } from '../ui/draft.js';
import { confirmSheet } from '../ui/form.js';
import { weekStart, label as wkLabel, dayMonth } from '../weeks.js';
import { summary } from '../add/sum.js';

const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();
let lastGroup = null; // "Ghi tiếp" / next visit keeps the tổ
// stu = 'G' (Cả tổ) | undefined; ids = picked students (multi-select, scoped to tổ g; Sửa keeps exactly one)
const fresh = g => ({ g, stu: undefined, ids: [], cat: '', q: '', sq: '', rule: null, qty: 1, sign: 'neg' });
const STEPS = ['Tổ', 'Học sinh', 'Nội dung', 'Lí do', 'Ngày'];

export default function add() {
  let D = null, sh = null, closing = false, busy = false, attempt = []; // attempt = entry ids reused by retries/double taps (idempotent write)
  const body = h('div', { class: 'stack' });
  const stop = live(body, ['config', 'groups', 'students', 'rules', 'entries'], (S, first) => { // entries = current week
    D = S;
    if (first) queueMicrotask(openFlow);
    const gm = new Map(S.groups.map(g => [g.id, g])), sm = new Map(S.students.map(s => [s.id, s]));
    const mine = S.entries.filter(e => e.by === getSession().uid).sort((a, b) => b.at - a.at).slice(0, 5);
    return [pageHeader('Ghi điểm', { sub: 'Điểm bạn ghi gần đây' }), h('section', { class: 'card' },
      mine.length ? mine.map(e => entryRow(e, { group: gm.get(e.groupId), student: sm.get(e.studentId), onOpen: x => entrySheet(x, { group: gm.get(x.groupId), student: sm.get(x.studentId) }) }))
        : emptyState({ icon: 'plus', title: 'Bạn chưa ghi điểm nào', text: 'Điểm bạn ghi sẽ hiện ở đây.' }))];
  }, { src: { entries: weekSrc } });

  function openFlow() {
    if (closing || sh || !D) return; // view may be destroyed before the microtask runs
    const me = getSession(), rec = role() === 'recorder';
    let st = fresh(rec ? me.groupId : D.groups.some(g => g.id === lastGroup) ? lastGroup : D.groups[0]?.id);
    let ready = false;
    const dr = takeDraft(); let ed = dr?.edit || null;
    if (ed) {
      const r0 = D.rules.find(x => x.id === ed.ruleId && x.active !== false);
      if (!r0) { toast('Nội dung này đã bị tắt hoặc xoá nên không sửa được.'); return navigate('/'); }
      st = { ...fresh(ed.groupId), stu: ed.studentId ? undefined : 'G', ids: ed.studentId ? [ed.studentId] : [], rule: r0, qty: ed.qty, sign: ed.points < 0 ? 'neg' : 'pos' };
    }
    const dUi = can('backdate') ? dateRow({ orig: ed?.at ?? null, preset: dr?.date || null, onChange: () => ready && paintSubmit() }) : null;
    const lab = t => h('div', { class: 'add-lab' }, t), gap = () => h('div', { style: { height: '8px' } });
    // numbered step header; its right side shows the current choice
    const hd = STEPS.map((t, i) => { const v = h('span', { class: 'step-v' }); return { v, el: h('div', { class: 'step-h' }, h('span', { class: 'step-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'step-t' }, t), v) }; });
    const signSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Loại điểm' });
    const gBox = h('div', { class: 'fchips tiles', role: 'group', 'aria-label': 'Tổ' });
    const sIn = h('input', { class: 'input', placeholder: 'Tìm học sinh', 'aria-label': 'Tìm học sinh', oninput: e => { st.sq = e.target.value; paintS(); } });
    const sChips = h('div', { class: 'pick' }), sNote = h('p', { class: 'muted add-skip' }, 'Nội dung này tính cho cả tổ, không cần chọn học sinh.');
    const sClear = h('button', { class: 'link sel-clear', type: 'button', onclick: () => { st.stu = undefined; st.ids = []; paintS(); paintSubmit(); } }, 'Bỏ chọn');
    hd[1].el.append(sClear);
    const sPick = h('div', null, sIn, gap(), sChips);
    const rIn = h('input', { class: 'input', placeholder: 'Tìm nội dung', 'aria-label': 'Tìm nội dung', oninput: e => { st.q = e.target.value; paintR(); } });
    const cats = h('div', { class: 'fchips' }), hotBox = h('div', { class: 'add-hot' }), rList = h('div', { class: 'add-list' });
    const qOut = h('output', null, '1');
    const stepBtn = (d, l) => h('button', { class: 'pressable', type: 'button', 'aria-label': l, onclick: () => { st.qty = Math.min(99, Math.max(1, st.qty + d)); paintQ(); paintSubmit(); } }, icon(d > 0 ? 'plus' : 'minus', 20));
    const qSec = h('div', { class: 'add-qty' }, lab('Số lượng'), h('div', { class: 'stepper' }, stepBtn(-1, 'Giảm'), qOut, stepBtn(1, 'Tăng')));
    const note = h('textarea', { class: 'input textarea add-note', rows: '2', placeholder: 'Lí do cụ thể (không bắt buộc)', 'aria-label': 'Lí do', maxlength: '500', oninput: () => paintSubmit() });
    const today = h('div', { class: 'add-today' }, h('span', null, `Hôm nay · ${dayMonth(Date.now())}`), h('span', { class: 'muted' }, 'Chỉ Ban cán sự đổi được ngày'));
    const submit = h('button', { class: 'btn', type: 'button' }), subHint = h('div', { class: 'hint', hidden: true });
    const sumLine = h('div', { class: 'add-line' }), sumList = h('dl', { class: 'add-sum' });
    const sec = (i, ...kids) => h('section', { class: 'add-sec' }, hd[i].el, ...kids);
    const form = h('div', { class: 'add-flow' },
      h('div', { class: 'add-steps' }, sec(0, gBox), sec(1, sNote, sPick),
        sec(2, signSeg, gap(), hotBox, rIn, gap(), cats, rList, qSec), sec(3, note), sec(4, dUi ? dUi.el : today)),
      h('aside', { class: 'add-submit' }, h('div', { class: 'add-sum-h' }, 'Tóm tắt'), sumList, sumLine, submit, subHint));
    if (dUi) dUi.el.querySelector('.add-lab')?.remove(); // step header already says "Ngày"
    const cont = h('div', null, form);
    if (ed) note.value = ed.note || '';

    function paintG() {
      const cur = st.g, list = rec ? D.groups.filter(g => g.id === me.groupId) : D.groups;
      put(gBox, ...list.map(g => h('button', { class: 'fchip pressable', type: 'button', 'aria-pressed': String(g.id === cur), disabled: rec,
        onclick: () => { if (st.g !== g.id) { st.stu = undefined; st.ids = []; } st.g = g.id; lastGroup = g.id; paintAll(); } }, dot(g.color), g.name)));
    }
    function paintS() {
      const r = st.rule, gs = r?.scope === 'group';
      sPick.hidden = gs; sNote.hidden = !gs;
      const q = norm(st.sq), ss = D.students.filter(s => s.groupId === st.g && norm(s.name).includes(q));
      const on = v => (v === 'G' ? st.stu === 'G' : st.ids.includes(v));
      const tap = v => {
        if (v === 'G') { st.stu = st.stu === 'G' ? undefined : 'G'; st.ids = []; } // Cả tổ is exclusive
        else { st.stu = undefined; st.ids = ed ? [v] : on(v) ? st.ids.filter(x => x !== v) : [...st.ids, v]; }
        paintS(); paintSubmit();
      };
      const pick = (v, label) => h('button', { class: 'fchip pressable', type: 'button', 'aria-pressed': String(on(v)), onclick: () => tap(v) }, label);
      sClear.hidden = gs || !!ed || (!st.ids.length && st.stu !== 'G');
      put(sChips, ...(r?.scope === 'student' ? [] : [pick('G', 'Cả tổ')]), ...ss.map(s => pick(s.id, s.name)),
        ...(ss.length ? [] : [h('p', { class: 'muted' }, st.sq ? 'Không tìm thấy học sinh nào.' : 'Tổ này chưa có học sinh.')]));
    }
    function paintR() {
      const q = norm(st.q), use = {};
      D.entries.forEach(e => { use[e.ruleId] = (use[e.ruleId] || 0) + 1; });
      const all = D.rules.filter(r => r.active !== false).sort((a, b) => a.order - b.order);
      const top = new Set(Object.entries(use).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id));
      const isHot = r => r.hot || top.has(r.id);
      put(cats, ...[['', 'Tất cả'], ...D.config.categories.map(c => [c.id, c.name])].map(([v, l]) => h('button', {
        class: 'fchip pressable', type: 'button', 'aria-pressed': String(st.cat === v), onclick: () => { st.cat = v; paintR(); } }, l)));
      put(signSeg, ...[['neg', 'Trừ điểm'], ['pos', 'Cộng điểm']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(st.sign === v),
        onclick: () => { st.sign = v; if (st.rule && (st.rule.points < 0) !== (v === 'neg')) st.rule = null; paintAll(); } }, l)));
      signSeg.classList.toggle('neg', st.sign === 'neg'); signSeg.classList.toggle('pos', st.sign === 'pos');
      const f = all.filter(r => (r.points < 0) === (st.sign === 'neg') && (!st.cat || r.cat === st.cat) && (!q || norm(r.name).includes(q)));
      const row = r => h('button', { class: 'rule-pick pressable', type: 'button', 'aria-pressed': String(st.rule?.id === r.id), onclick: () => pickRule(r) },
        h('span', { class: 'rule-main' }, h('span', null, r.name)),
        h('span', { class: 'amt ' + (r.points > 0 ? 'pos' : 'neg') }, fmtPts(r.points)));
      const hot = q || st.cat ? [] : f.filter(isHot), rest = q || st.cat ? f.sort((a, b) => isHot(b) - isHot(a)) : f.filter(r => !isHot(r));
      put(hotBox, ...(hot.length ? [lab('Thường dùng'), ...hot.map(row), gap()] : []));
      put(rList, ...(hot.length && rest.length ? [lab('Tất cả nội dung')] : []), ...rest.map(row),
        ...(f.length ? [] : [h('p', { class: 'muted' }, 'Không tìm thấy nội dung nào.')]));
    }
    function pickRule(r) {
      st.rule = st.rule?.id === r.id ? null : r; st.qty = 1;
      if (st.rule?.scope === 'student' && st.stu === 'G') st.stu = undefined;
      paintAll();
    }
    function paintQ() { qSec.hidden = !st.rule?.perUnit; qOut.textContent = st.qty; }
    function paintSubmit() {
      const grp = D.groups.find(g => g.id === st.g), at = dUi?.valid() ? dUi.at(!!ed) : null;
      const s = summary({ rule: st.rule, grp, ids: st.ids.map(id => D.students.find(x => x.id === id)?.name || '?'), all: st.stu === 'G', qty: st.qty, edit: !!ed,
        canRec: !!grp && can('record', { groupId: st.g }), dateOk: !dUi || dUi.valid(), rec, note: note.value.trim(),
        day: dUi && !dUi.valid() ? 'Chưa hợp lệ' : at != null && !(ed && Date.now() - at < 6e5) ? dayMonth(at) : 'Hôm nay' });
      s.steps.forEach(([v, done], i) => { hd[i].v.textContent = v; hd[i].el.classList.toggle('done', done); });
      put(sumList, ...s.steps.flatMap(([v], i) => [h('dt', null, STEPS[i]), h('dd', null, v || '—')]));
      sumLine.textContent = s.line; sumLine.hidden = !s.line;
      submit.textContent = s.btn; submit.disabled = !s.ok; submit.className = 'btn' + (s.ok && s.neg ? ' neg' : '');
      subHint.hidden = !s.hint; subHint.textContent = s.hint;
    }
    const paintAll = () => { paintG(); paintS(); paintR(); paintQ(); paintSubmit(); };

    submit.onclick = () => {
      const r = st.rule, gid = st.g, sids = r.scope === 'group' || st.stu === 'G' ? [null] : ed ? st.ids.slice(0, 1) : st.ids;
      const dt = dUi ? dUi.at(!!ed) : null;
      const ps = sids.map((studentId, i) => ({ id: (attempt[i] ||= store.newEntryId()), groupId: gid, studentId, ruleId: r.id, qty: st.qty, note: note.value, at: dt }));
      const save = async () => {
        if (busy) return; busy = true;
        try { success(ed ? [await store.editEntry(ed.id, ps[0])] : await store.addEntries(ps)); } finally { busy = false; }
      };
      if (dt != null && weekStart(dt) !== weekStart(Date.now())) confirmSheet({ title: 'Ghi vào tuần đã tổng kết?', danger: false, label: ed ? 'Lưu bản sửa' : 'Ghi điểm',
        text: `Điểm sẽ được tính vào tuần ${wkLabel(weekStart(dt))}. Bảng tổng kết của tuần đó sẽ thay đổi.`, onConfirm: save });
      else act(save, { btn: submit });
    };
    const success = es => put(cont, doneView(es, { D, edit: !!ed, onDone: () => sh.close(),
      onAgain: () => { ed = null; attempt = []; dUi?.reset(); st = fresh(st.g); sIn.value = rIn.value = note.value = ''; put(cont, form); paintAll(); } }));
    sh = openSheet({ title: ed ? 'Sửa điểm' : 'Ghi điểm', content: cont, onClose: () => { sh = null; if (!closing) navigate('/'); } });
    sh.el?.classList.add('sheet-add');
    paintAll(); ready = true;
  }
  return { el: h('div', { class: 'view narrow' }, body), destroy: () => { closing = true; stop(); sh?.close(); } };
}
