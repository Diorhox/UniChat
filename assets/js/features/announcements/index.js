(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), rows = [], tab = 'all';
    var category = UC.util.qs.get('category') || '';

    function mine(key) { return UC.store.get(key, {})[user.id] || []; }
    function add(key, ids) {
      UC.store.update(key, function (o) { o[user.id] = (o[user.id] || []).concat(ids); return o; }, {});
    }
    function unread(a) { return mine('feed:read').concat(mine('feed:ack')).indexOf(a.id) < 0; }
    function needs(a) { return a.requireAck && mine('feed:ack').indexOf(a.id) < 0; }
    var filters = {
      all: function () { return true; },
      unread: unread,
      needs: needs,
      saved: function (a) { return UC.bookmarks.has({ type: 'announcement', id: a.id }); }
    };

    function draw() {
      UC.ui.render('#ann-tabs', UC.ui.segmented(Object.keys(filters).map(function (k) {
        return { key: k, label: t('announcements.center.' + k) + ' (' + rows.filter(filters[k]).length + ')' };
      }), tab));
      var list = rows.filter(function (a) { return filters[tab](a) && (!category || a.category === category); })
        .sort(function (a, b) { return (b.pinned - a.pinned) || b.createdAt.localeCompare(a.createdAt); });
      if (!list.length) { return UC.ui.state('#ann-list', 'empty', { title: t('announcements.center.empty') }); }
      UC.ui.render('#ann-list', list.map(function (a) {
        return '<button type="button" class="card ann-row' + (unread(a) ? ' ann-row--unread' : '') + (a.pinned ? ' ann-row--pinned' : '') + '" data-id="' + esc(a.id) + '">' +
          UC.ui.chip(t('feed.category.' + a.category), { tone: 'gold' }) +
          (a.pinned ? UC.ui.chip(t('announcements.center.pinned')) : '') +
          (needs(a) ? UC.ui.chip(t('announcements.center.needs'), { tone: 'warning' }) : '') +
          '<span class="text-2">' + esc(new Date(a.createdAt).toLocaleDateString(document.documentElement.lang, { day: 'numeric', month: 'short' })) + '</span>' +
          '<strong>' + esc(a.title) + '</strong></button>';
      }).join(''));
    }
    function open(id) {
      var a = rows.filter(function (r) { return r.id === id; })[0];
      var actions = [{ label: t('common.close') }];
      if (needs(a)) {
        actions.push({ label: t('announcements.center.ack'), variant: 'primary', onClick: function () { add('feed:ack', a.id); draw(); } });
      }
      UC.ui.modal.open({ title: a.title, html: '<p>' + esc(a.body) + '</p>', actions: actions });
      add('feed:read', a.id); draw();
    }
    function load() {
      UC.ui.state('#ann-list', 'loading');
      UC.api.collection('announcements').list().then(function (res) {
        rows = res.filter(function (a) { return a.status === 'published'; });
        var cats = rows.map(function (a) { return a.category; }).filter(function (c, i, all) { return all.indexOf(c) === i; });
        $('#ann-category').html('<option value="">' + esc(t('announcements.center.categories')) + '</option>' + cats.map(function (c) {
          return '<option value="' + esc(c) + '">' + esc(t('feed.category.' + c)) + '</option>';
        }).join('')).val(category);
        draw();
      }).catch(function () { UC.ui.state('#ann-list', 'error'); });
    }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-seg]', function () { tab = $(this).data('seg'); draw(); })
      .on('change', '#ann-category', function () { category = this.value; UC.util.qs.set({ category: category }); draw(); })
      .on('click', '[data-action="read-all"]', function () { add('feed:read', rows.map(function (a) { return a.id; })); draw(); })
      .on('click', '.ann-row', function () { open($(this).data('id')); });
    load();
  });
})(jQuery, window.UC);
