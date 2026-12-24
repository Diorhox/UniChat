/* UniChat · 403 page · OWNER: Dev 1 */
(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var u = UC.auth.current();
    $('#sys-title').text(UC.i18n.t('system.e403.title'));
    $('#sys-text').text(UC.i18n.t('system.e403.text', { role: u ? UC.i18n.t('role.' + u.role) : '—' }));
    $(document).on('click', '[data-action="go-back"]', function () { history.length > 1 ? history.back() : (location.href = '../feed/home.html'); });
  });
})(jQuery, window.UC);
