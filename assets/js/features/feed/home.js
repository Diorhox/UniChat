(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), rows = [], posts = [], users = {};
    var LANES = ['official', 'community', 'my-courses'];
    var lane = UC.util.qs.get('lane');
    var oldest = UC.util.qs.get('sort') === 'oldest';
    if (LANES.indexOf(lane) < 0) { lane = 'official'; }

    function saved(key) { return UC.store.get(key, {})[user.id] || []; }
    function remember(key, id) {
      UC.store.update(key, function (o) {
        o[user.id] = (o[user.id] || []).concat(id); return o;
      }, {});
    }
    function date(iso) {
      return new Date(iso).toLocaleDateString(document.documentElement.lang, { day: 'numeric', month: 'short' });
    }

    function postCard(p) {
      var author = users[p.authorId] || { name: '?', role: 'student' };
      var liked = p.likes.indexOf(user.id) > -1;
      var mark = UC.bookmarks.has({ type: 'post', id: p.id });
      return '<article class="card feed-card feed-card--community" data-id="' + esc(p.id) + '">' +
        '<header class="feed-card__head">' + UC.ui.avatar(author) +
        '<div class="feed-card__who"><strong>' + esc(author.name) + '</strong><div class="text-2">' +
        esc(date(p.createdAt)) + ' · ' + esc(t('feed.visibility.' + p.visibility)) + '</div></div>' + UC.ui.communityBadge() + '</header>' +
        '<p class="feed-card__body">' + esc(p.body).replace(/(^|\s)#([a-z0-9_-]+)/gi, function (m, gap, tag) {
          return gap + '<a href="topic.html?tag=' + tag.toLowerCase() + '">#' + tag + '</a>';
        }) + '</p><footer class="feed-card__foot">' +
        '<a href="post.html?id=' + encodeURIComponent(p.id) + '">' + esc(t('feed.detail.comments')) + ' (' + (p.comments || []).length + ')</a>' +
        UC.ui.button(t('feed.post.like') + ' (' + p.likes.length + ')', { variant: liked ? 'tonal' : 'ghost', size: 'sm', attrs: { 'data-action': 'like', 'aria-pressed': String(liked) } }) +
        UC.ui.button(t(mark ? 'feed.home.saved' : 'feed.home.save'), { variant: 'ghost', size: 'sm', attrs: { 'data-action': 'save-post', 'aria-pressed': String(mark) } }) +
        '</footer></article>';
    }

    function compose() {
      var options = ['university', 'faculty', 'year'].filter(function (v) { return v !== 'year' || user.year; })
        .map(function (v) { return '<option value="' + v + '"' + (v === 'faculty' ? ' selected' : '') + '>' + esc(t('feed.visibility.' + v)) + '</option>'; }).join('');
      var m = UC.ui.modal.open({
        title: t('feed.post.create'),
        html: '<div class="field"><label for="post-vis">' + esc(t('feed.post.visibleTo')) + '</label><select id="post-vis" class="select">' + options + '</select></div>' +
          '<div class="field"><label for="post-body">' + esc(t('feed.post.text')) + '</label><textarea id="post-body" class="textarea" rows="5" maxlength="1000" autofocus></textarea>' +
          '<span class="field__error" aria-live="polite"></span><small class="text-2" id="post-count">0 / 1000</small></div>',
        actions: [
          { label: t('common.cancel') },
          { label: t('feed.post.publish'), variant: 'primary', onClick: function () {
            var $body = $('#post-body'), body = $body.val().trim();
            if (!body) { UC.ui.fieldError($body.closest('.field'), t('feed.post.required')); return false; }
            UC.api.collection('posts').create({ authorId: user.id, body: body, visibility: $('#post-vis').val(), likes: [], createdAt: UC.util.isoNow() })
              .then(function () {
                lane = 'community'; UC.util.qs.set({ lane: lane }); load();
                UC.ui.toast(t('feed.post.published'), { type: 'success' });
              }).catch(function () { UC.ui.toast(t('state.error.title'), { type: 'error' }); });
          } }
        ]
      });
      $(m.el).on('input', '#post-body', function () { $('#post-count').text(this.value.length + ' / 1000'); });
    }

    function card(a) {
      var author = users[a.authorId] || { name: '?', role: 'staff' };
      var ack = saved('feed:ack').indexOf(a.id) > -1;
      var mark = UC.bookmarks.has({ type: 'announcement', id: a.id });
      return '<article class="card feed-card" data-id="' + esc(a.id) + '">' +
        '<header class="feed-card__head">' + UC.ui.avatar(author) +
        '<div class="feed-card__who"><strong>' + esc(author.name) + '</strong> ' + UC.ui.roleChip(author.role) +
        '<div class="text-2">' + esc(date(a.createdAt)) + '</div></div>' + UC.ui.officialBadge() + '</header>' +
        '<div>' + UC.ui.chip(t('feed.category.' + a.category), { tone: 'gold' }) + ' ' +
        UC.ui.chip(a.audience.join(', '), { icon: 'users' }) + '</div>' +
        '<h2 class="feed-card__title">' + esc(a.title) + '</h2><p class="text-2">' + esc(a.body) + '</p>' +
        '<footer class="feed-card__foot">' +
        UC.ui.button(t(mark ? 'feed.home.saved' : 'feed.home.save'), { variant: 'ghost', size: 'sm', attrs: { 'data-action': 'bookmark', 'aria-pressed': String(mark) } }) +
        (a.requireAck ? UC.ui.button(t(ack ? 'feed.home.acked' : 'feed.home.ack'), { variant: 'tonal', size: 'sm', icon: 'check', attrs: { 'data-action': 'ack', disabled: ack } }) : '') +
        '</footer></article>';
    }

    function urgent() {
      var hidden = saved('feed:ack').concat(saved('feed:read'));
      var a = rows.filter(function (r) { return r.urgent && hidden.indexOf(r.id) < 0; })[0];
      $('#feed-urgent').empty();
      if (a && lane === 'official') {
        UC.ui.render('#feed-urgent', '<div class="feed-urgent" data-id="' + esc(a.id) + '"><div><strong>' + esc(t('feed.home.urgent')) + '</strong><div>' + esc(a.title) + '</div></div>' +
          UC.ui.button(t('feed.home.read'), { variant: 'danger', size: 'sm', attrs: { 'data-action': 'read' } }) + '</div>');
      }
    }

    function draw() {
      UC.ui.render('#feed-lanes', UC.ui.segmented(LANES.map(function (k) { return { key: k, label: t('feed.lane.' + k) }; }), lane));
      $('[data-action="sort"]').text(t(oldest ? 'feed.home.oldest' : 'feed.home.latest'));
      urgent();
      var list = lane === 'community' ? posts : rows.filter(function (r) { return lane === 'official' || r.category === 'course'; });
      if (oldest) { list = list.slice().reverse(); }
      if (!list.length) { return UC.ui.state('#feed-list', 'empty', { title: t('feed.home.empty') }); }
      UC.ui.render('#feed-list', list.map(lane === 'community' ? postCard : card).join(''));
    }

    function trending() {
      var count = {};
      rows.forEach(function (r) { count[r.category] = (count[r.category] || 0) + 1; });
      var top = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; }).slice(0, 6);
      UC.ui.render('#feed-trending', top.map(function (c) { return '<a href="topic.html?tag=' + encodeURIComponent(c) + '">' + UC.ui.chip('#' + t('feed.category.' + c)) + '</a>'; }).join(' '));
    }

    function load() {
      UC.ui.state('#feed-list', 'loading');
      Promise.all([
        UC.api.collection('announcements').list({ sort: '-createdAt' }),
        UC.api.collection('users').list(),
        UC.api.collection('posts').list({ sort: '-createdAt' })
      ]).then(function (res) {
        rows = res[0].filter(function (r) { return r.status === 'published'; });
        res[1].forEach(function (u) { users[u.id] = u; });
        posts = res[2];
        draw(); trending();
      }).catch(function () { UC.ui.state('#feed-list', 'error'); });
    }

    $('[data-action="compose"]').prop('hidden', ['student', 'professor'].indexOf(user.role) < 0);

    $('#page-content')
      .on('click', '[data-action="compose"]', compose)
      .on('click', '[data-action="save-post"]', function () { UC.bookmarks.toggle({ type: 'post', id: $(this).closest('[data-id]').data('id') }); draw(); })
      .on('click', '[data-action="like"]', function () {
        var id = $(this).closest('[data-id]').data('id');
        var p = posts.filter(function (x) { return x.id === id; })[0];
        var likes = p.likes.indexOf(user.id) > -1 ? p.likes.filter(function (u) { return u !== user.id; }) : p.likes.concat(user.id);
        UC.api.collection('posts').update(id, { likes: likes }).then(function () { p.likes = likes; draw(); });
      })
      .on('click', '[data-seg]', function () { lane = $(this).data('seg'); UC.util.qs.set({ lane: lane }); draw(); })
      .on('click', '[data-action="sort"]', function () { oldest = !oldest; UC.util.qs.set({ sort: oldest ? 'oldest' : 'latest' }); draw(); })
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-action="ack"]', function () { remember('feed:ack', $(this).closest('[data-id]').data('id')); draw(); })
      .on('click', '[data-action="bookmark"]', function () { UC.bookmarks.toggle({ type: 'announcement', id: $(this).closest('[data-id]').data('id') }); draw(); })
      .on('click', '[data-action="read"]', function () {
        var id = $(this).closest('[data-id]').data('id');
        var a = rows.filter(function (r) { return r.id === id; })[0];
        UC.ui.modal.open({ title: a.title, html: '<p>' + esc(a.body) + '</p>' });
        remember('feed:read', id); urgent();
      });
    load();
  });
})(jQuery, window.UC);
