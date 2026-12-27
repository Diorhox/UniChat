(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), items = [], tab = 'top';
    var tag = String(UC.util.qs.get('tag') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');

    function followed() { return UC.store.get('feed:topics', {})[user.id] || []; }
    function draw() {
      var on = followed().indexOf(tag) > -1;
      $('#topic-name').text('#' + tag);
      $('[data-action="follow"]').text(t(on ? 'feed.topic.following' : 'feed.topic.follow')).attr('aria-pressed', on);
      UC.ui.render('#topic-tabs', UC.ui.segmented(['top', 'latest', 'official'].map(function (k) { return { key: k, label: t('feed.topic.' + k) }; }), tab));
      var list = items.filter(function (i) { return tab !== 'official' || i.official; }).sort(function (a, b) {
        return (tab === 'top' && b.score - a.score) || b.date.localeCompare(a.date);
      });
      if (!list.length) { return UC.ui.state('#topic-list', 'empty', { title: t('feed.topic.empty') }); }
      UC.ui.render('#topic-list', list.map(function (i) {
        var title = i.official ? '<strong>' + esc(i.title) + '</strong>' : '<a href="post.html?id=' + encodeURIComponent(i.id) + '">' + esc(i.title) + '</a>';
        return '<article class="card saved-row"><div>' + title + '</div>' + (i.official ? UC.ui.officialBadge() : UC.ui.communityBadge()) + '</article>';
      }).join(''));
    }
    function load() {
      UC.ui.state('#topic-list', 'loading');
      Promise.all([UC.api.collection('announcements').list(), UC.api.collection('posts').list()]).then(function (res) {
        var hash = new RegExp('(^|\\s)#' + tag + '(?![a-z0-9_-])', 'i');
        items = res[0].filter(function (a) { return a.status === 'published' && a.category === tag; })
          .map(function (a) { return { id: a.id, title: a.title, date: a.createdAt, score: 0, official: true }; })
          .concat(res[1].filter(function (p) { return tag && hash.test(p.body); })
            .map(function (p) { return { id: p.id, title: p.body, date: p.createdAt, score: p.likes.length, official: false }; }));
        draw();
      }).catch(function () { UC.ui.state('#topic-list', 'error'); });
    }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-seg]', function () { tab = $(this).data('seg'); draw(); })
      .on('click', '[data-action="follow"]', function () {
        UC.store.update('feed:topics', function (o) {
          var mine = o[user.id] || [];
          o[user.id] = mine.indexOf(tag) > -1 ? mine.filter(function (x) { return x !== tag; }) : mine.concat(tag);
          return o;
        }, {});
        draw();
      });
    load();
  });
})(jQuery, window.UC);
