/* ==========================================================================
   UniChat · Saved & archived · OWNER: Dev 2
   Figma: Starred messages & archived chats. URL: ?tab=starred|archived|muted. Starring is personal (starredBy[]).
   "Go to message" opens the chat (or the course channel) and scrolls to it.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, qs = UC.util.qs, TABS = ['starred', 'archived', 'muted'];

  UC.ready(function () {
    var ui = Chat.ui, $page = $('#page-content'), $main = $('#saved-main'), $side = $('#saved-side'), tab = 'starred', loaded = false;

    function readUrl() { var k = qs.get('tab'); tab = TABS.indexOf(k) > -1 ? k : 'starred'; }
    function starred() {
      var codes = UC.auth.can('chatCourseChannels') ? Chat.myCourses().map(function (c) { return c.code; }) : [];
      var chats = Chat.data.messages.filter(function (m) { var c = Chat.isStarred(m) && Chat.find('conversations', m.conversationId); return c && Chat.isMine(c); }).map(function (m) {
        return { kind: 'messages', m: m, from: Chat.title(Chat.find('conversations', m.conversationId)), href: Chat.link.chat(m.conversationId, { msg: m.id }) };
      });
      return chats.concat(Chat.data.posts.filter(function (p) { return Chat.isStarred(p) && codes.indexOf(p.courseCode) > -1; }).map(function (p) {
        return { kind: 'posts', m: p, from: p.courseCode + ' · #' + p.channel, href: Chat.link.course(p.courseCode, p.channel, { post: p.id }) };
      })).sort(function (a, b) { return Chat.newestFirst(a.m, b.m); });
    }

    /* ---------- render ---------- */
    function star(x) {
      var who = Chat.person(x.m.senderId), label = t('chat.menu.unstar'), text = x.m.type === 'text' || !x.m.type ? x.m.text || x.m.title || Chat.bodyText(x.m) : Chat.bodyText(x.m);
      return '<article class="card chat-saved" data-kind="' + x.kind + '" data-id="' + esc(x.m.id) + '"><header class="chat-saved__head">' + ui.personAvatar(who, 36) + '<div class="chat-saved__who"><h3>' + esc(Chat.displayName(who)) + '</h3><p>' + esc(x.from + ' · ' + Chat.day(x.m.createdAt)) + '</p></div>' +
        '<button type="button" class="icon-btn chat-saved__star" data-action="unstar" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + UC.icon('star') + '</button><a class="btn btn--ghost" href="' + esc(x.href) + '">' + esc(t('chat.saved.goTo')) + '</a></header><p class="chat-saved__text">' + esc(text) + '</p>' + (x.m.files || []).map(ui.file).join('') + '</article>';
    }
    function chatLine(c, sub, action, label) {
      return '<div class="chat-info-row chat-info-row--member">' + ui.chatAvatar(c, 36) + '<div class="chat-info-row__body"><a class="chat-info-row__title" href="' + esc(Chat.link.chat(c.id)) + '">' + esc(Chat.title(c)) + '</a><span class="chat-info-row__sub">' + esc(sub) + '</span></div>' + (action ? UC.ui.button(t(label), { variant: 'ghost', attrs: { 'data-action': action, 'data-id': c.id, 'aria-label': t(label) + ': ' + Chat.title(c) } }) : '') + '</div>';
    }
    function archivedLine(c) { var m = Chat.lastMessage(c.id); return chatLine(c, m ? t('chat.saved.last', { time: Chat.ago(m.createdAt) }) : t('chat.hub.noMessages'), 'unarchive', 'chat.archive.undo'); }
    function mutedLine(c) { return chatLine(c, Chat.mutedLabel(c.id), 'unmute', 'chat.mute.undo'); }
    function card(key, html, manage) { return '<section class="card chat-saved-card"><div class="section-title"><h2>' + esc(t('chat.saved.' + key)) + '</h2>' + (manage ? '<a href="saved.html?tab=' + manage + '" data-go="' + manage + '">' + esc(t('chat.saved.manage')) + '</a>' : '') + '</div>' + (html || '<p class="chat-panel__none">' + esc(t('chat.saved.no.' + key)) + '</p>') + '</section>'; }
    function empty(icon, key) { return '<div class="card">' + UC.ui.empty({ icon: icon, title: t('chat.saved.empty.' + key), text: t('chat.saved.emptyText.' + key) }) + '</div>'; }
    function render() {
      var archived = Chat.archived(), muted = Chat.muted(), stars = starred(), focus = $(document.activeElement).attr('data-tab');
      $('#saved-tabs').html(UC.ui.tabs(TABS.map(function (k) { return { key: k, label: t('chat.saved.tab.' + k) }; }), tab)).find('[role=tab]').each(function () { var on = this.getAttribute('data-tab') === tab; $(this).attr({ 'aria-controls': 'saved-main', id: 'tab-' + this.getAttribute('data-tab'), tabindex: on ? 0 : -1 }); });
      $main.attr('aria-labelledby', 'tab-' + tab);
      if (tab === 'starred') { $main.html(stars.map(star).join('') || empty('star', 'starred')); }
      if (tab === 'archived') { $main.html(archived.length ? '<div class="card chat-saved-list">' + archived.map(archivedLine).join('') + '</div>' : empty('down', 'archived')); }
      if (tab === 'muted') { $main.html(muted.length ? '<div class="card chat-saved-list">' + muted.map(mutedLine).join('') + '</div>' : empty('bell', 'muted')); }
      $side.html((tab !== 'archived' ? card('archived', archived.slice(0, 4).map(archivedLine).join(''), 'archived') : '') + (tab !== 'muted' ? card('muted', muted.slice(0, 4).map(function (c) { return chatLine(c, Chat.mutedLabel(c.id)); }).join('')) : ''));
      if (focus) { $page.find('[data-tab="' + focus + '"]').trigger('focus'); }
    }
    function go(k) { tab = k; qs.set({ tab: k === 'starred' ? '' : k }); render(); $page.find('[data-tab="' + k + '"]').trigger('focus'); }

    /* ---------- events ---------- */
    $page.on('click', '[data-tab]', function () { go(this.getAttribute('data-tab')); })
      .on('keydown', '[data-tab]', function (e) { var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (step) { e.preventDefault(); go(TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length]); } })
      .on('click', '[data-go]', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) { return; } e.preventDefault(); go(this.getAttribute('data-go')); })
      .on('click', '[data-action]', function () {
        var key = this.getAttribute('data-action'), id = this.getAttribute('data-id'), $card = $(this).closest('[data-kind]');
        if (key === 'retry') { start(); }
        if (key === 'open-file') { Chat.openFile(this.getAttribute('data-file')); }
        if (key === 'unstar') { Chat.toggleStar($card.attr('data-kind'), Chat.find($card.attr('data-kind'), $card.attr('data-id'))).then(function (ok) { if (ok) { UC.ui.toast(t('chat.saved.unstarred'), { type: 'success' }); } }); $page.find('[data-tab].is-active').trigger('focus'); }
        if (key === 'unarchive') { Chat.setState(id, { archivedAt: null }).then(function (ok) { if (ok) { UC.ui.toast(t('chat.archive.undone'), { type: 'success' }); } }); }
        if (key === 'unmute') { Chat.setState(id, { mutedUntil: null }); }
      });
    $(document).on('uc:chat uc:lang', function () { if (loaded) { render(); } });
    $(window).on('popstate', function () { if (loaded) { readUrl(); render(); } });

    function start() {
      loaded = false; readUrl(); $side.empty(); UC.ui.state($main, 'loading', { skeleton: 'cards', count: 3 });
      Chat.load().then(function () { loaded = true; Chat.updateBadge(); render(); }, function () { UC.ui.state($main, 'error'); });
    }
    start();
  });
})(jQuery, window.UC);
