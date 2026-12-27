(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var k = function (key) { return esc(t('admin.dashboard.' + key)); };
    var user = UC.auth.current();
    if (['staff', 'admin'].indexOf(user.role) < 0) {
      return UC.ui.state('#dash', 'empty', { title: t('admin.dashboard.denied') });
    }
    function stat(key, value, href) {
      var tag = href ? 'a' : 'div';
      return '<' + tag + ' class="card dash-stat"' + (href ? ' href="' + href + '"' : '') + '><span>' + k(key) + '</span><strong>' + value + '</strong></' + tag + '>';
    }
    function load() {
      UC.ui.state('#dash', 'loading');
      Promise.all(['users', 'posts', 'reports', 'announcements'].map(function (name) { return UC.api.collection(name).list(); })).then(function (res) {
        var users = {};
        res[0].forEach(function (u) { users[u.id] = u; });
        var open = res[2].filter(function (r) { return r.status !== 'resolved' && r.status !== 'dismissed'; });
        var pending = res[3].filter(function (a) { return a.status === 'pending'; });
        var activity = res[3].filter(function (a) { return a.reviewedAt; })
          .sort(function (a, b) { return b.reviewedAt.localeCompare(a.reviewedAt); }).slice(0, 5)
          .map(function (a) {
            var who = users[a.reviewedBy] || { name: '?' };
            return '<li>' + esc(who.name + ' · ' + a.title + ' · ' + t('admin.approvals.' + (a.status === 'changes_requested' ? 'changes' : a.status))) + '</li>';
          }).join('');
        UC.ui.render('#dash', '<div class="dash-stats">' + stat('users', res[0].length) + stat('posts', res[1].length) +
          stat('reports', open.length, 'reports.html') + stat('approvals', pending.length, 'approvals.html') + '</div>' +
          '<section class="card ann-detail"><h2>' + k('activity') + '</h2>' + (activity ? '<ul>' + activity + '</ul>' : '<p class="text-2">' + k('none') + '</p>') + '</section>');
      }).catch(function () { UC.ui.state('#dash', 'error'); });
    }
    $('#page-content').on('click', '[data-action="retry"]', load);
    load();
  });
})(jQuery, window.UC);
