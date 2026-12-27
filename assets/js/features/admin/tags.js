(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), announcements = [], posts = [];
    var CATEGORIES = ['exams', 'enrollment', 'scholarships', 'events', 'course', 'urgent'];
    var KEY = 'admin:hiddenCategories';
    if (['staff', 'admin'].indexOf(user.role) < 0) {
      return UC.ui.state('#tags-view', 'empty', { title: t('admin.dashboard.denied') });
    }
    function draw() {
      var hidden = UC.store.get(KEY, []);
      var rows = CATEGORIES.map(function (c) {
        var uses = announcements.filter(function (a) { return a.category === c; }).length;
        // "urgent" is not offered in the composer's category list, so it has nothing to hide.
        var toggle = c === 'urgent' ? '' : UC.ui.button(t(hidden.indexOf(c) > -1 ? 'admin.tags.show' : 'admin.tags.hide'), { variant: 'ghost', size: 'sm', attrs: { 'data-cat': c } });
        return '<div class="saved-user">' + UC.ui.chip(t('feed.category.' + c), { tone: 'gold' }) +
          '<span class="saved-user__who text-2">' + uses + ' ' + esc(t('admin.tags.uses')) + '</span>' + toggle + '</div>';
      }).join('');
      var count = {};
      posts.forEach(function (p) {
        (p.body.match(/(^|\s)#[a-z0-9_-]+/gi) || []).forEach(function (m) {
          var tag = m.trim().slice(1).toLowerCase();
          count['#' + tag] = (count['#' + tag] || 0) + 1;
        });
      });
      var tags = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; }).map(function (tag) {
        return '<a href="../feed/topic.html?tag=' + encodeURIComponent(tag.slice(1)) + '">' + UC.ui.chip(tag + ' · ' + count[tag]) + '</a>';
      }).join(' ');
      UC.ui.render('#tags-view', '<section class="card ann-detail"><h2>' + esc(t('admin.tags.categories')) + '</h2>' + rows + '</section>' +
        '<section class="card ann-detail"><h2>' + esc(t('admin.tags.tags')) + '</h2><div>' + (tags || '<p class="text-2">' + esc(t('admin.tags.none')) + '</p>') + '</div></section>');
    }
    function load() {
      UC.ui.state('#tags-view', 'loading');
      Promise.all([UC.api.collection('announcements').list(), UC.api.collection('posts').list()]).then(function (res) {
        announcements = res[0]; posts = res[1]; draw();
      }).catch(function () { UC.ui.state('#tags-view', 'error'); });
    }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-cat]', function () {
        var c = $(this).data('cat'), hidden = UC.store.get(KEY, []);
        UC.store.set(KEY, hidden.indexOf(c) > -1 ? hidden.filter(function (x) { return x !== c; }) : hidden.concat(c));
        draw();
      });
    load();
  });
})(jQuery, window.UC);
