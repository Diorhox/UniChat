/* ==========================================================================
   UniChat · Group settings · OWNER: Dev 2
   Figma: Group join requests (admin). URL: ?g=<group>&tab=overview|members|requests|settings. Only group admins get in.
   Approve and decline are optimistic and tell the person through UC.notify.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, qs = UC.util.qs;
  var TABS = [{ key: 'overview', icon: 'info' }, { key: 'members', icon: 'users' }, { key: 'requests', icon: 'user' }, { key: 'settings', icon: 'sliders' }];

  UC.ready(function () {
    var ui = Chat.ui, Form = Chat.groupForm, $page = $('#page-content'), $root = $('#group-settings'), tab = 'overview', loaded = false;

    function group() { return Chat.group(qs.get('g')); }
    function readUrl() { var k = qs.get('tab'); tab = TABS.some(function (x) { return x.key === k; }) ? k : 'overview'; }
    function go(k, push) { tab = k; if (push) { history.pushState(null, '', location.href); } qs.set({ tab: k }); render(); }
    function chatHref(g) { var c = Chat.groupChat(g.id); return c ? Chat.link.chat(c.id) : 'chat-hub.html'; }
    function info(label, value) { return '<div class="chat-fact"><dt>' + esc(label) + '</dt><dd>' + value + '</dd></div>'; }

    /* ---------- render ---------- */
    function render() {
      var g = group();
      if (!g || !Chat.isGroupAdmin(g)) {
        UC.ui.state($root, 'empty', { icon: g ? 'lock' : 'search', title: t(g ? 'chat.settings.lockedTitle' : 'chat.err.noGroup'), text: t(g ? 'chat.settings.lockedText' : 'chat.settings.missingText'), action: { label: t('chat.back'), variant: 'secondary', attrs: { 'data-action': 'chats' } } });
        return;
      }
      $root.html('<header class="page-header"><div><h1>' + esc(t('chat.settings.title', { name: g.name })) + '</h1><p class="page-header__sub">' + esc(t('chat.settings.sub')) + '</p></div></header>' +
        '<div class="chat-settings">' + nav(g) + '<section class="chat-settings__main" aria-live="off">' + { overview: overview, members: members, requests: requests, settings: settings }[tab](g) + '</section>' + summary(g) + '</div>');
    }
    function nav(g) {
      var pending = Chat.pendingFor(g).length;
      return '<nav class="card chat-settings__nav" aria-label="' + esc(t('chat.settings.menu')) + '">' + TABS.map(function (x) {
        return '<a class="chat-settings__link' + (x.key === tab ? ' is-active' : '') + '" href="' + esc(Chat.link.settings(g.id, x.key)) + '" data-go="' + x.key + '"' + (x.key === tab ? ' aria-current="page"' : '') + '>' + UC.icon(x.icon) + '<span class="grow">' + esc(t('chat.settings.tab.' + x.key)) + '</span>' + (x.key === 'requests' ? UC.ui.count(pending, { primary: true }) : '') + '</a>';
      }).join('') + '</nav>';
    }
    function summary(g) {
      return '<aside class="card chat-settings__side"><h2 class="card__title">' + esc(t('chat.settings.group')) + '</h2><div class="chat-info-row">' + ui.groupAvatar(g.name, 44) + '<div class="chat-info-row__body"><a class="chat-info-row__title" href="' + esc(chatHref(g)) + '">' + esc(g.name) + '</a><span class="chat-info-row__sub">' + esc(t('chat.create.count', { n: Chat.memberCount(g), max: g.max }) + ' · ' + t('chat.privacy.' + g.privacy)) + '</span></div></div><hr>' +
        ui.row({ icon: 'shield', title: t('chat.settings.privacy'), sub: t('chat.privacy.' + g.privacy), trail: UC.ui.button(t('chat.settings.change'), { variant: 'ghost', attrs: { 'data-action': 'privacy' } }) }) +
        ui.row({ icon: 'users', title: t('chat.settings.max'), sub: String(g.max) }) + '</aside>';
    }
    function heading(text, actions) { return '<div class="section-title chat-settings__head"><h2>' + esc(text) + '</h2>' + (actions ? '<div class="flex gap-2 wrap">' + actions + '</div>' : '') + '</div>'; }

    function overview(g) {
      var course = Chat.course(g.courseCode);
      return heading(t('chat.settings.tab.overview')) + '<div class="card stack"><p>' + esc(g.description || t('chat.create.noDescription')) + '</p><dl class="chat-facts">' +
        info(t('chat.form.course'), course ? '<a href="' + esc(Chat.link.course(course.code, 'study-partners')) + '">' + esc(course.name + ' (' + course.code + ')') + '</a>' : esc(t('chat.form.noCourse'))) + info(t('chat.groups.meets'), esc(Chat.meetingLine(g) || t('chat.settings.notSet'))) +
        info(t('chat.form.place'), esc(g.place || t('chat.settings.notSet'))) + info(t('chat.settings.createdBy'), esc(Chat.displayName(Chat.person(g.createdBy)))) + '</dl></div>' +
        '<div class="card stack-sm"><h3>' + esc(t('chat.settings.invite')) + '</h3><p class="text-2 text-sm">' + esc(t('chat.settings.inviteText.' + g.privacy)) + '</p><div class="chat-link-box"><input class="input" readonly value="' + esc(Chat.inviteLink(g)) + '" aria-label="' + esc(t('chat.settings.invite')) + '">' + UC.ui.button(t('chat.settings.copyLink'), { variant: 'tonal', icon: 'copy', attrs: { 'data-action': 'copy-link' } }) + '</div></div>' +
        '<div><a class="btn btn--secondary" href="' + esc(chatHref(g)) + '">' + UC.icon('chat') + '<span>' + esc(t('chat.groups.openChat')) + '</span></a></div>';
    }
    function members(g) {
      return heading(t('chat.members.title', { n: Chat.memberCount(g) }), UC.ui.button(t('chat.members.addTitle'), { variant: 'tonal', icon: 'plus', attrs: { 'data-action': 'add' } })) + '<div class="card chat-members">' + g.members.map(function (m) {
        var p = Chat.person(m.id), me = m.id === Chat.me.id;
        return ui.row({ cls: 'chat-info-row--member', lead: ui.personAvatar(p, 40), title: Chat.displayName(p) + (me ? ' (' + t('chat.members.you') + ')' : ''), sub: Chat.programLine(p),
          trail: (m.role === 'member' ? '' : ui.tag(t('chat.members.' + m.role), m.role === 'admin' ? 'danger' : 'warning')) + (me ? '' : '<button type="button" class="icon-btn" data-action="member" data-id="' + esc(m.id) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(t('chat.members.manage', { name: Chat.displayName(p) })) + '">' + UC.icon('more') + '</button>') });
      }).join('') + (g.extra ? '<p class="chat-panel__none">' + esc(t('chat.members.more', { n: g.extra })) + '</p>' : '') + '</div>';
    }
    /** Courses of the person that the group is about */
    function mutual(g, p) { return Chat.coursesOf(p).filter(function (c) { return c === g.courseCode || g.relatedCourses.indexOf(c) > -1; }); }
    function requests(g) {
      var list = Chat.pendingFor(g);
      if (!list.length) { return '<div class="card">' + UC.ui.empty({ icon: 'checkcircle', title: t('chat.settings.noneTitle'), text: t('chat.settings.noneText'), action: { label: t('chat.settings.copyLink'), icon: 'copy', variant: 'tonal', attrs: { 'data-action': 'copy-link' } } }) + '</div>'; }
      return heading(Chat.tn('chat.settings.pending', list.length), UC.ui.button(t('chat.settings.declineAll'), { variant: 'secondary', attrs: { 'data-action': 'decline-all' } }) + UC.ui.button(t('chat.settings.approveAll'), { variant: 'tonal', icon: 'check', attrs: { 'data-action': 'approve-all' } })) + list.map(function (r) {
        var p = Chat.person(r.userId), common = mutual(g, p);
        return '<article class="card chat-request" data-request="' + esc(r.id) + '">' + ui.personAvatar(p, 44) + '<div class="chat-request__body"><div class="chat-request__line"><h3>' + esc(p.name) + '</h3>' + (common.length ? '<span title="' + esc(common.join(', ')) + '">' + ui.tag(Chat.tn('chat.settings.mutual', common.length), 'council', 'users') + '</span>' : '') + '<time datetime="' + esc(r.createdAt) + '">' + esc(Chat.ago(r.createdAt)) + '</time></div>' +
          '<p class="chat-request__sub">' + esc(Chat.programLine(p)) + '</p>' + (r.message ? '<p class="chat-request__text">' + esc(r.message) + '</p>' : '') + '<div class="chat-request__actions">' + UC.ui.button(t('chat.settings.decline'), { variant: 'secondary', attrs: { 'data-action': 'decline' } }) + UC.ui.button(t('chat.settings.approve'), { icon: 'check', attrs: { 'data-action': 'approve' } }) + '</div></div></article>';
      }).join('');
    }
    function settings(g) {
      return heading(t('chat.settings.tab.settings')) + '<form class="card chat-wizard__form" id="settings-form" novalidate>' + Form.html(g) + '<hr><div class="chat-wizard__foot">' + UC.ui.button(t('common.save'), { attrs: { type: 'submit' } }) + '</div></form>' +
        '<div class="card chat-danger"><div class="grow"><h3>' + esc(t('chat.leave.action')) + '</h3><p class="text-2 text-sm">' + esc(t('chat.settings.leaveText')) + '</p></div>' + UC.ui.button(t('chat.leave.action'), { variant: 'outline-danger', attrs: { 'data-action': 'leave' } }) + '</div>';
    }

    /* ---------- actions ---------- */
    function tell(r, g, status) {
      UC.notify.add({ userId: r.userId, type: 'group', title: t('chat.notify.' + status, { group: g.name }), target: status === 'approved' ? 'pages/chat/chat-hub.html?c=' + (Chat.groupChat(g.id) || {}).id : 'pages/chat/study-groups.html' });
    }
    /** Resolves true when the request was handled; a full group or a failed save leaves it pending */
    function answer(g, r, status) {
      if (status === 'approved' && Chat.isFull(g)) { UC.ui.toast(t('chat.err.groupFull'), { type: 'error' }); return Promise.resolve(false); }
      return Chat.patch('requests', r.id, { status: status }).then(function (ok) {
        if (!ok || status === 'declined') { if (ok) { tell(r, g, status); } return ok; }
        return Chat.addMember(g, r.userId).then(function (added) {
          if (added) { tell(r, g, status); } else { Chat.patch('requests', r.id, { status: 'pending' }); }
          return added;
        });
      });
    }
    function one(el, status) {
      var g = group(), r = Chat.find('requests', $(el).closest('[data-request]').attr('data-request')), name = Chat.displayName(Chat.person(r.userId));
      answer(g, r, status).then(function (ok) { if (ok) { UC.ui.toast(t('chat.settings.' + status, { name: name }), { type: 'success' }); } });
      $page.find('.chat-settings__main').find('[data-action="' + (status === 'approved' ? 'approve' : 'decline') + '"]').first().trigger('focus');
    }
    /** One after another: every approval changes the member list of the same group */
    function all(status) {
      var g = group(), list = Chat.pendingFor(g).reverse(), done = 0;
      list.reduce(function (p, r) { return p.then(function (go) { return go && answer(g, r, status).then(function (ok) { if (ok) { done += 1; } return ok; }); }); }, Promise.resolve(true)).then(function () {
        if (done) { UC.ui.toast(Chat.tn('chat.settings.' + status + 'All', done), { type: 'success' }); }
      });
    }
    function setRole(g, id, role) { return Chat.patch('groups', g.id, { members: g.members.map(function (m) { return m.id === id ? { id: id, role: role } : m; }) }); }
    function memberMenu(el) {
      var g = group(), id = el.getAttribute('data-id'), m = Chat.member(g, id), p = Chat.person(id), name = Chat.displayName(p);
      Chat.menu(el, [
        m.role !== 'admin' && !Chat.isProfessor(p) && { key: 'admin', icon: 'shield', label: t('chat.members.makeAdmin') },
        m.role !== 'moderator' && Chat.isProfessor(p) && { key: 'moderator', icon: 'shield', label: t('chat.members.makeModerator') },
        m.role !== 'member' && { key: 'member', icon: 'user', label: t('chat.members.makeMember') },
        { key: 'remove', icon: 'x', label: t('chat.members.remove'), danger: true }
      ], function (k) {
        if (k !== 'remove') { setRole(g, id, k); return; }
        UC.ui.confirm({ title: t('chat.members.removeTitle', { name: name }), text: t('chat.members.removeText'), danger: true, confirmLabel: t('chat.members.remove') }).then(function (ok) {
          if (ok) { Chat.patch('groups', g.id, { members: g.members.filter(function (x) { return x.id !== id; }) }).then(function (done) { if (done) { UC.ui.toast(t('chat.members.removed', { name: name }), { type: 'success' }); } }); }
        });
      });
    }

    var actions = {
      retry: start, chats: function () { location.href = 'chat-hub.html'; }, approve: function (el) { one(el, 'approved'); }, decline: function (el) { one(el, 'declined'); },
      'approve-all': function () { all('approved'); },
      'decline-all': function () { UC.ui.confirm({ title: t('chat.settings.declineAllTitle'), text: t('chat.settings.declineAllText'), danger: true, confirmLabel: t('chat.settings.declineAll') }).then(function (ok) { if (ok) { all('declined'); } }); },
      'copy-link': function () { Chat.copy(Chat.inviteLink(group()), t('chat.settings.copied')); }, add: function () { Chat.dialogs.addMembers(group()); }, member: memberMenu,
      privacy: function () { go('settings', true); var el = $page.find('[name=gf-privacy]:checked')[0]; if (el) { el.focus(); el.closest('fieldset').scrollIntoView({ block: 'center' }); } },
      leave: function () { Chat.dialogs.leave(group()).then(function (ok) { if (ok) { location.href = 'chat-hub.html'; } }); }
    };
    $page.on('click', '[data-action]', function () { var fn = actions[this.getAttribute('data-action')]; if (fn) { fn(this); } })
      .on('click', '[data-go]', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) { return; } e.preventDefault(); go(this.getAttribute('data-go'), true); $page.find('[data-go="' + tab + '"]').trigger('focus'); })
      .on('submit', '#settings-form', function (e) {
        e.preventDefault();
        var g = group(), $go = $(this).find('[type=submit]');
        if (!Form.validate($(this), g)) { return; }
        var patch = Form.read($(this)); UC.ui.setLoading($go, true); saving = true;
        Chat.patch('groups', g.id, patch).then(function (ok) { saving = false; render(); if (ok) { UC.ui.toast(t('chat.settings.saved'), { type: 'success' }); } });
      });
    // an open form must not lose what is typed in it when data changes in the background
    var saving = false;
    $(document).on('uc:chat', function () { if (loaded && !(tab === 'settings' && ($('#settings-form').length || saving))) { render(); } })
      .on('uc:lang', function () { if (loaded) { render(); } });
    $(window).on('popstate', function () { if (loaded) { readUrl(); render(); } });

    function start() {
      loaded = false; readUrl(); UC.ui.state($root, 'loading', { skeleton: 'cards', count: 4 });
      Chat.load().then(function () { loaded = true; Chat.updateBadge(); render(); }, function () { UC.ui.state($root, 'error'); });
    }
    start();
  });
})(jQuery, window.UC);
