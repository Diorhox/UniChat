(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, EXPIRES = 10 * 60000, COOLDOWN = 60000;
  UC.ready(function () {
    var pending = UC.store.get('pendingUser');
    if (!pending) { location.replace('register.html'); return; }
    // mock code, no real email: a new one on every resend, shown in the dev panel and console
    function newCode() {
      pending.code = String(UC.util.rand(100000, 999999)); pending.sentAt = Date.now();
      UC.store.set('pendingUser', pending);
      console.log('[mock email] verification code:', pending.code);
    }
    if (!pending.code) { newCode(); } else { console.log('[mock email] verification code:', pending.code); }
    var $boxes = $('.otp__box'), $otp = $('.otp'), $resend = $('#resend');
    function tick() {
      var s = Math.ceil((pending.sentAt + COOLDOWN - Date.now()) / 1000);
      $resend.prop('disabled', s > 0).text(s > 0 ? t('auth.verify.wait', { time: '0:' + String(s).padStart(2, '0') }) : t('auth.verify.resend'));
    }
    function error(key) {
      $('#code-error').text(key ? t(key) : '');
      $otp.removeClass('is-wrong');
      if (key) { void $otp[0].offsetWidth; $otp.addClass('is-wrong'); }
    }
    function fill(from, digits) {
      for (var i = 0; i < digits.length && from + i < 6; i++) { $boxes.eq(from + i).val(digits[i]); }
      $boxes.eq(Math.min(from + digits.length, 5)).trigger('focus');
    }
    function sentTo() { $('#verify-to').text(t('auth.verify.to', { email: pending.email })); }
    sentTo();
    $(document).on('uc:lang', function () { sentTo(); tick(); error(''); });
    tick(); setInterval(tick, 1000);
    $boxes.on('input', function () {
      var d = this.value.replace(/\D/g, ''); this.value = ''; error('');
      if (d) { fill($boxes.index(this), d); }
    }).on('paste', function (e) {
      e.preventDefault();
      fill(0, e.originalEvent.clipboardData.getData('text').replace(/\D/g, ''));
    }).on('keydown', function (e) {
      var i = $boxes.index(this);
      if (e.key === 'Backspace' && !this.value && i) { e.preventDefault(); $boxes.eq(i - 1).val('').trigger('focus'); }
    });
    $resend.on('click', function () {
      newCode(); tick(); error(''); $boxes.val('').first().trigger('focus');
      UC.ui.toast(t('auth.verify.resent'), { type: 'success' });
    });
    $('#page-content').on('submit', '#verify-form', function (e) {
      e.preventDefault();
      var $btn = $(this).find('[type="submit"]'), code = $boxes.map(function () { return this.value; }).get().join('');
      if (code.length < 6) { return error('auth.err.partial'); }
      if (Date.now() - pending.sentAt > EXPIRES) { return error('auth.err.expired'); }
      if (code !== pending.code) { return error('auth.err.code'); }
      UC.ui.setLoading($btn, true);
      var row = $.extend({}, pending, { role: 'student', verified: pending.requestedRole === 'student', bio: '',
        privacy: { whoCanMessage: 'everyone', profileVisibility: 'university', appearInSearch: true, readReceipts: true } });
      delete row.sentAt; delete row.code; delete row.first; delete row.last;
      UC.api.collection('users').create(row).then(function () {
        return UC.auth.login(pending.email, pending.password);
      }).then(function (user) {
        UC.store.remove('pendingUser');
                location.href = UC.url(pending.requestedRole === 'student' ? 'pages/auth/onboarding.html' : 'pages/auth/role-verification.html');
      }).catch(function () { UC.ui.setLoading($btn, false); UC.ui.toast(t('state.error.text'), { type: 'error' }); });
    });
  });
})(jQuery, window.UC);
