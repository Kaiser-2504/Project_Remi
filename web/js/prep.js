/* Nội dung thông báo nhắc trước: chỉ đếm những mục chuẩn bị còn thiếu, cùng cách đếm với chip trên thẻ việc.
   Dùng được cả trong trình duyệt (window.RemiPrep) lẫn Node (để test). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RemiPrep = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_NAMES = 3; // còn tối đa bấy nhiêu mục (và đã tích ít nhất một mục) thì ghi tên từng mục

  /**
   * @param {Array<{item:string, done?:boolean}>} checklist danh sách chuẩn bị của việc
   * @param {{fresh?:boolean}} [opt] fresh: bỏ qua dấu tích (buổi lặp sau, danh sách sẽ được đặt lại)
   * @returns {string|null} null khi việc không có danh sách chuẩn bị
   */
  function leadBody(checklist, opt) {
    const list = Array.isArray(checklist) ? checklist : [];
    if (!list.length) return null;
    const fresh = !!(opt && opt.fresh);
    const left = fresh ? list : list.filter((c) => !(c && c.done));
    if (!left.length) return 'Bạn đã chuẩn bị đủ.';
    if (left.length === list.length) return 'Còn ' + left.length + ' mục cần chuẩn bị.';
    if (left.length <= MAX_NAMES) {
      const names = left.map((c) => String((c && c.item) || '').trim()).filter(Boolean);
      if (names.length === left.length) return 'Còn ' + left.length + ' mục cần chuẩn bị: ' + names.join(', ') + '.';
    }
    return 'Còn ' + left.length + ' mục cần chuẩn bị.';
  }

  return { leadBody: leadBody };
});
