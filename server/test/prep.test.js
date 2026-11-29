'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { leadBody } = require('../../web/js/prep.js');

const L = (...done) => ['Laptop', 'Sạc', 'Thẻ sinh viên'].map((item, i) => ({ item, qty: '', done: !!done[i] }));

test('chưa tích mục nào: báo số mục, không kể tên', () => {
  assert.equal(leadBody(L()), 'Còn 3 mục cần chuẩn bị.');
});

test('đã tích hai mục: chỉ đếm mục còn thiếu và kể tên (ví dụ của nhóm NoteSpace)', () => {
  assert.equal(leadBody(L(true, true)), 'Còn 1 mục cần chuẩn bị: Thẻ sinh viên.');
});

test('đã tích một mục: còn hai mục, kể tên cả hai', () => {
  assert.equal(leadBody(L(true)), 'Còn 2 mục cần chuẩn bị: Sạc, Thẻ sinh viên.');
});

test('đã tích đủ: báo đã chuẩn bị đủ', () => {
  assert.equal(leadBody(L(true, true, true)), 'Bạn đã chuẩn bị đủ.');
});

test('không có danh sách chuẩn bị: trả null để nơi gọi ghi giờ hẹn', () => {
  assert.equal(leadBody([]), null);
  assert.equal(leadBody(undefined), null);
  assert.equal(leadBody(null), null);
});

test('còn nhiều hơn 3 mục sau khi đã tích vài mục: chỉ báo số, tránh thông báo quá dài', () => {
  const big = ['a', 'b', 'c', 'd', 'e', 'f'].map((item, i) => ({ item, done: i === 0 }));
  assert.equal(leadBody(big), 'Còn 5 mục cần chuẩn bị.');
});

test('buổi lặp sau (fresh) bỏ qua dấu tích vì danh sách sẽ được đặt lại', () => {
  assert.equal(leadBody(L(true, true), { fresh: true }), 'Còn 3 mục cần chuẩn bị.');
  assert.equal(leadBody(L(true, true, true), { fresh: true }), 'Còn 3 mục cần chuẩn bị.');
});

test('mục thiếu tên thì không kể tên bậy, chỉ báo số', () => {
  const odd = [{ item: 'Laptop', done: true }, { item: '  ', done: false }];
  assert.equal(leadBody(odd), 'Còn 1 mục cần chuẩn bị.');
});

test('app.js dùng leadBody ở cả thông báo trong app và lịch nhắc gửi lên máy chủ, không đếm cả danh sách nữa', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'js', 'app.js'), 'utf8');
  assert.equal((src.match(/RemiPrep\.leadBody\(/g) || []).length, 2);
  assert.doesNotMatch(src, /\(t\.checklist\|\|\[\]\)\.length;\s*\n?\s*alertUser/);
  assert.doesNotMatch(src, /n\?n\+' mục cần chuẩn bị/);
});

test('prep.js được nạp trước app.js và có trong bộ nhớ đệm của service worker', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'index.html'), 'utf8');
  assert.ok(html.indexOf('/js/prep.js') > 0 && html.indexOf('/js/prep.js') < html.indexOf('/js/app.js'));
  const sw = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'sw.js'), 'utf8');
  assert.match(sw, /'\/js\/prep\.js'/);
});
