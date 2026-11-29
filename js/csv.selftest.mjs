import { toCsv } from './csv.js';
import assert from 'node:assert/strict';
const c = toCsv([['Tổ', 'Điểm'], ['Nguyễn "Đạt", Ư\nx', 5], ['=SUM(A1)', -3], ['-x', null]]);
assert.ok(c.startsWith('﻿Tổ,Điểm\r\n'));
assert.ok(c.includes('"Nguyễn ""Đạt"", Ư\nx",5'));
assert.ok(c.includes("'=SUM(A1),-3") && c.includes("'-x,"));
console.log('csv ok');
