(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), rows = [], users = {}, tab = 'pending';
    if (['staff', 'admin'].indexOf(user.role) < 0) {
      return UC.ui.state('#ap-list', 'empty', { title: t('admin.approvals.denied') });
    }
    function btn(key, status, variant) {
      return UC.ui.button(t('admin.approvals.' + key), { variant: variant, size: 'sm', attrs: { 'data-status': status } });
    }
    function draw() {
      UC.ui.render('#ap-tabs', UC.ui.segmented(['pending', 'published', 'rejected'].map(function (k) {
        var n = rows.filter(function (a) { return a.status === k; }).length;
        return { key: k, label: t('admin.approvals.' + k) + ' (' + n + ')' };
      }), tab));
      var list = rows.filter(function (a) { return a.status === tab; });
      if (!list.length) { return UC.ui.state('#ap-list', 'empty', { title: t('admin.approvals.empty') }); }
      UC.ui.render('#ap-list', list.map(function (a) {
        var author = users[a.authorId] || { name: '?', role: 'staff' };
        var review = a.status !== 'pending' ? '' :
          '<div class="field"><label for="note-' + esc(a.id) + '">' + esc(t('admin.approvals.comment')) + '</label><textarea id="note-' + esc(a.id) + '" class="textarea" rows="2"></textarea></div>' +
          '<div class="ann__tools">' + btn('reject', 'rejected', 'danger') + btn('changes', 'changes_requested', 'secondary') + btn('approve', 'published', 'primary') + '</div>';
        return '<article class="card ann-detail" data-id="' + esc(a.id) + '"><div>' + UC.ui.avatar(author) + ' <strong>' + esc(author.name) + '</strong> ' + UC.ui.roleChip(author.role) + '</div>' +
          '<h2>' + esc(a.title) + '</h2><p class="ann-detail__body">' + esc(a.body) + '</p><div>' + UC.ui.chip(a.audience.join(', '), { icon: 'users' }) + '</div>' + review + '</article>';
      }).join(''));
    }
    function load() {
      UC.ui.state('#ap-list', 'loading');
      Promise.all([UC.api.collection('announcements').list({ sort: '-createdAt' }), UC.api.collection('users').list()]).then(function (res) {
        rows = res[0];
        res[1].forEach(function (u) { users[u.id] = u; });
        draw();
      }).catch(function () { UC.ui.state('#ap-list', 'error'); });
    }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-seg]', function () { tab = $(this).data('seg'); draw(); })
      .on('click', '[data-status]', function () {
        var $card = $(this).closest('[data-id]'), status = $(this).data('status');
        var note = $card.find('textarea').val().trim();
        if (status !== 'published' && !note) { return UC.ui.toast(t('admin.approvals.required'), { type: 'error' }); }
        $card.find('button').prop('disabled', true);
        UC.api.collection('announcements').update($card.data('id'), { status: status, reviewNote: note, reviewedBy: user.id, reviewedAt: UC.util.isoNow() })
          .then(function () {
            UC.audit.log({ type: 'announcement_' + (status === 'published' ? 'approved' : status), target: $card.find('h2').text(), details: note });
            load();
          }).catch(function () { $card.find('button').prop('disabled', false); UC.ui.toast(t('state.error.title'), { type: 'error' }); });
      });
    load();
  });
})(jQuery, window.UC);
