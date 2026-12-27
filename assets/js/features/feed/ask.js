(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current(), rows = [], users = {}, tab = 'newest', query = '';
    function verified(p) {
      return (p.comments || []).some(function (c) { return ['staff', 'professor'].indexOf((users[c.authorId] || {}).role) > -1; });
    }
    var filters = {
      newest: function () { return true; },
      unanswered: function (p) { return !(p.comments || []).length; },
      verified: verified,
      mine: function (p) { return p.authorId === user.id; }
    };
    function draw() {
      UC.ui.render('#ask-tabs', UC.ui.segmented(Object.keys(filters).map(function (x) { return { key: x, label: t('feed.ask.' + x) }; }), tab));
      var list = rows.filter(function (p) { return filters[tab](p) && p.body.toLowerCase().indexOf(query) > -1; });
      if (!list.length) { return UC.ui.state('#ask-list', 'empty', { title: t('feed.ask.empty') }); }
      UC.ui.render('#ask-list', list.map(function (p) {
        return '<article class="card saved-row"><div><a href="post.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.body) + '</a>' +
          '<div class="text-2">' + (p.comments || []).length + ' ' + esc(t('feed.ask.answers')) + '</div></div>' +
          (verified(p) ? UC.ui.chip(t('feed.detail.verified'), { tone: 'success', icon: 'check' }) : '') + '</article>';
      }).join(''));
    }
    function load() {
      UC.ui.state('#ask-list', 'loading');
      Promise.all([UC.api.collection('posts').list({ sort: '-createdAt' }), UC.api.collection('users').list()]).then(function (res) {
        rows = res[0].filter(function (p) { return p.type === 'question'; });
        res[1].forEach(function (u) { users[u.id] = u; });
        draw();
      }).catch(function () { UC.ui.state('#ask-list', 'error'); });
    }
    function ask() {
      UC.ui.modal.open({
        title: t('feed.ask.button'),
        html: '<div class="field"><label for="ask-body">' + esc(t('feed.ask.question')) + '</label><textarea id="ask-body" class="textarea" rows="4" maxlength="1000" autofocus></textarea><span class="field__error" aria-live="polite"></span></div>',
        actions: [{ label: t('common.cancel') }, { label: t('feed.ask.publish'), variant: 'primary', onClick: function () {
          var body = $('#ask-body').val().trim();
          if (!body) { UC.ui.fieldError($('#ask-body').closest('.field'), t('feed.ask.required')); return false; }
          UC.api.collection('posts').create({ authorId: user.id, type: 'question', body: body, visibility: 'university', likes: [], comments: [], createdAt: UC.util.isoNow() })
            .then(load).catch(function () { UC.ui.toast(t('state.error.title'), { type: 'error' }); });
        } }]
      });
    }
    $('#ask-search').attr('placeholder', t('feed.ask.search'));
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-action="ask"]', ask)
      .on('click', '[data-seg]', function () { tab = $(this).data('seg'); draw(); })
      .on('input', '#ask-search', function () { query = this.value.trim().toLowerCase(); draw(); });
    load();
  });
})(jQuery, window.UC);
