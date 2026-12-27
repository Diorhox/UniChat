/* ==========================================================================
   UniChat · Login screen · OWNER: Dev 1
   Reference implementation of a page script: validation, loading state, error state, redirect by role.
   Pattern to copy:  UC.ready(function () { … })  →  delegated events on #page-content  →  UC.api / UC.auth promises.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  UC.ready(function () {
    var $form = $('#login-form'), $alert = $('#login-alert'), $btn = $('#login-submit');

    // --- demo accounts (dev convenience; remove with UC.config.devtools = false before the final demo)
    if (UC.config.devtools) {
      var users = UC.api._all('users'), html = '';
      Object.keys(UC.auth.DEMO).forEach(function (role) {
        var u = users.filter(function (x) { return x.id === UC.auth.DEMO[role]; })[0];
        if (u) { html += UC.ui.button(t('role.' + role), { variant: 'secondary', size: 'sm', attrs: { 'data-demo': u.email } }); }
      });
      $('#demo-list').html(html);
      $(document).on('uc:lang', function () {
        $('#demo-list [data-demo]').each(function () {
          var email = $(this).data('demo');
          $(this).text(t('role.' + users.filter(function (x) { return x.email === email; })[0].role));
        });
      });
    } else { $('#demo-accounts').remove(); }

    function showAlert(msg) { $('#login-alert-text').text(msg); $alert.prop('hidden', !msg); }

    function validate() {
      var ok = true, email = $.trim($('#email').val()), pw = $('#password').val();
      UC.ui.clearFieldErrors($form); showAlert('');
      if (!email) { UC.ui.fieldError('#field-email', t('auth.err.required')); ok = false; }
      else if (!EMAIL_RE.test(email)) { UC.ui.fieldError('#field-email', t('auth.err.email')); ok = false; }
      if (!pw) { UC.ui.fieldError('#field-password', t('auth.err.required')); ok = false; }
      if (!ok) { $form.find('.has-error .input').first().focus(); }
      return ok;
    }

    $form.on('submit', function (e) {
      e.preventDefault();
      if (!validate()) { return; }
      UC.ui.setLoading($btn, true);
      UC.auth.login($('#email').val(), $('#password').val()).then(function (user) {
        var next = UC.util.safeNext(UC.util.qs.get('next'));
        location.href = UC.url(next || UC.auth.homeFor(user.role));
      }).catch(function (err) {
        UC.ui.setLoading($btn, false);
        if (err && err.code === 'locked') { showAlert(t('auth.err.locked', { s: err.seconds })); }
        else if (err && err.code === 'invalid_credentials') { showAlert(t('auth.err.invalid')); }
        else { showAlert(t('auth.err.generic')); }
      });
    });

    // show / hide password
    $('#toggle-password').on('click', function () {
      var $i = $('#password'), show = $i.attr('type') === 'password';
      $i.attr('type', show ? 'text' : 'password');
      $(this).html(UC.icon(show ? 'eyeoff' : 'eye')).attr('aria-label', t(show ? 'auth.login.hide' : 'auth.login.show'));
    });

    $('#sso-btn').on('click', function () { UC.ui.toast(t('auth.login.ssoMock'), { type: 'info' }); });
    $('#demo-list').on('click', '[data-demo]', function () {
      $('#email').val(this.getAttribute('data-demo')); $('#password').val(UC.config.demoPassword); $('#login-submit').focus();
    });
  });
})(jQuery, window.UC);
