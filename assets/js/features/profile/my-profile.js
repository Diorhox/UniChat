(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, esc = UC.util.esc, TABS = ['posts', 'about', 'courses', 'groups', 'badges'];
  UC.ready(function () {
    var me = UC.auth.current(), id = UC.util.qs.get('id') || me.id, own = id === me.id;
    var tab = TABS.indexOf(UC.util.qs.get('tab')) > -1 ? UC.util.qs.get('tab') : 'posts', d = {};
    function list(name, opts) { return UC.api.collection(name).list(opts); }
    function empty() { return '<p class="card pf-card text-2">' + esc(t('profile.p.empty')) + '</p>'; }
    function card(title, body) { return '<section class="card pf-card"><h2>' + esc(title) + '</h2>' + body + '</section>'; }
    function about(u) {
      var link = (u.link || '').replace(/^https?:\/\//, '');
      return card(t('profile.p.about'), '<p>' + esc(u.bio || t('profile.p.empty')) + '</p><div class="pf-row">' +
        (u.interests || []).map(function (i) { var k = 'auth.onb.int.' + i, v = t(k); return '<span class="chip">' + esc(v === k ? i : v) + '</span>'; }).join('') + '</div>' +
        (link ? '<a href="https://' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(link) + '</a>' : ''));
    }
    function courses() {
      return d.courses.length ? card(t('profile.p.courses'), d.courses.map(function (c) { return '<div><strong>' + esc(c.name) + '</strong><div class="text-2">' + esc(c.code) + '</div></div>'; }).join('')) : empty();
    }
    function groups() {
      return d.groups.length ? card(t('profile.p.groups'), d.groups.map(function (g) {
        return '<a class="pf-row" href="../chat/study-groups.html">' + UC.ui.avatar(g, { size: 32 }) + '<span><strong>' + esc(g.name) + '</strong><br><small>' + esc(t('profile.p.members', { n: g.members.length + (g.extra || 0) })) + '</small></span></a>';
      }).join('')) : empty();
    }
    function panel(u) {
      if (tab === 'about') { return about(u); }
      if (tab === 'courses') { return courses(); }
      if (tab === 'groups') { return groups(); }
      if (tab === 'badges') { return u.verified ? card(t('profile.p.badges'), '<span class="chip chip--success">' + esc(t('profile.p.verified')) + '</span>') : empty(); }
      return d.posts.length ? d.posts.map(function (p) {
        return '<article class="card feed-card"><header class="feed-card__head">' + UC.ui.avatar(u) + '<div class="feed-card__who"><strong>' + esc(u.name) + '</strong><div class="text-2">' + esc(UC.util.formatDate(p.createdAt)) + '</div></div></header>' +
          '<p class="feed-card__body">' + esc(p.body) + '</p><footer class="feed-card__foot"><span>' + esc(t('profile.p.likes')) + ': ' + p.likes.length + '</span><a href="../feed/post.html?id=' + encodeURIComponent(p.id) + '">' + esc(t('profile.p.comments')) + ' (' + (p.comments || []).length + ')</a></footer></article>';
      }).join('') : empty();
    }
    function draw() {
      var u = d.user, following = (me.following || []).indexOf(id) > -1;
      var teaches = /^(professor|staff)$/.test(UC.auth.needsVerification(u) ? u.requestedRole : u.role);
      var line = [!teaches && u.program, !teaches && u.year && (Number(u.year) ? t('profile.p.yearN', { n: u.year }) : u.year), u.faculty].filter(Boolean).join(' · ');
      var message = '<a class="btn btn--secondary" href="../chat/chat-hub.html?to=' + encodeURIComponent(id) + '">' + esc(t('profile.p.message')) + '</a>';
      var actions = own ? '<a class="btn btn--primary" href="edit-profile.html">' + esc(t('profile.p.edit')) + '</a>' :
        message + '<button class="btn btn--primary" type="button" id="follow" aria-pressed="' + following + '">' + esc(t(following ? 'profile.p.following' : 'profile.p.follow')) + '</button>';
      var verify = own && UC.auth.needsVerification(u) ? '<div class="card pf-card pf-verify"><p>' + esc(t('profile.p.verifyText')) + '</p><a class="btn btn--primary" href="../auth/role-verification.html">' + esc(t('profile.p.verify')) + '</a></div>' : '';
      $('#profile').html(verify + '<header class="card pf-preview"><div class="pf-cover"></div><div class="pf-head">' + UC.ui.avatar(u, { size: 96 }) +
        '<div class="pf-grow"><h1>' + esc(u.name) + ' ' + UC.ui.roleChip(u.role) + (u.verified ? ' <span class="chip chip--success">' + esc(t('profile.p.verified')) + '</span>' : '') + '</h1><p class="text-2">' + esc(line) + '</p></div><div class="pf-row">' + actions + '</div></div></header>' +
        '<nav class="pf-tabs">' + TABS.map(function (x) { return '<a href="?id=' + encodeURIComponent(id) + '&tab=' + x + '"' + (x === tab ? ' aria-current="page"' : '') + '>' + esc(t('profile.p.' + x)) + '</a>'; }).join('') + '</nav>' +
        '<div class="pf"><div class="pf-side">' + panel(u) + '</div><aside class="pf-side">' + about(u) +
        '<div class="card pf-card pf-stats">' + ['courses', 'groups', 'posts'].map(function (k) { return '<div><strong>' + d[k].length + '</strong><small>' + esc(t('profile.p.' + k)) + '</small></div>'; }).join('') + '</div>' +
        (tab === 'courses' ? '' : courses()) + (tab === 'groups' ? '' : groups()) + '</aside></div>');
    }
    function load() {
      UC.ui.state('#profile', 'loading', { skeleton: 'cards', count: 2 });
      Promise.all([list('users', { where: { id: id } }), list('posts', { sort: '-createdAt' }), list('courseSpaces'), list('chatProfiles', { where: { id: id } }), list('groups')]).then(function (r) {
        var u = r[0][0];
        if (!u) { return UC.ui.state('#profile', 'empty', { title: t('profile.p.missing') }); }
        var pv = u.privacy || {};
        if (!own && (pv.profileVisibility === 'private' || (pv.profileVisibility === 'faculty' && u.faculty !== me.faculty))) { return UC.ui.state('#profile', 'empty', { title: t('profile.p.private') }); }
        var codes = !own && pv.showCourses === false ? [] : (r[3][0] || {}).courses || [];
        d = { user: u, posts: r[1].filter(function (p) { return p.authorId === id; }), courses: r[2].filter(function (c) { return codes.indexOf(c.code) > -1; }),
          groups: r[4].filter(function (g) { return g.members.indexOf(id) > -1; }) };
        draw();
      }).catch(function () { UC.ui.state('#profile', 'error'); });
    }
    $('#profile').on('click', '[data-action="retry"]', load).on('click', '#follow', function () {
      var f = me.following || [], next = f.indexOf(id) > -1 ? f.filter(function (x) { return x !== id; }) : f.concat(id);
      UC.api.collection('users').update(me.id, { following: next }).then(function () { me.following = next; draw(); })
        .catch(function () { UC.ui.toast(t('state.error.text'), { type: 'error' }); });
    });
    $(document).on('uc:lang', function () { if (d.user) { draw(); } });
    load();
  });
})(jQuery, window.UC);
