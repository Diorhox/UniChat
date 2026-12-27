(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), requests = [], users = {}, tab = 'pending';
    if (['staff', 'admin'].indexOf(user.role) < 0) {
      return UC.ui.state('#ver-list', 'empty', { title: t('admin.dashboard.denied') });
    }
    // Faculty staff decide only for their own faculty; platform admins see everything.
    function visible(r) { return user.role === 'admin' || (users[r.userId] || {}).faculty === user.faculty; }
    function btn(key, variant) {
      return UC.ui.button(t('admin.verify.' + key), { variant: variant, size: 'sm', attrs: { 'data-do': key } });
    }
    function draw() {
      var mine = requests.filter(visible);
      UC.ui.render('#ver-tabs', UC.ui.segmented(['pending', 'approved', 'rejected'].map(function (x) {
        return { key: x, label: t('admin.verify.' + x) + ' (' + mine.filter(function (r) { return r.status === x; }).length + ')' };
      }), tab));
      var list = mine.filter(function (r) { return r.status === tab; });
      if (!list.length) { return UC.ui.state('#ver-list', 'empty', { title: t('admin.verify.empty') }); }
      UC.ui.render('#ver-list', list.map(function (r) {
        var who = users[r.userId] || { name: '?', email: '', role: 'student' };
        var actions = r.status !== 'pending' ? (r.reason ? '<p class="text-2">' + esc(r.reason) + '</p>' : '') :
          '<div class="field"><label for="why-' + esc(r.id) + '">' + esc(t('admin.verify.reason')) + '</label><textarea id="why-' + esc(r.id) + '" class="textarea" rows="2"></textarea></div>' +
          '<div class="ann__tools">' + btn('reject', 'danger') + btn('approve', 'primary') + '</div>';
        return '<article class="card ann-detail" data-id="' + esc(r.id) + '"><div>' + UC.ui.avatar(who) + ' <strong>' + esc(who.name) + '</strong> → ' + UC.ui.roleChip(r.role) +
          '<div class="text-2">' + esc(who.email) + '</div></div>' + actions + '</article>';
      }).join(''));
    }
    function load() {
      UC.ui.state('#ver-list', 'loading');
      Promise.all([UC.api.collection('verificationRequests').list({ sort: '-createdAt' }), UC.api.collection('users').list()]).then(function (res) {
        requests = res[0];
        res[1].forEach(function (u) { users[u.id] = u; });
        draw();
      }).catch(function () { UC.ui.state('#ver-list', 'error'); });
    }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-seg]', function () { tab = $(this).data('seg'); draw(); })
      .on('click', '[data-do]', function () {
        var $card = $(this).closest('[data-id]'), approve = $(this).data('do') === 'approve';
        var r = requests.filter(function (x) { return x.id === $card.data('id'); })[0];
        var reason = $card.find('textarea').val().trim();
        if (!approve && !reason) { return UC.ui.toast(t('admin.verify.required'), { type: 'error' }); }
        $card.find('button').prop('disabled', true);
        // The user is updated first, so a failure leaves the request pending and it can be retried.
        var first = approve ? UC.api.collection('users').update(r.userId, { role: r.role, verified: true }) : Promise.resolve();
        first.then(function () {
          return UC.api.collection('verificationRequests').update(r.id, approve ? { status: 'approved' } : { status: 'rejected', reason: reason });
        }).then(function () {
          UC.audit.log({ type: 'verification_' + (approve ? 'approved' : 'rejected'), target: (users[r.userId] || {}).name || r.userId, details: reason });
          load();
        }).catch(function () {
          $card.find('button').prop('disabled', false);
          UC.ui.toast(t('state.error.title'), { type: 'error' });
        });
      });
    load();
  });
})(jQuery, window.UC);
