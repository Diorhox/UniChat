(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var k = function (key) { return esc(t('admin.analytics.' + key)); };
    var user = UC.auth.current();
    if (['admin', 'staff', 'professor'].indexOf(user.role) < 0) {
      return UC.ui.state('#stats', 'empty', { title: t('admin.dashboard.denied') });
    }
    function stat(key, value) {
      return '<div class="card dash-stat"><span>' + k(key) + '</span><strong>' + value + '</strong></div>';
    }
    function load() {
      UC.ui.state('#stats', 'loading');
      Promise.all([UC.api.collection('announcements').list({ sort: '-createdAt' }), UC.api.collection('users').list()]).then(function (res) {
        var students = res[1].filter(function (u) { return u.role === 'student'; });
        var reads = UC.store.get('feed:read', {}), acks = UC.store.get('feed:ack', {});
        var rows = res[0].filter(function (a) {
          return a.status === 'published' && (user.role !== 'professor' || a.authorId === user.id);
        });
        if (!rows.length) { return UC.ui.state('#stats', 'empty', { title: t('admin.analytics.empty') }); }
        // Share of students who opened (or acknowledged) the announcement.
        function rate(id, stores) {
          var n = students.filter(function (s) {
            return stores.some(function (store) { return (store[s.id] || []).indexOf(id) > -1; });
          }).length;
          return students.length ? Math.round(n / students.length * 100) : 0;
        }
        var data = rows.map(function (a) {
          return { a: a, read: rate(a.id, [reads, acks]), ack: a.requireAck ? rate(a.id, [acks]) : null };
        });
        function average(values) {
          return values.length ? Math.round(values.reduce(function (s, v) { return s + v; }, 0) / values.length) + '%' : '—';
        }
        function bar(key, value) {
          return value === null ? '' : '<div class="poll-bar"><span>' + k(key) + ' ' + value + '%</span><progress max="100" value="' + value + '"></progress></div>';
        }
        UC.ui.render('#stats', '<div class="dash-stats">' + stat('sent', data.length) +
          stat('avgRead', average(data.map(function (d) { return d.read; }))) +
          stat('acked', average(data.filter(function (d) { return d.ack !== null; }).map(function (d) { return d.ack; }))) + '</div>' +
          '<p class="text-2">' + k('note') + '</p>' + data.map(function (d) {
            return '<article class="card ann-detail"><strong>' + esc(d.a.title) + '</strong>' + bar('read', d.read) + bar('acked', d.ack) + '</article>';
          }).join(''));
      }).catch(function () { UC.ui.state('#stats', 'error'); });
    }
    $('#page-content').on('click', '[data-action="retry"]', load);
    load();
  });
})(jQuery, window.UC);
