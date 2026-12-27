(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), id = UC.util.qs.get('id');
    var post, users = {}, sort = 'top', replyTo = null;

    function author(uid) { return users[uid] || { name: '?', role: 'student' }; }
    function btn(label, action, variant) {
      return UC.ui.button(label, { variant: variant || 'ghost', size: 'sm', attrs: { 'data-action': action } });
    }
    function verified(c) {
      return post.type === 'question' && ['staff', 'professor'].indexOf(author(c.authorId).role) > -1;
    }
    function comment(c) {
      var a = author(c.authorId);
      var own = c.authorId === user.id;
      return '<div class="feed-comment' + (c.parentId ? ' feed-comment--reply' : '') + (verified(c) ? ' feed-comment--verified' : '') + '" data-cid="' + esc(c.id) + '">' +
        '<strong>' + esc(a.name) + '</strong> ' + UC.ui.roleChip(a.role) +
        (verified(c) ? ' ' + UC.ui.chip(t('feed.detail.verified'), { tone: 'success', icon: 'check' }) : '') +
        '<p class="feed-card__body">' + esc(c.body) + '</p>' +
        btn(t('feed.detail.upvote') + ' (' + c.votes.length + ')', 'vote', c.votes.indexOf(user.id) > -1 ? 'tonal' : 'ghost') +
        btn(t('feed.detail.reply'), 'reply') +
        (own || UC.auth.can('moderate') ? btn(t(own ? 'feed.detail.delete' : 'feed.detail.remove'), 'delete') : '') + '</div>';
    }
    function draw() {
      var all = post.comments;
      var order = function (a, b) {
        return (verified(b) - verified(a)) || (sort === 'top' && b.votes.length - a.votes.length) || b.createdAt.localeCompare(a.createdAt);
      };
      var list = all.filter(function (c) { return !c.parentId; }).sort(order).map(function (c) {
        return comment(c) + all.filter(function (r) { return r.parentId === c.id; }).map(comment).join('');
      }).join('');
      var target = all.filter(function (c) { return c.id === replyTo; })[0];
      var draft = $('#comment-body').val() || '';
      UC.ui.render('#post-view',
        '<article class="card feed-card feed-card--community"><header class="feed-card__head">' + UC.ui.avatar(author(post.authorId)) +
        '<strong class="feed-card__who">' + esc(author(post.authorId).name) + '</strong>' + UC.ui.communityBadge() + '</header>' +
        '<p class="feed-card__body">' + esc(post.body) + '</p></article>' +
        '<section class="card feed-card feed-card--community"><header class="feed-card__head"><h2 class="feed-card__who feed-card__title">' +
        esc(t('feed.detail.comments')) + ' (' + all.length + ')</h2>' + btn(t('feed.detail.' + sort), 'sort') + '</header>' + list + '</section>' +
        '<div class="field"><label for="comment-body">' + esc(target ? t('feed.detail.replying') + ' ' + author(target.authorId).name : t('feed.detail.write')) + '</label>' +
        '<textarea id="comment-body" class="textarea" rows="3" maxlength="1000"></textarea></div>' +
        UC.ui.button(t('feed.detail.send'), { attrs: { 'data-action': 'send' } }));
      $('#comment-body').val(draft);
    }
    function save(comments) {
      return UC.api.collection('posts').update(id, { comments: comments }).then(function () { post.comments = comments; draw(); })
        .catch(function () { UC.ui.toast(t('state.error.title'), { type: 'error' }); });
    }
    function load() {
      UC.ui.state('#post-view', 'loading');
      Promise.all([UC.api.collection('posts').list(), UC.api.collection('users').list()]).then(function (res) {
        res[1].forEach(function (u) { users[u.id] = u; });
        post = res[0].filter(function (p) { return p.id === id; })[0];
        if (!post) { return UC.ui.state('#post-view', 'empty', { title: t('feed.detail.missing') }); }
        post.comments = post.comments || [];
        draw();
      }).catch(function () { UC.ui.state('#post-view', 'error'); });
    }
    function cid(el) { return $(el).closest('[data-cid]').data('cid'); }

    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-action="sort"]', function () { sort = sort === 'top' ? 'newest' : 'top'; draw(); })
      .on('click', '[data-action="reply"]', function () {
        var c = post.comments.filter(function (x) { return x.id === cid(this); }, this)[0];
        replyTo = c.parentId || c.id; draw(); $('#comment-body').trigger('focus');
      })
      .on('click', '[data-action="vote"]', function () {
        var target = cid(this);
        save(post.comments.map(function (c) {
          if (c.id !== target) { return c; }
          var votes = c.votes.indexOf(user.id) > -1 ? c.votes.filter(function (u) { return u !== user.id; }) : c.votes.concat(user.id);
          return $.extend({}, c, { votes: votes });
        }));
      })
      .on('click', '[data-action="delete"]', function () {
        var target = cid(this);
        UC.ui.confirm({ title: t('feed.detail.confirm'), danger: true }).then(function (yes) {
          if (yes) { replyTo = null; save(post.comments.filter(function (c) { return c.id !== target && c.parentId !== target; })); }
        });
      })
      .on('click', '[data-action="send"]', function () {
        var body = $('#comment-body').val().trim();
        if (!body) { return $('#comment-body').trigger('focus'); }
        var next = post.comments.concat({ id: UC.util.uid('c'), parentId: replyTo, authorId: user.id, body: body, votes: [], createdAt: UC.util.isoNow() });
        $('#comment-body').val(''); replyTo = null; save(next);
      });
    load();
  });
})(jQuery, window.UC);
