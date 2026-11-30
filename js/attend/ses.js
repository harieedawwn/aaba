// Điểm danh · buổi sáng / buổi chiều (pure, no DOM). Spec: docs/spec/attendance.md "Buổi sáng / buổi chiều".
// Sáng = doc id 'YYYY-MM-DD' with NO `ses` field (every doc written before 0.7). Chiều = id 'YYYY-MM-DD-c' + ses:'c'. `date` is always the plain day.
import { OFF, DAY } from '../weeks.js';

export const SES = ['s', 'c'];
export const SES_LABEL = { s: 'Sáng', c: 'Chiều' };
export const SES_LONG = { s: 'Buổi sáng', c: 'Buổi chiều' };
export const SES_LOW = { s: 'sáng', c: 'chiều' };
export const SES_ICON = { s: 'sun', c: 'sunset' };
export const CHIEU_FROM = 12;                                   // VN hour: < 12 sáng, ≥ 12 chiều
export const docId = (date, ses) => (ses === 'c' ? date + '-c' : date);
export const parseId = id => { const m = /^(\d{4}-\d{2}-\d{2})(-c)?$/.exec(String(id || '')); return m ? { date: m[1], ses: m[2] ? 'c' : 's' } : null; };
export const sesOf = doc => (doc && doc.ses === 'c' ? 'c' : 's');   // missing/unknown ses = sáng
// buổi for a point in time, by VN clock (fixed UTC+7), never the device timezone
export const sesNow = (now = Date.now()) => (Math.floor((((now + OFF) % DAY) + DAY) % DAY / 36e5) >= CHIEU_FROM ? 'c' : 's');
// config.attendSes: 'sc' (default, both buổi) | 's' (only sáng). Returns the buổi the page offers.
export const sesList = config => (config?.attendSes === 's' ? ['s'] : ['s', 'c']);
export const sesPick = (config, ses) => (sesList(config).includes(ses) ? ses : 's');
export const sesRoute = ses => (ses === 'c' ? '/c' : '');
