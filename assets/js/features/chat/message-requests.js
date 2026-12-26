/* ==========================================================================
   UniChat · Message requests · OWNER: Dev 2
   Figma: Message requests inbox. URL: ?c=<conversation>. Messages from people outside your courses wait here.
   Accept moves the chat to the main list, Delete drops it without telling the sender, Block also stops new messages.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, qs = UC.util.qs;

  UC.ready(function () {
    var ui = Chat.ui, $page = $('#page-content'), $chat = $('#chat'), $rows = $('#chat-rows'), $messages = $('#chat-messages'), $foot = $('#request-foot');
    var PHONE = window.matchMedia('(max-width: 767px)'), current = null, chosen = false, loaded = false;

    function autoKey() { return 'chat:officeReply:' + Chat.me.id; }
    function autoOn() { return UC.auth.can('useOfficeHours') && UC.store.get(autoKey(), false); }
    function pick() {
      var list = Chat.pendingChats(), wanted = qs.get('c');
      chosen = list.some(function (c) { return c.id === wanted; });
      current = chosen ? Chat.find('conversations', wanted) : list[0] || null;
      if (wanted && !chosen) { qs.set({ c: '' }); }
    }

    /* ---------- render ---------- */
    function render() {
      var list = Chat.pendingChats();
      $chat.toggleClass('chat--thread', chosen);
      $('#request-count').html(list.length ? ui.tag(t('chat.requests.new', { n: list.length })) : '');
      $rows.html(list.map(function (c) {
        var m = Chat.lastMessage(c.id);
        return ui.chatRow({ c: c, href: 'message-requests.html?c=' + encodeURIComponent(c.id), active: current === c && (chosen || !PHONE.matches), title: esc(Chat.title(c)), text: m ? esc(Chat.preview(m, c)) : '', time: m ? Chat.listTime(m.createdAt) : '', unread: Chat.unread(c) });
      }).join('') || '<p class="chat-panel__none">' + esc(t('chat.requests.none')) + '</p>');
      $('#request-auto').prop('hidden', !UC.auth.can('useOfficeHours')).find('input').prop('checked', autoOn());
      renderThread();
    }
    /** Calls and search only make sense once the chat is accepted, so they stay visible but switched off */
    function headButton(action, icon, label, off) { return '<button type="button" class="icon-btn chat-head__btn"' + (off ? ' disabled' : ' data-action="' + action + '"') + ' aria-label="' + esc(label) + '" title="' + esc(label) + '">' + UC.icon(icon) + '</button>'; }
    function renderThread() {
      var $head = $('#chat-head').prop('hidden', !current), html = '', day = null;
      $foot.prop('hidden', !current);
      if (!current) { UC.ui.state($messages, 'empty', { icon: 'mail', title: t('chat.requests.emptyTitle'), text: t('chat.requests.emptyText'), action: { label: t('chat.back'), variant: 'secondary', attrs: { 'data-action': 'chats' } } }); return; }
      var p = Chat.other(current);
      $head.html('<button type="button" class="icon-btn chat-back" data-action="back" aria-label="' + esc(t('chat.requests.back')) + '">' + UC.icon('back') + '</button>' + ui.personAvatar(p, 44) + '<div class="chat-head__text"><h2 class="chat-head__name">' + esc(Chat.title(current)) + '</h2><p class="chat-head__sub chat-head__sub--warning">' + esc(t('chat.requests.stranger')) + '</p></div>' +
        headButton('', 'video', t('chat.requests.later'), true) + headButton('', 'search', t('chat.requests.later'), true) + headButton('profile', 'info', t('chat.profile.title')) + headButton('menu', 'more', t('chat.thread.more')));
      html = '<div class="chat-warning" role="note">' + UC.icon('info') + '<span>' + esc(t('chat.requests.warning', { name: Chat.title(current) })) + '</span></div>';
      Chat.messagesOf(current.id).forEach(function (m) {
        var d = Chat.daysAgo(m.createdAt);
        if (d !== day) { day = d; html += ui.dateDivider(Chat.dividerDay(m.createdAt)); }
        html += ui.message(m, { ticks: false, byId: function (id) { return Chat.find('messages', id); } });
      });
      $messages.html(html);
    }

    /* ---------- actions ---------- */
    /** The sender is never told. Resolves after saving, then the next request opens (or the list, on phones). */
    function settle(patch, message) {
      var c = current;
      Chat.setState(c.id, patch).then(function (ok) { if (ok && message) { UC.ui.toast(message, { type: 'success' }); } });
      qs.set({ c: '' }); pick(); render(); ($rows.find('a')[0] || $('#requests-back')[0]).focus();
    }
    /** Professors can answer every request with the office hours template (once per person) */
    function autoReply() {
      var me = Chat.person(Chat.me.id);
      if (!autoOn()) { return; }
      Chat.pendingChats().forEach(function (c) {
        if (Chat.messagesOf(c.id).some(function (m) { return m.senderId === me.id; })) { return; }
        Chat.add('messages', { conversationId: c.id, senderId: me.id, type: 'text', auto: true, text: t('chat.requests.template', { hours: Chat.officeSummary(me) }), files: [], replyTo: null, reactions: {}, starredBy: [] });
      });
    }
    var actions = {
      retry: start, chats: function () { location.href = 'chat-hub.html'; }, back: function () { qs.set({ c: '' }); pick(); render(); $rows.find('a').first().trigger('focus'); },
      accept: function () {
        var c = current, $go = $foot.find('[data-action="accept"]'); UC.ui.setLoading($go, true);
        Chat.setState(c.id, { request: 'accepted' }).then(function (ok) { UC.ui.setLoading($go, false); if (ok) { location.href = Chat.link.chat(c.id); } });
      },
      'delete': function () { UC.ui.confirm({ title: t('chat.requests.deleteTitle'), text: t('chat.requests.deleteText'), danger: true, confirmLabel: t('common.delete') }).then(function (ok) { if (ok) { settle({ request: 'deleted' }, t('chat.requests.deleted')); } }); },
      block: function () { var name = Chat.title(current); Chat.dialogs.block(current).then(function (ok) { if (ok) { settle({ request: 'blocked', blocked: true }, t('chat.block.done', { name: name })); } }); },
      profile: function () { Chat.dialogs.profile(Chat.other(current)); },
      menu: function (el) {
        var c = current;
        Chat.menu(el, [{ key: 'profile', icon: 'user', label: t('chat.profile.title') }, { key: 'report', icon: 'flag', label: t('chat.report.row'), danger: true }], function (k) {
          if (k === 'profile') { actions.profile(); } else { Chat.dialogs.report(c, function () { actions.block(); }); }
        });
      },
      'open-file': function (el) { Chat.openFile(el.getAttribute('data-file')); }, 'go-to': $.noop
    };
    $page.on('click', '[data-action]', function () { var fn = actions[this.getAttribute('data-action')]; if (fn) { fn(this); } })
      .on('click', '[data-conversation]', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) { return; }
        e.preventDefault(); history.pushState(null, '', location.href); qs.set({ c: this.getAttribute('data-conversation') }); pick(); render();
        $rows.find('.is-active').trigger('focus');
      }).on('change', '#request-auto input', function () { UC.store.set(autoKey(), this.checked); if (this.checked) { autoReply(); UC.ui.toast(t('chat.requests.autoDone'), { type: 'success' }); } });
    var accepting = false;
    $(document).on('uc:chat', function () {
      if (!loaded || accepting) { return; }
      if (current && Chat.pendingChats().indexOf(current) < 0) {      // accepted: keep the thread until the page changes; handled in another tab: move on
        if (Chat.state(current.id).request === 'accepted') { accepting = true; setTimeout(function () { accepting = false; if (loaded) { pick(); render(); } }, 1500); return; }
      }
      pick(); render();
    }).on('uc:lang', function () { if (loaded) { render(); } });
    $(window).on('popstate', function () { if (loaded) { pick(); render(); } });
    PHONE.addEventListener('change', function () { if (loaded) { render(); } });

    function start() {
      loaded = false; UC.ui.state($rows, 'loading', { count: 3 }); $messages.empty(); $foot.prop('hidden', true); $('#chat-head').prop('hidden', true);
      Chat.load().then(function () { loaded = true; Chat.updateBadge(); pick(); render(); autoReply(); }, function () { UC.ui.state($rows, 'error'); });
    }
    start();
  });
})(jQuery, window.UC);
