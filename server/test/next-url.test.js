'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { safeNext, buildNext, loginHref, fromSearch } = require('../../web/js/next-url.js');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8');

test('nhận các đích nội bộ trong danh sách cho phép', () => {
  for (const ok of ['/lich', '/lich?thang=2026-11', '/lich?thang=2000-01', '/thong-ke', '/thong-ke?n=7', '/thong-ke?n=30']) {
    assert.equal(safeNext(ok), ok, ok);
  }
});

test('từ chối địa chỉ ngoài và mọi dạng chuyển hướng lạ', () => {
  const bad = [
    'https://evil.com', 'http://evil.com/lich', '//lich', 'https://lich', 'http:/lich', '///lich', '/\\lich', '//evil.com', '//evil.com/lich', '/\\evil.com', '\\\\evil.com',
    'javascript:alert(1)', 'data:text/html,x', '/lich/../admin', '/lich/', '/lich#x', '/lich?next=//evil.com',
    '/lich?thang=2026-13', '/lich?thang=2026-00', '/lich?thang=1999-12', '/lich?thang=2101-01', '/lich?thang=abc',
    '/thong-ke?n=99', '/thong-ke?n=7&x=1', '/api/me', '/', '', '/gioi-thieu', ' /lich', '/lich ', '/lich\n', '/LICH',
    '/lich%2F..', '/lich?thang=2026-11&x=1', 'x'.repeat(100),
  ];
  for (const b of bad) assert.equal(safeNext(b), null, JSON.stringify(b));
  for (const b of [null, undefined, 5, {}, [], ['/lich']]) assert.equal(safeNext(b), null, String(b));
});

test('buildNext giữ tháng hợp lệ, tham số hỏng thì lùi về trang gốc', () => {
  assert.equal(buildNext('/lich', { thang: '2026-11' }), '/lich?thang=2026-11');
  assert.equal(buildNext('/lich', { thang: '2026-13' }), '/lich');
  assert.equal(buildNext('/lich', { thang: ['2026-11', 'x'] }), '/lich');
  assert.equal(buildNext('/lich', undefined), '/lich');
  assert.equal(buildNext('/thong-ke', { n: '30' }), '/thong-ke?n=30');
  assert.equal(buildNext('/thong-ke', { n: '5' }), '/thong-ke');
});

test('loginHref chỉ gắn next khi hợp lệ và mã hoá đúng', () => {
  assert.equal(loginHref('/lich?thang=2026-11'), '/?next=%2Flich%3Fthang%3D2026-11');
  assert.equal(loginHref('//evil.com'), '/');
  assert.equal(loginHref(null), '/');
});

test('fromSearch đọc ?next= rồi kiểm tra lại, giá trị xấu trả null', () => {
  assert.equal(fromSearch('?next=%2Flich%3Fthang%3D2026-11'), '/lich?thang=2026-11');
  assert.equal(fromSearch('?next=%2Fthong-ke'), '/thong-ke');
  assert.equal(fromSearch('?next=https%3A%2F%2Fevil.com'), null);
  assert.equal(fromSearch('?next=%2F%2Fevil.com'), null);
  assert.equal(fromSearch('?x=1'), null);
  assert.equal(fromSearch(''), null);
  assert.equal(fromSearch(undefined), null);
});

test('khung nối dây: NeedLogin dùng loginHref, lịch và thống kê truyền next, app.js chỉ chuyển trang qua RemiNext', () => {
  assert.match(read('app', '_components', 'Site.js'), /href=\{nextUrl\.loginHref\(next\)\}/);
  assert.match(read('app', 'lich', 'page.js'), /<NeedLogin what="Lịch" next=\{nextUrl\.buildNext\('\/lich', sp\)\}/);
  assert.match(read('app', 'thong-ke', 'page.js'), /<NeedLogin what="Thống kê" next=\{nextUrl\.buildNext\('\/thong-ke', sp\)\}/);
  const app = read('web', 'js', 'app.js');
  assert.match(app, /const back=RemiNext\.fromSearch\(location\.search\);\s*if\(back\)location\.assign\(back\)/);
  assert.equal((app.match(/location\.assign\(/g) || []).length, 1, 'chỉ một chỗ chuyển trang, và phải qua RemiNext');
});

test('next-url.js được nạp trước app.js và có trong bộ nhớ đệm service worker', () => {
  const html = read('web', 'index.html');
  assert.ok(html.indexOf('/js/next-url.js') > 0 && html.indexOf('/js/next-url.js') < html.indexOf('/js/app.js'));
  assert.match(read('web', 'sw.js'), /'\/js\/next-url\.js'/);
});
