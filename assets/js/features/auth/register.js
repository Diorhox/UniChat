(function ($, UC) {
  'use strict';
  var t = UC.i18n.t;
  UC.ready(function () {
    var $form = $('#register-form'), faculties = UC.api._all('faculties'), role = 'student', year = '2';
    function options(list) { return list.map(function (x) { return '<option>' + UC.util.esc(x) + '</option>'; }).join(''); }
    function programs() { $('#program').html(options(faculties.filter(function (f) { return f.name === $('#faculty').val(); })[0].programs)); }
    $('#faculty').html(options(faculties.map(function (f) { return f.name; }))).on('change', programs);
    programs();
    // back from "Change it" on the verify screen: restore what was typed
    var saved = UC.util.qs.get('change') && UC.store.get('pendingUser');
    $form.on('click', '[data-year]', function () { year = String($(this).data('year')); $form.find('[data-year]').attr('aria-pressed', 'false'); $(this).attr('aria-pressed', 'true'); });
    $form.on('click', '[data-role]', function () { role = $(this).data('role'); $form.find('[data-role]').attr('aria-pressed', 'false'); $(this).attr('aria-pressed', 'true');
      $('#f-program, #f-year').prop('hidden', !studies()); });
    function studies() { return role === 'student' || role === 'council'; } // council members are students
    if (saved) {
      var savedFac = faculties.filter(function (f) { return f.short === saved.faculty; })[0];
      if (savedFac) { $('#faculty').val(savedFac.name); programs(); $('#program').val(saved.program); }
      $('#first').val(saved.first); $('#last').val(saved.last); $('#email').val(saved.email);
      $('#password, #confirm').val(saved.password); $('#terms').prop('checked', true);
      $form.find('[data-year="' + saved.year + '"], [data-role="' + saved.requestedRole + '"]').trigger('click');
    }
    $('#page-content').on('click', '[data-eye]', function () {
      var $i = $('#' + $(this).data('eye')), show = $i.attr('type') === 'password';
      $i.attr('type', show ? 'text' : 'password');
      $(this).html(UC.icon(show ? 'eyeoff' : 'eye')).attr('aria-label', t(show ? 'auth.login.hide' : 'auth.login.show'));
    });
    $('#page-content').on('submit', '#register-form', function (e) {
      e.preventDefault();
      var first = $.trim($('#first').val()), last = $.trim($('#last').val()), email = $.trim($('#email').val()).toLowerCase(),
          pw = $('#password').val(), $btn = $form.find('[type="submit"]'), ok = true;
      function fail(id, key) { UC.ui.fieldError('#f-' + id, t(key)); ok = false; }
      UC.ui.clearFieldErrors($form);
      if (!first) { fail('first', 'auth.err.required'); }
      if (!last) { fail('last', 'auth.err.required'); }
      if (!/^[^\s@]+@(student\.)?uni-pr\.edu$/.test(email)) { fail('email', 'auth.err.uniEmail'); }
      if (!/^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(pw)) { fail('password', 'auth.reset.rules'); }
      if (pw !== $('#confirm').val()) { fail('confirm', 'auth.err.match'); }
      if (!$('#terms').prop('checked')) { fail('terms', 'auth.err.terms'); }
      if (!ok) { $form.find('.has-error input').first().trigger('focus'); return; }
      UC.ui.setLoading($btn, true);
      UC.api.collection('users').list({ where: { email: email } }).then(function (rows) {
        if (rows.length) { UC.ui.setLoading($btn, false); fail('email', 'auth.err.taken'); return; }
        var fac = faculties.filter(function (f) { return f.name === $('#faculty').val(); })[0];
        UC.store.set('pendingUser', { name: first + ' ' + last, first: first, last: last, code: String(UC.util.rand(100000, 999999)), email: email, password: pw, faculty: fac.short, program: studies() ? $('#program').val() : '',
          year: studies() ? Number(year) || year : '', requestedRole: role, sentAt: Date.now() });
        location.href = 'verify-email.html';
      }).catch(function () { UC.ui.setLoading($btn, false); UC.ui.toast(t('state.error.text'), { type: 'error' }); });
    });
  });
})(jQuery, window.UC);
