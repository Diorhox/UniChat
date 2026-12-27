(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var me = UC.auth.current(), users = [], query = '', role = '';
    var ROLES = ['student', 'professor', 'staff', 'council', 'admin'];
    if (me.role !== 'admin') {
      return UC.ui.state('#u-list', 'empty', { title: t('admin.dashboard.denied') });
    }
    function btn(label, action) {
      return UC.ui.button(label, { variant: 'secondary', size: 'sm', attrs: { 'data-do': action } });
    }
    function draw() {
      var list = users.filter(function (u) {
        return (!role || u.role === role) && (u.name + ' ' + u.email).toLowerCase().indexOf(query) > -1;
      });
      if (!list.length) { return UC.ui.state('#u-list', 'empty', { title: t('admin.users.empty') }); }
      UC.ui.render('#u-list', list.map(function (u) {
        var off = u.status === 'suspended';
        return '<article class="card saved-user" data-id="' + esc(u.id) + '">' + UC.ui.avatar(u) +
          '<div class="saved-user__who"><strong>' + esc(u.name) + '</strong><div class="text-2">' + esc(u.email) + '</div></div>' + UC.ui.roleChip(u.role) +
          (off ? UC.ui.chip(t('admin.users.suspended'), { tone: 'warning' }) : '') +
          (u.id === me.id ? '' : btn(t('admin.users.role'), 'role') + btn(t(off ? 'admin.users.unsuspend' : 'admin.users.suspend'), 'suspend')) + '</article>';
      }).join(''));
    }
    function load() {
      UC.ui.state('#u-list', 'loading');
      UC.api.collection('users').list().then(function (res) { users = res; draw(); })
        .catch(function () { UC.ui.state('#u-list', 'error'); });
    }
    function change(u, action) {
      var picker = action !== 'role' ? '' : '<div class="field"><label for="m-role">' + esc(t('admin.users.role')) + '</label><select id="m-role" class="select">' +
        ROLES.map(function (r) { return '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div>';
      UC.ui.modal.open({
        title: u.name,
        html: picker + '<div class="field"><label for="m-why">' + esc(t('admin.users.reason')) + '</label><textarea id="m-why" class="textarea" rows="3" autofocus></textarea><span class="field__error" aria-live="polite"></span></div>',
        actions: [{ label: t('common.cancel') }, { label: t('admin.users.save'), variant: 'primary', onClick: function () {
          var reason = $('#m-why').val().trim();
          if (!reason) { UC.ui.fieldError($('#m-why').closest('.field'), t('admin.users.required')); return false; }
          var patch = action === 'role' ? { role: $('#m-role').val() } : { status: u.status === 'suspended' ? 'active' : 'suspended' };
          UC.api.collection('users').update(u.id, patch).then(function () {
            return UC.api.collection('auditLog').create({ actorId: me.id, targetId: u.id, action: patch.role ? 'role:' + patch.role : patch.status, reason: reason, createdAt: UC.util.isoNow() });
          }).then(load).catch(function () { UC.ui.toast(t('state.error.title'), { type: 'error' }); });
        } }]
      });
    }
    $('#u-search').attr('placeholder', t('admin.users.search'));
    $('#u-role').html('<option value="">' + esc(t('admin.users.all')) + '</option>' + ROLES.map(function (r) { return '<option>' + r + '</option>'; }).join(''));
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('input', '#u-search', function () { query = this.value.trim().toLowerCase(); draw(); })
      .on('change', '#u-role', function () { role = this.value; draw(); })
      .on('click', '[data-do]', function () {
        var id = $(this).closest('[data-id]').data('id');
        change(users.filter(function (u) { return u.id === id; })[0], $(this).data('do'));
      });
    load();
  });
})(jQuery, window.UC);
