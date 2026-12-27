(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, esc = UC.util.esc;
  var ROLES = ['professor', 'staff', 'council'];
  var UNLOCK = { professor: ['badge', 'course', 'office', 'materials'], staff: ['badge', 'official', 'approve', 'verify'], council: ['badge', 'official', 'polls', 'events'] };
  var DEPARTMENTS = ['Computer Engineering', 'Electronics', 'Electrical Power Engineering', 'Telecommunications', 'Mathematics'];

  UC.ready(function () {
    var user = UC.auth.current(), faculties = UC.api._all('faculties'), requests = UC.api.collection('verificationRequests');
    var request = null, role = ROLES.indexOf(user.requestedRole) > -1 ? user.requestedRole : ROLES.indexOf(user.role) > -1 ? user.role : 'professor';

    function options(list) { return list.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join(''); }
    function departments() {
      var f = faculties.filter(function (x) { return x.name === $('#faculty').val(); })[0];
      $('#department').html(options(f.short === 'FIEK' ? DEPARTMENTS : f.programs));
    }
    function render() {
      var verified = user.verified && ROLES.indexOf(user.role) > -1;
      var status = request ? request.status : verified ? 'approved' : null;
      var open = status === 'submitted' || status === 'in_review';
      var done = status === 'approved' ? 3 : open ? 1 : status === 'rejected' ? 2 : 0;
      var when = request ? UC.util.formatDate(request.createdAt) + ' ' + UC.util.formatTime(request.createdAt) : '';
      var subs = [when, t('auth.vr.reviewer'), t('auth.vr.usual')];
      $('#vr-steps').html(subs.map(function (sub, i) {
        var cls = i < done ? 'is-done' : open && i === 1 ? 'is-current' : '';
        return '<li class="' + cls + '"' + (cls === 'is-current' ? ' aria-current="step"' : '') + '><span class="vr__dot">' + (i < done ? UC.icon('check') : i + 1) + '</span><div><strong>' + esc(t('auth.vr.s' + (i + 1))) + '</strong><small>' + esc(sub) + '</small></div></li>';
      }).join(''));
      $('#vr-roles').html(ROLES.map(function (r) { return '<button type="button" class="segmented__btn" data-role="' + r + '" aria-pressed="' + (r === role) + '">' + esc(t('role.' + r)) + '</button>'; }).join(''));
      $('#vr-unlock').html(UNLOCK[role].map(function (k) { return '<li>' + UC.icon('check') + '<span>' + esc(t('auth.vr.u.' + k)) + '</span></li>'; }).join(''));
      $('#vr-notice').html(open ? UC.ui.callout(t('auth.vr.open')) : status === 'approved' ? UC.ui.callout(t('auth.vr.approved')) :
        status === 'rejected' ? UC.ui.callout(t('auth.vr.rejected', { reason: request.reason || '' }), { tone: 'danger' }) : '');
      $('.vr__fields').prop('disabled', open || status === 'approved');
      if (!$('#file')[0].files.length) { $('#file-name').text(request && open ? request.file.name : t('auth.vr.upload')); }
      UC.icon.apply('#vr-form');
    }
    function load() {
      UC.ui.state('#vr-state', 'loading', { skeleton: 'cards', count: 2 });
      requests.list({ where: { userId: user.id }, sort: '-createdAt' }).then(function (rows) {
        request = rows[0] || null;
        if (request) { role = request.role; }
        $('#vr-state').empty(); $('.vr').prop('hidden', false); render();
      }).catch(function () { UC.ui.state('#vr-state', 'error'); });
    }

    $('#faculty').html(options(faculties.map(function (f) { return f.name; }))).on('change', departments);
    departments();
    $('#email').val(user.email);
    $('#vr-state').on('click', '[data-action="retry"]', load);
    $('#vr-roles').on('click', '[data-role]', function () { role = $(this).data('role'); render(); });
    $('#file').on('change', function () { $('#file-name').text(this.files.length ? this.files[0].name : t('auth.vr.upload')); UC.ui.fieldError('#f-file', ''); });
    $(document).on('uc:lang', render);

    $('#vr-form').on('submit', function (e) {
      e.preventDefault();
      var $btn = $(this).find('[type="submit"]'), file = $('#file')[0].files[0], email = $.trim($('#email').val()).toLowerCase(),
          position = $.trim($('#position').val()), ok = true;
      UC.ui.clearFieldErrors(this);
      if (!/@(student\.)?uni-pr\.edu$/.test(email)) { UC.ui.fieldError('#f-email', t('auth.err.uniEmail')); ok = false; }
      if (!position) { UC.ui.fieldError('#f-position', t('auth.err.required')); ok = false; }
      if (!file || file.size > 5 * 1024 * 1024 || !/^(application\/pdf|image\/)/.test(file.type)) { UC.ui.fieldError('#f-file', t('auth.vr.fileErr')); ok = false; }
      if (!ok) { return; }
      UC.ui.setLoading($btn, true);
      requests.create({ userId: user.id, name: user.name, email: email, role: role, faculty: $('#faculty').val(), department: $('#department').val(),
        title: position, note: $.trim($('#note').val()), file: { name: file.name, size: file.size }, status: 'submitted', reason: '' })
        .then(function (row) {
          request = row; UC.ui.setLoading($btn, false); render();
          UC.notify.add({ type: 'system', title: t('auth.vr.sent'), body: t('auth.vr.open'), target: 'pages/auth/role-verification.html' });
          UC.ui.toast(t('auth.vr.sent'), { type: 'success' });
        }).catch(function () { UC.ui.setLoading($btn, false); UC.ui.toast(t('state.error.text'), { type: 'error' }); });
    });
    load();
  });
})(jQuery, window.UC);
