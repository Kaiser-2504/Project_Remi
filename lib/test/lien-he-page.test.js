'use strict';
/** Trang /lien-he: ghi chú mục đích thu thập email nằm cạnh ô email, và các hành vi cũ của form vẫn còn. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'lien-he', 'page.js'), 'utf8');
const emailField = SRC.slice(SRC.indexOf('htmlFor="c-email"'), SRC.indexOf('htmlFor="c-topic"'));

test('có ghi chú mục đích dùng email ngay trong nhóm trường email', () => {
  assert.match(emailField, /id="c-email-note"/);
  assert.match(emailField, /Email của bạn được lưu cùng lời nhắn để nhóm có thể trả lời/);
  assert.match(emailField, /không viết mật khẩu hay thông tin nhạy cảm/);
});

test('ô email trỏ tới ghi chú bằng aria-describedby, giữ liên kết tới vùng báo lỗi', () => {
  const m = emailField.match(/id="c-email"[^>]*aria-describedby="([^"]+)"/);
  assert.ok(m, 'thiếu aria-describedby');
  const ids = m[1].split(/\s+/);
  assert.ok(ids.includes('c-email-note'));
  assert.ok(ids.includes('e-email'), 'vùng báo lỗi phải còn gắn với ô email');
});

test('hành vi cũ của form được giữ: vùng báo lỗi role=alert và trạng thái role=status', () => {
  assert.match(SRC, /id="e-email" role="alert"/);
  assert.match(SRC, /id="c-status" role="status" aria-live="polite"/);
  assert.match(SRC, /type="email" autoComplete="email" maxLength=\{200\} required/);
});
