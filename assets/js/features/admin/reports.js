(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), reports = [], posts = {}, tab = 'open';
    if (user.role !== 'admin') {
      return UC.ui.state('#rep-list', 'empty', { title: t('admin.dashboard.denied') });
    }
    function btn(key, variant) {
      return UC.ui.button(t('admin.reports.' + key), { variant: variant, size: 'sm', attrs: { 'data-do': key } });
    }
    function draw() {
      UC.ui.render('#rep-tabs', UC.ui.segmented(['open', 'resolved', 'dismissed'].map(function (x) {
        return { key: x, label: t('admin.reports.' + x) + ' (' + reports.filter(function (r) { return r.status === x; }).length + ')' };
      }), tab));
      var list = reports.filter(function (r) { return r.status === tab; });
      if (!list.length) { return UC.ui.state('#rep-list', 'empty', { title: t('admin.reports.empty') }); }
      UC.ui.render('#rep-list', list.map(function (r) {
        var target = posts[r.targetId];
        return '<article class="card ann-detail" data-id="' + esc(r.id) + '"><div>' + UC.ui.chip(r.reason, { tone: 'warning' }) + '</div>' +
          '<p class="ann-detail__body">' + esc(target ? target.body : r.targetType + ' · ' + r.targetId) + '</p>' +
          (r.status === 'open' ? '<div class="ann__tools">' + btn('dismiss', 'secondary') + (r.targetType === 'post' && target ? btn('remove', 'danger') : '') + '</div>' : '') + '</article>';
      }).join(''));
    }
    function load() {
      UC.ui.state('#rep-list', 'loading');
      Promise.all([UC.api.collection('reports').list({ sort: '-createdAt' }), UC.api.collection('posts').list()]).then(function (res) {
        reports = res[0]; posts = {};
        res[1].forEach(function (p) { posts[p.id] = p; });
        draw();
      }).catch(function () { UC.ui.state('#rep-list', 'error'); });
    }
    function close(id, status) {
      return UC.api.collection('reports').update(id, { status: status, resolvedBy: user.id, resolvedAt: UC.util.isoNow() }).then(function () {
        UC.audit.log({ type: status === 'resolved' ? 'content_removed' : 'report_dismissed', target: id });
        load();
      });
    }
    function fail() { UC.ui.toast(t('state.error.title'), { type: 'error' }); }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-seg]', function () { tab = $(this).data('seg'); draw(); })
      .on('click', '[data-do]', function () {
        var id = $(this).closest('[data-id]').data('id');
        var r = reports.filter(function (x) { return x.id === id; })[0];
        if ($(this).data('do') === 'dismiss') { return close(id, 'dismissed').catch(fail); }
        UC.ui.confirm({ title: t('admin.reports.confirm'), danger: true }).then(function (yes) {
          if (yes) { UC.api.collection('posts').remove(r.targetId).then(function () { return close(id, 'resolved'); }).catch(fail); }
        });
      });
    load();
  });
})(jQuery, window.UC);
