(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $root = $('#clubs-root');
    if (!$root.length) { return; }
    var clubApi = UC.api.collection('clubs');
    var eventApi = UC.api.collection('events');
    var groupApi = UC.api.collection('groups');
    var user = UC.auth.current() || {};
    var t = UC.i18n.t;
    var categories = ['technology', 'culture', 'career', 'community'];
    var colors = ['sky', 'peach', 'mint', 'lilac'];

    function esc(value) { return UC.util.esc(value); }
    function i(key, values) { return t('campusClubs.' + key, values); }
    function paint(html) { $root.html(html); UC.icon.apply($root); }
    function categoryName(key) { return i('categories.' + key); }
    function themeColor(color) { return colors.indexOf(color) > -1 ? color : 'sky'; }
    function follows() { return UC.store.get('clubFollows:' + (user.id || 'anon'), {}); }
    function pageHeader(title, subtitle, action) {
      return '<header class="campus-events__page-head"><div><h1>' + esc(title) + '</h1><p>' + esc(subtitle) +
        '</p></div>' + (action || '') + '</header>';
    }
    function button(text, action, cls, data) {
      return '<button class="btn ' + (cls || 'btn--secondary') + '" type="button" data-action="' + action +
        '"' + (data || '') + '>' + esc(text) + '</button>';
    }
    function clubUrl(id) { return 'club.html?id=' + encodeURIComponent(id); }
    function isClubPage() { return location.pathname.indexOf('club.html') > -1; }
    function loading(title) { paint('<div class="campus-events__loading" role="status">' + esc(title) + '</div>'); }
    function error(title) {
      paint('<section class="campus-events__state"><h2>' + esc(title) + '</h2>' +
        button(i('common.retry'), 'retry-clubs', 'btn--secondary') + '</section>');
    }
    function isMember(club) { return (club.members || []).indexOf(user.id) > -1; }
    function isFollowing(club) { return !!follows()[club.id]; }
    function clubCard(club) {
      return '<article class="campus-events__club-card campus-events__club-card--' + themeColor(club.color) + '">' +
        '<a class="campus-events__club-cover" href="' + clubUrl(club.id) + '"><span class="campus-events__club-mark">' +
        esc(UC.util.initials(club.name)) + '</span><span class="campus-events__category">' + esc(categoryName(club.category)) +
        '</span></a><div class="campus-events__club-copy"><h2><a href="' + clubUrl(club.id) + '">' + esc(club.name) +
        '</a></h2><p>' + esc(club.description) + '</p><div class="campus-events__club-meta"><span>' +
        esc(i('directory.members', { n: club.memberCount || (club.members || []).length })) + '</span><span>' +
        esc(club.faculty || '') + '</span></div><a class="campus-events__event-link" href="' + clubUrl(club.id) + '">' +
        esc(i('directory.view')) + ' <span aria-hidden="true">→</span></a></div></article>';
    }
    function renderDirectory(rows) {
      var category = UC.util.qs.get('category', 'all');
      var q = UC.util.qs.get('q', '');
      var tab = UC.util.qs.get('tab', 'all');
      var followed = follows();
      rows = rows.filter(function (club) {
        var search = (club.name + ' ' + club.description + ' ' + (club.tags || []).join(' ')).toLowerCase();
        return (category === 'all' || club.category === category) &&
          (tab !== 'mine' || isMember(club) || followed[club.id]) && search.indexOf(q.toLowerCase()) > -1;
      });
      var actions = '<button class="btn btn--secondary" type="button" data-action="start-club"><span data-icon="plus"></span>' +
        esc(i('directory.start')) + '</button>';
      paint(pageHeader(i('directory.title'), i('directory.subtitle'), actions) +
        '<div class="campus-events__toolbar"><label class="campus-events__search"><span data-icon="search"></span>' +
        '<span class="campus-events__sr-only">' + esc(i('directory.search')) + '</span>' +
        '<input type="search" name="club-search" value="' + esc(q) + '" placeholder="' + esc(i('directory.search')) +
        '" data-action="club-search"></label></div><div class="campus-events__chips">' +
        ['all'].concat(categories).map(function (categoryKey) {
          var label = categoryKey === 'all' ? i('directory.all') : categoryName(categoryKey);
          return '<button type="button" data-action="club-category" data-category="' + categoryKey + '" class="campus-events__chip ' +
            (category === categoryKey ? 'is-active' : '') + '">' + esc(label) + '</button>';
        }).join('') + '</div><nav class="campus-events__tabs" aria-label="' + esc(i('directory.title')) + '">' +
        ['all', 'mine'].map(function (filter) {
          return '<button type="button" data-action="club-tab" data-tab="' + filter + '" class="' +
            (tab === filter ? 'is-active' : '') + '">' + esc(filter === 'all' ? i('directory.all') : i('directory.myClubs')) +
            '</button>';
        }).join('') + '</nav>' + (rows.length ? '<div class="campus-events__club-grid">' + rows.map(clubCard).join('') +
          '</div>' : '<section class="campus-events__state"><h2>' + esc(i('directory.emptyTitle')) +
          '</h2><p>' + esc(i('directory.emptyBody')) + '</p></section>'));
    }
    function clubEvents(club) {
      return eventApi.list({ where: { clubId: club.id }, sort: 'start' }).then(function (events) {
        var upcoming = events.filter(function (item) { return new Date(item.end).getTime() >= Date.now(); });
        return upcoming.length ? '<div class="campus-events__club-events">' + upcoming.map(function (event) {
          return '<a class="campus-events__club-event" href="event-detail.html?id=' + encodeURIComponent(event.id) +
            '"><span>' + esc(UC.util.formatDate(event.start, { month: 'short' })) + '</span><div><strong>' +
            esc(event.title) + '</strong><small>' + esc(UC.util.formatDate(event.start, { weekday: true, year: true }) +
            ' · ' + UC.util.formatTime(event.start) + ' · ' + event.location) + '</small></div><span aria-hidden="true">→</span></a>';
        }).join('') + '</div>' : '<p class="campus-events__muted">' + esc(i('club.noEvents')) + '</p>';
      });
    }
    function clubContent(club, section) {
      if (section === 'about') {
        return Promise.resolve('<section class="campus-events__panel"><h2>' + esc(i('club.about')) +
          '</h2><p>' + esc(club.description) + '</p><div class="campus-events__club-tags">' +
          (club.tags || []).map(function (tag) { return '<span class="campus-events__chip">' + esc(tag) + '</span>'; }).join('') +
          '</div><p class="campus-events__muted">' + esc(club.faculty || '') + '</p></section>');
      }
      if (section === 'events') { return clubEvents(club); }
      if (section === 'members') {
        var memberIds = club.members || [];
        var allUsers = UC.api._all('users');
        var members = memberIds.map(function (id) { return allUsers.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean);
        return Promise.resolve(members.length ? '<div class="campus-events__member-grid">' + members.map(function (person) {
          return '<article class="campus-events__member"><span class="campus-events__avatar">' + esc(UC.util.initials(person.name)) +
            '</span><div><strong>' + esc(person.name) + '</strong><small>' +
            esc(person.role ? i('club.roles.' + person.role) : '') + '</small></div></article>';
        }).join('') + '</div>' : '<p class="campus-events__muted">' + esc(i('club.noMembers')) + '</p>');
      }
      var posts = club.posts || [];
      return Promise.resolve(posts.length ? '<div class="campus-events__club-posts">' + posts.map(function (post) {
        return '<article class="campus-events__panel"><div class="campus-events__post-meta">' +
          esc(UC.util.formatDate(post.date, { year: true })) + '</div><h2>' + esc(post.title) +
          '</h2><p>' + esc(post.body) + '</p></article>';
      }).join('') + '</div>' : '<section class="campus-events__panel"><h2>' + esc(i('club.postTitle')) +
        '</h2><p>' + esc(i('club.noPosts')) + '</p></section>');
    }
    function renderClub(club) {
      if (!club) { error(i('club.errorTitle')); return; }
      var member = isMember(club), following = isFollowing(club);
      var tab = UC.util.qs.get('tab', 'posts');
      var tabs = ['posts', 'events', 'members', 'about'];
      var requested = (club.waitlist || []).some(function (entry) {
        return (typeof entry === 'string' ? entry : entry.id) === user.id;
      });
      var organizer = UC.api._all('users').filter(function (person) { return person.id === club.organizerId; })[0] || {};
      var actionJoin = member ? '' : requested ?
        '<button type="button" class="btn btn--secondary" disabled>' + esc(i('club.requested')) + '</button>' :
        button(i('club.join'), 'join-club', 'btn--primary', ' data-club-id="' + esc(club.id) + '"');
      var actions = '<div class="campus-events__club-actions">' + actionJoin +
        button(following ? i('club.following') : i('club.follow'), 'follow-club', 'btn--secondary',
          ' data-club-id="' + esc(club.id) + '"') +
        button(i('club.message'), 'message-club', 'btn--secondary', ' data-club-id="' + esc(club.id) + '"') + '</div>';
      clubContent(club, tab).then(function (content) {
        paint('<a class="campus-events__back" href="clubs.html">← ' + esc(i('club.back')) + '</a>' +
          '<section class="campus-events__club-profile campus-events__club-profile--' + themeColor(club.color) +
          '"><div class="campus-events__club-banner"></div><div class="campus-events__club-profile-inner">' +
          '<span class="campus-events__club-mark campus-events__club-mark--large">' + esc(UC.util.initials(club.name)) +
          '</span><div class="campus-events__club-profile-copy"><div class="campus-events__club-title-row"><h1>' +
          esc(club.name) + '</h1><span class="campus-events__category">' + esc(categoryName(club.category)) +
          '</span></div><p>' + esc(club.description) + '</p><div class="campus-events__club-meta"><span>' +
          esc(i('club.memberCount', { n: club.memberCount || (club.members || []).length })) + '</span><span>' +
          esc(i('club.followers', { n: club.followers || 0 })) + '</span><span>' +
          esc(i('club.' + (club.joinPolicy === 'approval' ? 'approval' : 'open'))) + '</span></div></div>' +
          actions + '</div></section><div class="campus-events__club-layout"><nav class="campus-events__club-tabs">' +
          tabs.map(function (item) {
            return '<button type="button" data-action="club-section" data-tab="' + item + '" class="' +
              (tab === item ? 'is-active' : '') + '">' + esc(i('club.' + item)) + '</button>';
          }).join('') + '</nav><div class="campus-events__club-section" aria-live="polite">' + content + '</div>' +
          '<aside class="campus-events__panel campus-events__club-aside"><h2>' + esc(i('club.postTitle')) +
          '</h2><p>' + esc(i('common.organizer', { name: club.organizer || organizer.name || club.name })) + '</p>' +
          button(i('club.startDiscussion'), 'message-club', 'btn--secondary', ' data-club-id="' + esc(club.id) + '"') +
          '</aside></div>');
      }).catch(function () { error(i('club.errorTitle')); });
    }
    function render() {
      if (isClubPage()) {
        var id = UC.util.qs.get('id');
        if (!id) { error(i('club.errorTitle')); return; }
        loading(i('directory.title'));
        clubApi.get(id).then(renderClub).catch(function () { error(i('club.errorTitle')); });
      } else {
        loading(i('directory.title'));
        clubApi.list({ sort: 'name' }).then(renderDirectory).catch(function () { error(i('directory.errorTitle')); });
      }
    }
    function renderDirectoryFromStore() { renderDirectory(UC.api._all('clubs')); }
    function joinClub(id) {
      clubApi.get(id).then(function (club) {
        if (isMember(club)) { return club; }
        var groupPromise = club.groupId ? groupApi.get(club.groupId).catch(function () { return null; }) : Promise.resolve(null);
        return groupPromise.then(function (group) {
          var isApproval = club.joinPolicy === 'approval' || (group && group.privacy === 'approval');
          var listName = isApproval ? 'waitlist' : 'members';
          var list = club[listName] || [];
          if (!list.some(function (entry) { return (typeof entry === 'string' ? entry : entry.id) === user.id; })) { list.push(user.id); }
          var patch = {};
          patch[listName] = list;
          if (!isApproval) {
            club.members = club.members || [];
            if (club.members.indexOf(user.id) < 0) { club.members.push(user.id); }
            patch.members = club.members;
            patch.memberCount = (club.memberCount || 0) + 1;
          }
          var clubWrite = clubApi.update(id, patch);
          var groupWrite = group ? groupApi.update(group.id, (function () {
            var groupList = (group[listName] || []).slice();
            if (groupList.indexOf(user.id) < 0) { groupList.push(user.id); }
            var groupPatch = {}; groupPatch[listName] = groupList;
            if (!isApproval) {
              var members = (group.members || []).slice();
              if (!members.some(function (member) { return (typeof member === 'string' ? member : member.id) === user.id; })) {
                members.push({ id: user.id, role: 'member' });
              }
              groupPatch.members = members;
            }
            return groupPatch;
          })()) : Promise.resolve(null);
          return Promise.all([clubWrite, groupWrite]).then(function () {
            var message = isApproval ? i('club.joinRequest') : i('club.joined');
            UC.notify.add({ type: 'group', preferenceGroup: 'community', userId: club.organizerId, title: club.name, body: message, target: clubUrl(id) });
            UC.ui.toast(message, { type: 'success' });
          });
        });
      }).then(function () {
        if (isClubPage()) { render(); } else { renderDirectoryFromStore(); }
      }).catch(function () { error(i('club.errorTitle')); });
    }

    $('#page-content').on('click', '[data-action]', function (event) {
      var $button = $(this), action = $button.data('action');
      if (action === 'retry-clubs') { render(); }
      else if (action === 'club-category') {
        UC.util.qs.set({ category: $button.data('category') === 'all' ? '' : $button.data('category') });
        renderDirectoryFromStore();
      } else if (action === 'club-tab') {
        UC.util.qs.set({ tab: $button.data('tab') === 'all' ? '' : $button.data('tab') });
        renderDirectoryFromStore();
      } else if (action === 'club-section') {
        UC.util.qs.set({ tab: $button.data('tab') });
        render();
      } else if (action === 'start-club') {
        UC.notify.add({ type: 'group', preferenceGroup: 'community', userId: 'u_council', title: i('directory.start'), body: user.name || '', target: 'pages/campus/clubs.html' });
        UC.ui.toast(i('directory.startSent'), { type: 'success' });
      } else if (action === 'join-club') {
        joinClub($button.data('club-id'));
      } else if (action === 'follow-club') {
        var id = $button.data('club-id');
        clubApi.get(id).then(function (club) {
          var currentFollows = follows();
          var isFollowed = !currentFollows[id];
          currentFollows[id] = isFollowed;
          UC.store.set('clubFollows:' + (user.id || 'anon'), currentFollows);
          club.followers = Math.max(0, (club.followers || 0) + (isFollowed ? 1 : -1));
          return clubApi.update(id, { followers: club.followers }).then(function () {
            UC.ui.toast(isFollowed ? i('club.followed') : i('club.follow'), { type: 'success' });
            render();
          });
        }).catch(function () { error(i('club.errorTitle')); });
      } else if (action === 'message-club') {
        var clubId = $button.data('club-id');
        var club = UC.api._all('clubs').filter(function (item) { return item.id === clubId; })[0];
        if (club && club.organizerId && club.organizerId !== user.id) {
          UC.notify.add({ type: 'message', preferenceGroup: 'community', userId: club.organizerId, title: club.name, body: user.name || '', target: clubUrl(clubId) });
          location.href = '../chat/chat-hub.html?to=' + encodeURIComponent(club.organizerId);
        } else {
          UC.ui.toast(i('club.startDiscussion'), { type: 'info' });
        }
      }
    });
    $('#page-content').on('input', '[data-action="club-search"]', UC.util.debounce(function () {
      UC.util.qs.set({ q: this.value });
      renderDirectoryFromStore();
      var input = $root.find('[name="club-search"]')[0];
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    }, 180));
    $(document).on('uc:lang', render);
    render();
  });
})(jQuery, window.UC);
