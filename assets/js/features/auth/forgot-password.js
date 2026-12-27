(function ($, UC) {
  'use strict';
  var t = UC.i18n.t;
  UC.ready(function () {
    var step = UC.util.qs.get('step'), users = UC.api.collection('users');
    if (step === 'reset' && !UC.store.get('resetEmail')) { step = null; }
    $(step === 'done' ? '#done-view' : step === 'reset' ? '#reset-form' : '#forgot-form').prop('hidden', false);
    function failed($btn) { UC.ui.setLoading($btn, false); UC.ui.toast(t('state.error.text'), { type: 'error' }); }
    $('#page-content').on('click', '[data-eye]', function () {
      var $i = $('#' + $(this).data('eye')), show = $i.attr('type') === 'password';
      $i.attr('type', show ? 'text' : 'password');
      $(this).html(UC.icon(show ? 'eyeoff' : 'eye')).attr('aria-label', t(show ? 'auth.login.hide' : 'auth.login.show'));
    });
    $('#reset-form #password').on('input', function () {
      var v = this.value, score = [v.length >= 8, /\d/.test(v), /[^A-Za-z0-9]/.test(v), v.length >= 12].filter(Boolean).length;
      $('.strength').attr('data-score', score);
      $('#strength-text').text((v ? t('auth.reset.level' + score) + '. ' : '') + t('auth.reset.rules'));
    });
    $(document).on('uc:lang', function () { $('#new-password, #reset-form #password').first().trigger('input'); });
    $('#page-content').on('submit', 'form', function (e) {
      e.preventDefault();
      var $form = $(this), $btn = $form.find('[type="submit"]'), $email = $form.find('#email'), $pw = $form.find('#password');
      UC.ui.clearFieldErrors($form);
      if (this.id === 'forgot-form') {
        var email = $.trim($email.val()).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { UC.ui.fieldError($email.closest('.field'), t('auth.err.email')); return; }
        UC.ui.setLoading($btn, true);
        UC.api.delay().then(function () {
          UC.ui.setLoading($btn, false);
          UC.store.set('resetEmail', email);
          console.log('[mock email] reset link:', location.pathname + '?step=reset');
          $('#sent').prop('hidden', false); // same message whether or not the account exists
        }).catch(function () { failed($btn); });
      } else {
        var pw = $pw.val();
        if (!/^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(pw)) { UC.ui.fieldError($pw.closest('.field'), t('auth.reset.rules')); return; }
        if (pw !== $form.find('#confirm').val()) { UC.ui.fieldError($form.find('#confirm').closest('.field'), t('auth.err.match')); return; }
        UC.ui.setLoading($btn, true);
        users.list({ where: { email: UC.store.get('resetEmail') } }).then(function (rows) {
          return rows.length ? users.update(rows[0].id, { password: pw }) : null;
        }).then(function () {
          UC.store.remove('resetEmail');
          location.search = '?step=done';
        }).catch(function () { failed($btn); });
      }
    });
  });
})(jQuery, window.UC);
