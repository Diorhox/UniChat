/* UniChat · 404 page · OWNER: Dev 1 */
(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $('#sys-title').text(UC.i18n.t('system.e404.title'));
    $('#sys-text').text(UC.i18n.t('system.e404.text'));
    $(document).on('click', '[data-action="go-back"]', function () { history.length > 1 ? history.back() : (location.href = '../feed/home.html'); });
  });
})(jQuery, window.UC);
