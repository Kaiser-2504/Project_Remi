'use strict';
/** Trang chính (web/index.html) có liên kết tới Giới thiệu và Liên hệ (mục 2a: các trang nối với nhau). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8');

test('trang chính có chân trang liên kết tới /gioi-thieu và /lien-he', () => {
  const html = read('web', 'index.html');
  const m = html.match(/<footer class="sitefoot"[^>]*>([\s\S]*?)<\/footer>/);
  assert.ok(m, 'thiếu chân trang liên kết');
  assert.match(m[1], /<a href="\/gioi-thieu">Giới thiệu<\/a>/);
  assert.match(m[1], /<a href="\/lien-he">Liên hệ<\/a>/);
});

test('hai đường dẫn đó có trang Next.js thật', () => {
  assert.ok(fs.existsSync(path.join(__dirname, '..', '..', 'app', 'gioi-thieu', 'page.js')));
  assert.ok(fs.existsSync(path.join(__dirname, '..', '..', 'app', 'lien-he', 'page.js')));
});

test('chân trang có kiểu riêng, vùng chạm tối thiểu 44px và xếp cuối ở cả hai bố cục', () => {
  const css = read('web', 'css', 'app.css');
  assert.match(css, /\.sitefoot\{order:20;/);
  assert.match(css, /\.sitefoot a\{[^}]*min-height:44px/);
  assert.match(css, /\.sitefoot\{grid-column:1\/-1;grid-row:3;/);
});

test('service worker nâng phiên bản bộ nhớ đệm khi đổi trang chính và CSS', () => {
  assert.match(read('web', 'sw.js'), /const CACHE = 'remi-v9'/);
});
