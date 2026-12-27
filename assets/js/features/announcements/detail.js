(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), id = UC.util.qs.get('id'), rows = [], users = {}, item;

    function mine(key) { return UC.store.get(key, {})[user.id] || []; }
    function add(key, value) {
      UC.store.update(key, function (o) { o[user.id] = (o[user.id] || []).concat(value); return o; }, {});
    }
    function date(iso) {
      return new Date(iso).toLocaleDateString(document.documentElement.lang, { day: 'numeric', month: 'long', year: 'numeric' });
    }
    function ackBlock() {
      if (!item.requireAck) { return ''; }
      if (mine('feed:ack').indexOf(item.id) > -1) {
        var stamp = mine('announcements:ackAt').filter(function (x) { return x.id === item.id; })[0];
        return UC.ui.chip(t('announcements.detail.ackedOn') + (stamp ? ' ' + date(stamp.at) : ''), { tone: 'success', icon: 'check' });
      }
      return '<div class="ann-detail__ack"><label><input type="checkbox" id="ann-confirm"> ' + esc(t('announcements.detail.confirm')) + '</label>' +
        UC.ui.button(t('announcements.center.ack'), { icon: 'check', attrs: { 'data-action': 'ack', disabled: true } }) + '</div>';
    }
    function draw() {
      var author = users[item.authorId] || { name: '?', role: 'staff' };
      var mark = UC.bookmarks.has({ type: 'announcement', id: item.id });
      var related = rows.filter(function (r) { return r.id !== item.id; }).slice(0, 3).map(function (r) {
        return '<a href="detail.html?id=' + encodeURIComponent(r.id) + '">' + esc(r.title) + '</a>';
      }).join('');
      UC.ui.render('#ann-view',
        '<article class="card ann-detail"><div>' + UC.ui.officialBadge() + ' ' + UC.ui.chip(t('feed.category.' + item.category), { tone: 'gold' }) + '</div>' +
        '<h1 class="ann__title">' + esc(item.title) + '</h1>' +
        '<div>' + UC.ui.avatar(author) + ' <strong>' + esc(author.name) + '</strong> ' + UC.ui.roleChip(author.role) +
        '<div class="text-2">' + esc(date(item.createdAt) + ' · ' + t('announcements.detail.audience') + ': ' + item.audience.join(', ')) + '</div></div>' +
        '<p class="ann-detail__body">' + esc(item.body) + '</p>' + ackBlock() +
        '<div>' + UC.ui.button(t(mark ? 'feed.home.saved' : 'feed.home.save'), { variant: 'ghost', size: 'sm', attrs: { 'data-action': 'bookmark' } }) + '</div></article>' +
        (related ? '<aside class="card ann-detail"><h2>' + esc(t('announcements.detail.related')) + '</h2>' + related + '</aside>' : ''));
    }
    function load() {
      UC.ui.state('#ann-view', 'loading');
      Promise.all([UC.api.collection('announcements').list({ sort: '-createdAt' }), UC.api.collection('users').list()]).then(function (res) {
        res[1].forEach(function (u) { users[u.id] = u; });
        rows = res[0].filter(function (a) { return a.status === 'published'; });
        item = rows.filter(function (a) { return a.id === id; })[0];
        if (!item) { return UC.ui.state('#ann-view', 'empty', { title: t('announcements.detail.missing') }); }
        if (mine('feed:read').indexOf(id) < 0) { add('feed:read', id); }
        draw();
      }).catch(function () { UC.ui.state('#ann-view', 'error'); });
    }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('change', '#ann-confirm', function () { $('[data-action="ack"]').prop('disabled', !this.checked); })
      .on('click', '[data-action="ack"]', function () {
        add('feed:ack', item.id); add('announcements:ackAt', { id: item.id, at: UC.util.isoNow() }); draw();
      })
      .on('click', '[data-action="bookmark"]', function () { UC.bookmarks.toggle({ type: 'announcement', id: item.id }); draw(); });
    load();
  });
})(jQuery, window.UC);
