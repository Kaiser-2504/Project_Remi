'use strict';
/**
 * Bật các stylesheet nạp không chặn hiển thị (mục 4a). CSP của Remi chỉ cho phép script cùng nguồn
 * (script-src 'self'), nên không dùng onload nội tuyến trên thẻ <link>.
 *  - <link rel="preload" as="style" data-async-css>: đổi thành rel="stylesheet" (phông Google).
 *  - <link rel="stylesheet" media="print" data-async-css>: đổi thành media="all" (CSS của tab Lịch).
 */
(function () {
  var links = document.querySelectorAll('link[data-async-css]');
  for (var i = 0; i < links.length; i++) {
    var l = links[i];
    if (l.rel === 'preload') l.rel = 'stylesheet';
    else if (l.media === 'print') l.media = 'all';
  }
})();
