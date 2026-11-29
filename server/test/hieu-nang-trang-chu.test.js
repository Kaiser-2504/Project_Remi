'use strict';
/** Trang chính nạp nhanh hơn (mục 4a): không chặn hiển thị bằng phông/CSS phụ, không dịch bố cục khi JS chạy. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'index.html'), 'utf8');
const head = html.slice(0, html.indexOf('</head>'));
const links = head.replace(/<noscript>[\s\S]*?<\/noscript>/g, '').match(/<link\b[^>]*>/g) || [];

test('phông Google không phải stylesheet chặn hiển thị, nạp bằng preload rồi script đổi rel', () => {
  const font = links.filter((l) => l.includes('fonts.googleapis.com/css2'));
  assert.equal(font.length, 1);
  assert.match(font[0], /rel="preload"/);
  assert.match(font[0], /as="style"/);
  assert.match(font[0], /data-async-css/);
});

test('CSS của tab Lịch nạp không chặn, app.css vẫn chặn để không lóe trang chưa có kiểu', () => {
  const cal = links.find((l) => l.includes('/css/cal-ui.css'));
  assert.match(cal, /media="print"/);
  assert.match(cal, /data-async-css/);
  const app = links.find((l) => l.includes('/css/app.css'));
  assert.match(app, /rel="stylesheet"/);
  assert.doesNotMatch(app, /media=/);
});

test('không dùng handler nội tuyến trong head vì CSP chỉ cho script-src self', () => {
  assert.doesNotMatch(head, /\son(load|error|click)=/i);
  assert.match(head, /<script src="\/js\/css-async\.js" defer><\/script>/);
});

test('css-async.js đổi đúng hai loại thẻ: preload thành stylesheet, media print thành all', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'js', 'css-async.js'), 'utf8');
  const mk = (rel, media) => ({ rel, media });
  const links = [mk('preload', ''), mk('stylesheet', 'print'), mk('stylesheet', 'all')];
  new Function('document', src)({ querySelectorAll: (sel) => { assert.equal(sel, 'link[data-async-css]'); return links; } });
  assert.equal(links[0].rel, 'stylesheet');
  assert.equal(links[1].media, 'all');
  assert.equal(links[2].media, 'all');
});

test('noscript giữ bản chặn của phông và CSS Lịch cho trình duyệt tắt JS', () => {
  const ns = head.match(/<noscript>([\s\S]*?)<\/noscript>/);
  assert.ok(ns, 'thiếu noscript');
  assert.match(ns[1], /fonts\.googleapis\.com\/css2/);
  assert.match(ns[1], /\/css\/cal-ui\.css/);
});

test('thẻ trạng thái ngủ ẩn sẵn trong HTML để JS không làm bố cục dịch khi hiện/ẩn', () => {
  assert.match(html, /<section class="sleep" id="sleep" hidden /);
});

test('CSS có quy tắc [hidden] thắng display của .sleep', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'css', 'app.css'), 'utf8');
  assert.match(css, /\[hidden\]\{display:none!important\}/);
});

test('ngày giờ và dòng việc sắp tới giữ sẵn chiều cao, nên JS điền nội dung không đẩy ô nhập xuống', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'css', 'app.css'), 'utf8');
  assert.match(css, /\.dl\{[^}]*min-height:36px/);
  assert.match(css, /\.next\{[^}]*min-height:21px/);
});
