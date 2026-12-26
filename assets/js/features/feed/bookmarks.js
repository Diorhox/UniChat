(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var items = [], tab = 'all', query = '';

    $('#saved-search').attr('placeholder', t('feed.saved.search'));
    function saved() { return items.filter(function (i) { return UC.bookmarks.has({ type: i.type, id: i.id }); }); }
    function draw() {
      var all = saved();
      var tabs = ['all', 'announcement', 'post'].map(function (k) {
        var n = all.filter(function (i) { return k === 'all' || i.type === k; }).length;
        return { key: k, label: t('feed.saved.' + k) + ' (' + n + ')' };
      });
      UC.ui.render('#saved-tabs', UC.ui.segmented(tabs, tab));
      var list = all.filter(function (i) {
        return (tab === 'all' || i.type === tab) && i.title.toLowerCase().indexOf(query) > -1;
      });
      if (!list.length) { return UC.ui.state('#saved-list', 'empty', { title: t('feed.saved.empty') }); }
      UC.ui.render('#saved-list', list.map(function (i) {
        var title = i.type === 'post' ? '<a href="post.html?id=' + encodeURIComponent(i.id) + '">' + esc(i.title) + '</a>' : '<strong>' + esc(i.title) + '</strong>';
        return '<article class="card saved-row" data-id="' + esc(i.id) + '" data-type="' + i.type + '"><div>' + title + '</div>' +
          (i.type === 'post' ? UC.ui.communityBadge() : UC.ui.officialBadge()) +
          UC.ui.button(t('feed.saved.remove'), { variant: 'ghost', size: 'sm', attrs: { 'data-action': 'remove' } }) + '</article>';
      }).join(''));
    }
    function load() {
      UC.ui.state('#saved-list', 'loading');
      Promise.all([UC.api.collection('announcements').list(), UC.api.collection('posts').list()]).then(function (res) {
        items = res[0].map(function (a) { return { type: 'announcement', id: a.id, title: a.title }; })
          .concat(res[1].map(function (p) { return { type: 'post', id: p.id, title: p.body }; }));
        draw();
      }).catch(function () { UC.ui.state('#saved-list', 'error'); });
    }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-seg]', function () { tab = $(this).data('seg'); draw(); })
      .on('input', '#saved-search', function () { query = this.value.trim().toLowerCase(); draw(); })
      .on('click', '[data-action="remove"]', function () {
        var $row = $(this).closest('[data-id]');
        UC.bookmarks.toggle({ type: $row.data('type'), id: $row.data('id') }); draw();
      });
    load();
  });
})(jQuery, window.UC);
