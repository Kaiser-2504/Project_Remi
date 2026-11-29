/* Đích quay lại sau khi đăng nhập (?next=). Chỉ nhận vài đường dẫn nội bộ trong danh sách cho phép,
   mọi giá trị khác (địa chỉ ngoài, //host, javascript:, đường dẫn lạ) bị bỏ để không bị lợi dụng chuyển hướng.
   Dùng được cả trong trình duyệt (window.RemiNext) lẫn Node (trang Next.js và test). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RemiNext = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LICH_RE = /^\/lich(?:\?thang=(\d{4})-(0[1-9]|1[0-2]))?$/;
  const THONG_KE_RE = /^\/thong-ke(?:\?n=(?:7|30))?$/;

  /** Trả về đường dẫn đã xác nhận hợp lệ, hoặc null. */
  function safeNext(raw) {
    if (typeof raw !== 'string' || raw.length > 40) return null;
    const m = LICH_RE.exec(raw);
    if (m) return m[1] === undefined || (+m[1] >= 2000 && +m[1] <= 2100) ? raw : null;
    return THONG_KE_RE.test(raw) ? raw : null;
  }

  /** Dựng đích từ đường dẫn và tham số của trang; tham số hỏng thì lùi về đường dẫn gốc. */
  function buildNext(pathname, query) {
    const q = query || {};
    const qs = typeof q.thang === 'string' ? '?thang=' + q.thang : typeof q.n === 'string' ? '?n=' + q.n : '';
    return safeNext(pathname + qs) || safeNext(pathname);
  }

  /** Đường dẫn trang chính kèm ?next= để sau khi đăng nhập quay lại đúng trang. */
  function loginHref(next) {
    const to = safeNext(next);
    return to ? '/?next=' + encodeURIComponent(to) : '/';
  }

  /** Đọc ?next= từ chuỗi truy vấn (vd location.search) và kiểm tra. */
  function fromSearch(search) {
    try { return safeNext(new URLSearchParams(search || '').get('next')); } catch (e) { return null; }
  }

  return { safeNext: safeNext, buildNext: buildNext, loginHref: loginHref, fromSearch: fromSearch };
});
