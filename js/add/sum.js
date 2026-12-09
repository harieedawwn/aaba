// Ghi điểm: pure summary of the current choice -> step values, submit label, hint. No DOM.
import { fmtPts, fmtNum } from '../format.js';

const names = ns => (ns.length <= 2 ? ns.join(', ') : `${ns[0]} và ${ns.length - 1} bạn khác`);

// x: { rule, grp:{name}|null, ids:[names of picked students], all (Cả tổ), qty, edit, canRec, dateOk, rec, note, day }
export function summary(x) {
  const r = x.rule, n = x.ids.length, gs = r?.scope === 'group';
  const stuOk = !!r && (gs || n > 0 || (r.scope !== 'student' && x.all));
  const many = !x.edit && !gs && !x.all && n > 1;
  const pts = r ? r.points * x.qty : 0;
  const stu = gs ? 'Cả tổ (theo nội dung)' : x.all ? 'Cả tổ' : n ? names(x.ids) : '';
  const steps = [
    [x.grp?.name || '', !!x.grp],
    [stu, gs || x.all || n > 0],
    [r ? `${r.name} ${fmtPts(pts)}` : '', !!r],
    [x.note ? 'Đã ghi' : 'Không bắt buộc', !!x.note],
    [x.day || 'Hôm nay', x.dateOk],
  ];
  let ok = false, btn;
  if (!r) btn = 'Chọn nội dung';
  else if (!x.grp) btn = 'Chọn tổ';
  else if (!x.canRec) btn = 'Bạn không được ghi cho tổ này';
  else if (!stuOk) btn = r.scope === 'student' ? 'Chọn học sinh' : 'Chọn học sinh hoặc Cả tổ';
  else if (!x.dateOk) btn = 'Chọn ngày hợp lệ';
  else {
    ok = true;
    btn = x.edit ? 'Lưu bản sửa' : many ? `Ghi ${fmtPts(pts)} cho ${n} bạn`
      : pts < 0 ? `Trừ ${fmtNum(-pts)} điểm của ${x.grp.name}` : `Cộng ${fmtNum(pts)} điểm cho ${x.grp.name}`;
  }
  const hint = [ok && many ? `${fmtPts(pts)} điểm mỗi bạn, tổng ${fmtPts(pts * n)}, ${x.grp.name}.` : '',
    ok && x.rec && pts > 0 ? 'Điểm cộng sẽ chờ giáo viên xác nhận.' : ''].filter(Boolean).join(' ');
  const line = [x.grp?.name, stu, r?.name].filter(Boolean).join(' · ');
  return { ok, btn, hint, many, steps, line, neg: pts < 0 };
}
