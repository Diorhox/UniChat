/* ==========================================================================
   UniChat · Chat hub · OWNER: Dev 2
   Figma: Chat hub · direct message, Group chat · study group, Chat · professor & office hours,
          Group poll & study session, Chat search, New chat modal.
   Three panes: list, thread, info. The URL holds the state (see the comment in chat-hub.html). On phones each pane is
   its own step in the browser history. A chat that opened by itself stays unread until the user touches the thread.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, ui, esc = UC.util.esc, t = UC.i18n.t, qs = UC.util.qs;
  var WIDE = window.matchMedia('(min-width: 1348px)'), PHONE = window.matchMedia('(max-width: 767px)');
  var FILTERS = ['all', 'unread', 'groups', 'professors'], TYPES = ['all', 'messages', 'files', 'people', 'groups'], PANELS = ['info', 'members', 'files', 'links', 'polls'];

  UC.ready(function () {
    ui = Chat.ui;
    var $page = $('#page-content'), $chat = $('#chat'), $rows = $('#chat-rows'), $messages = $('#chat-messages'), $search = $('#chat-search');
    var url = {}, current = null, loaded = false;
    var view = { from: 0, engaged: false, hit: null, find: null, pin: 0, allMembers: false };
    var results = [], selected = 0, typing = {}, drafts = {}, simulated = {}, composer = null, timers = [];

    /* ---------- URL state ---------- */
    function readUrl() {
      var o = qs.all();
      url = { c: o.c || null, msg: o.msg || null, q: o.q || '', type: TYPES.indexOf(o.type) > 0 ? o.type : 'all', f: FILTERS.indexOf(o.f) > 0 ? o.f : 'all', panel: PANELS.indexOf(o.panel) > -1 ? o.panel : null };
    }
    /** Merge into the URL. push: true adds a history entry (opening a chat, opening the panel on small screens). */
    function setUrl(patch, push) {
      Object.assign(url, patch);
      var values = { c: url.c, msg: url.msg, q: url.q, type: url.type === 'all' ? '' : url.type, f: url.f === 'all' ? '' : url.f, panel: url.panel, to: '', 'new': '' };
      if (push) { history.pushState(null, '', location.href); }
      qs.set(values);
    }
    function conversation() { return current ? Chat.find('conversations', current) : null; }
    function groupOf(c) { return c && c.type === 'group' ? Chat.group(c.groupId) : null; }

    /* ---------- opening a chat ---------- */
    function show(cid, o) {
      o = o || {};
      if (composer && current && current !== cid) { drafts[current] = composer.draft(); }
      var changed = current !== cid;
      current = cid;
      if (changed) { Object.assign(view, { from: null, engaged: false, find: null, pin: 0, allMembers: false }); composer = null; }
      view.hit = o.msg || null;
      if (o.find !== undefined) { view.find = o.find; }
      if (o.explicit) { view.engaged = true; }
      renderAll();
      if (view.hit) { reveal(view.hit); } else if (changed) { scrollToEnd(); }
      if (o.explicit) { markRead(); if (!PHONE.matches && composer && !view.find) { composer.focus(); } }
      if (changed) { simulateTyping(cid); }
    }
    function open(cid, o) {
      o = o || {};
      setUrl({ c: cid, msg: o.msg || null, panel: WIDE.matches ? null : url.panel === 'info' ? null : url.panel }, true);
      show(cid, { explicit: true, msg: o.msg, find: o.find || null });
    }
    function allowed(cid) {
      var c = cid && Chat.find('conversations', cid);
      return c && Chat.isMine(c) && (Chat.state(cid).request || 'accepted') === 'accepted' ? c : null;
    }
    function applyUrl(first) {
      readUrl(); $search.val(url.q);
      var c = allowed(url.c), hit = null;
      if (url.c && !c) { UC.ui.toast(t('chat.err.noChat'), { type: 'error' }); setUrl({ c: null, msg: null }); }
      if (url.q) { renderList(); }
      if (!c && url.q && !PHONE.matches) {                       // ?q=midterm opens the first message result
        hit = results.filter(function (r) { return r.kind === 'message'; })[0];
        if (hit) { setUrl({ c: hit.c.id }); show(hit.c.id, { explicit: true, find: makeFind(hit.c.id, url.q) }); return; }
      }
      if (c) { show(c.id, { explicit: true, msg: url.msg, find: url.q ? makeFind(c.id, url.q) : null }); return; }
      if (first || !allowed(current)) { show((Chat.inbox()[0] || {}).id || null); } else { renderAll(); }
    }
    function markRead() {
      var c = conversation();
      if (c && view.engaged && !document.hidden && Chat.unread(c)) { Chat.setState(c.id, { readAt: UC.util.isoNow() }, { quiet: true }); }
    }
    function engage() { if (!view.engaged) { view.engaged = true; markRead(); } }

    /* ---------- render ---------- */
    function renderAll() { renderList(); renderHead(); renderBars(); renderMessages(); renderFooter(); renderPanel(); renderMode(); }
    function renderMode() {
      var open = panelOpen();
      $chat.toggleClass('chat--thread', !!url.c).toggleClass('chat--panel', open).toggleClass('chat--no-panel', !open);
      $page.find('[data-action="toggle-panel"]').attr('aria-expanded', String(open));
    }
    function panelOpen() { return !!conversation() && (WIDE.matches ? !!url.panel || !UC.store.get('chat:panelClosed', false) : !!url.panel); }

    /* list pane */
    function renderList() {
      var searching = !!$.trim(url.q);
      $chat.toggleClass('chat--search', searching);
      $page.find('[data-action="clear-search"]').prop('hidden', !searching); $search.attr('aria-expanded', String(searching));
      var keys = searching ? TYPES : FILTERS, on = searching ? url.type : url.f, prefix = searching ? 'chat.search.type.' : 'chat.filter.';
      $('#chat-filters').html(keys.map(function (k) { return '<button type="button" class="chat-filter" data-action="' + (searching ? 'type' : 'filter') + '" data-key="' + k + '" aria-pressed="' + (k === on) + '">' + esc(t(prefix + k)) + '</button>'; }).join(''));
      if (searching) { renderResults(); } else { renderRows(); }
      renderShortcuts();
    }
    function renderRows() {
      var rows = Chat.inbox().filter(function (c) {
        if (url.f === 'unread') { return Chat.unread(c) > 0; }
        if (url.f === 'groups') { return c.type === 'group'; }
        return url.f !== 'professors' || (c.type === 'direct' && Chat.isProfessor(Chat.other(c)));
      });
      $rows.removeAttr('role').removeAttr('aria-label'); $search.removeAttr('aria-activedescendant');
      if (!rows.length) {
        UC.ui.state($rows, 'empty', url.f === 'all' ? { icon: 'chat', title: t('chat.hub.emptyTitle'), text: t('chat.hub.emptyText'), action: { label: t('chat.hub.start'), icon: 'plus', attrs: { 'data-action': 'new-chat' } } } :
          { icon: 'filter', title: t('chat.hub.emptyFilter'), action: { label: t('chat.hub.showAll'), variant: 'secondary', attrs: { 'data-action': 'filter', 'data-key': 'all' } } });
        return;
      }
      $rows.html(rows.map(function (c) {
        var m = Chat.lastMessage(c.id), n = Chat.unread(c), failed = m && m._status === 'failed';
        return ui.chatRow({ c: c, href: Chat.link.chat(c.id), active: c.id === current, title: esc(Chat.title(c)), text: m ? esc(Chat.preview(m, c)) : esc(t('chat.hub.noMessages')), time: m ? Chat.listTime(m.createdAt) : '', unread: n, muted: Chat.isMuted(c.id), failed: failed, dot: true });
      }).join(''));
    }
    /** Doors to the other chat screens; the Figma list pane has no entry point for them. */
    function renderShortcuts() {
      var items = [
        UC.auth.can('chatRequests') && { href: 'message-requests.html', icon: 'mail', key: 'requests', n: Chat.pendingChats().length },
        UC.auth.can('chatStudyGroups') && { href: 'study-groups.html', icon: 'users', key: 'groups' },
        UC.auth.can('chatCourseChannels') && { href: 'course-channels.html', icon: 'book', key: 'courses' },
        { href: 'saved.html', icon: 'star', key: 'saved' }
      ].filter(Boolean);
      $('#chat-shortcuts').html(items.map(function (i) { return '<a class="chat-shortcut" href="' + i.href + '">' + UC.icon(i.icon) + '<span>' + esc(t('chat.shortcut.' + i.key)) + '</span>' + (i.n ? '<span class="chat-count">' + i.n + '</span>' : '') + '</a>'; }).join(''));
    }

    /* search results */
    function matches(text, q) { return String(text || '').toLowerCase().indexOf(q) > -1; }
    function search(raw) {
      var q = $.trim(raw).toLowerCase(), out = { message: [], file: [], person: [], group: [] }, seen = {}, chats = Chat.searchable();
      if (!q) { return out; }
      chats.forEach(function (c) {
        var hits = Chat.messagesOf(c.id).filter(function (m) { return m.type !== 'system' && matches(m.text, q); });
        if (hits.length) { out.message.push({ kind: 'message', c: c, m: hits[hits.length - 1] }); }
        Chat.filesOf(c.id).forEach(function (x) { if (matches(x.file.name, q)) { out.file.push({ kind: 'file', c: c, file: x.file, m: x.message }); } });
      });
      if (UC.auth.can('chatCourseChannels')) {
        var codes = Chat.myCourses().map(function (c) { return c.code; });
        Chat.data.posts.forEach(function (p) { if (codes.indexOf(p.courseCode) > -1) { (p.files || []).forEach(function (f) { if (matches(f.name, q)) { out.file.push({ kind: 'file', post: p, file: f, m: p }); } }); } });
      }
      out.message.sort(function (a, b) { return Chat.newestFirst(a.m, b.m); });
      out.file = out.file.sort(function (a, b) { return Chat.newestFirst(a.m, b.m); }).filter(function (r) { var k = r.file.name + r.file.size; if (seen[k]) { return false; } seen[k] = true; return true; });
      out.person = Chat.findPeople(q).filter(function (p) { return matches(p.name, q); }).slice(0, 8).map(function (p) { return { kind: 'person', p: p }; });
      out.group = Chat.data.groups.filter(function (g) { return (Chat.member(g) || (g.kind === 'study' && g.privacy !== 'invite' && UC.auth.can('chatStudyGroups'))) && matches(g.name + ' ' + ((Chat.course(g.courseCode) || {}).name || ''), q); }).map(function (g) { return { kind: 'group', g: g }; });
      return out;
    }
    function renderResults() {
      var found = search(url.q), q = $.trim(url.q), html = '', kinds = { message: 'messages', file: 'files', person: 'people', group: 'groups' };
      results = [];
      Object.keys(kinds).forEach(function (kind) {
        var list = found[kind];
        if (!list.length || (url.type !== 'all' && url.type !== kinds[kind])) { return; }
        html += '<div role="group" aria-label="' + esc(t('chat.search.type.' + kinds[kind])) + '"><p class="chat-caps">' + esc(t('chat.search.type.' + kinds[kind])) + ' · ' + list.length + '</p>' + list.map(function (r) { results.push(r); return resultHtml(r, results.length - 1, q); }).join('') + '</div>';
      });
      if (selected >= results.length) { selected = 0; }
      if (!results.length) { $rows.removeAttr('role'); UC.ui.state($rows, 'empty', { icon: 'search', title: t('chat.search.noneTitle', { q: q }), text: t('chat.search.noneText') }); return; }
      $rows.attr({ role: 'listbox', 'aria-label': t('chat.search.results') }).html(html); markSelected();
    }
    function resultHtml(r, i, q) {
      var attrs = 'role="option" id="chat-result-' + i + '" data-result="' + i + '" tabindex="-1"';
      if (r.kind === 'message') {
        var text = Chat.preview(r.m, { type: r.c.type, groupId: r.c.groupId, memberIds: r.c.memberIds }), at = text.toLowerCase().indexOf(q.toLowerCase());
        if (at > 24) { text = '…' + text.slice(at - 14); }        // keep the match visible in a one-line preview
        return ui.chatRow({ c: r.c, href: Chat.link.chat(r.c.id, { q: q, msg: r.m.id }), attrs: attrs, title: esc(Chat.title(r.c)), text: ui.marked(text, q), time: Chat.day(r.m.createdAt) });
      }
      if (r.kind === 'file') {
        var from = r.post || (r.c && r.c.type === 'direct') ? Chat.shortName(Chat.person(r.m.senderId)) : Chat.title(r.c);
        return '<a class="chat-result" ' + attrs + ' href="' + esc(fileHref(r)) + '">' + UC.icon('file', { cls: 'chat-result__icon' }) + '<span class="chat-result__body"><span class="chat-result__name">' + ui.marked(r.file.name, q) + '</span><span class="chat-result__sub">' + esc(from + ' · ' + Chat.day(r.m.createdAt)) + '</span></span></a>';
      }
      if (r.kind === 'person') { return '<a class="chat-result" ' + attrs + ' href="chat-hub.html?to=' + esc(r.p.id) + '">' + ui.personAvatar(r.p, 36) + '<span class="chat-result__body"><span class="chat-result__name">' + ui.marked(Chat.displayName(r.p), q) + '</span><span class="chat-result__sub">' + esc(Chat.canMessage(r.p) ? Chat.programLine(r.p) : t('chat.new.privacy')) + '</span></span></a>'; }
      return '<a class="chat-result" ' + attrs + ' href="' + esc(groupHref(r.g)) + '">' + ui.groupAvatar(r.g.name, 36) + '<span class="chat-result__body"><span class="chat-result__name">' + ui.marked(r.g.name, q) + '</span><span class="chat-result__sub">' + esc(Chat.tn('chat.group.members', Chat.memberCount(r.g))) + '</span></span></a>';
    }
    function fileHref(r) { return r.post ? Chat.link.course(r.post.courseCode, r.post.channel, { post: r.post.id }) : Chat.link.chat(r.c.id, { msg: r.m.id }); }
    function groupHref(g) { var c = Chat.member(g) && Chat.groupChat(g.id); return c ? Chat.link.chat(c.id) : 'study-groups.html?group=' + encodeURIComponent(g.id); }
    function markSelected() {
      $rows.find('[data-result]').each(function (i) { $(this).toggleClass('is-active', i === selected).attr('aria-selected', String(i === selected)); });
      $search.attr('aria-activedescendant', results.length ? 'chat-result-' + selected : null);
    }
    function openResult(i) {
      var r = results[i], q = url.q;
      if (!r) { return; }
      selected = i; markSelected();
      if (r.kind === 'message') { open(r.c.id, { find: makeFind(r.c.id, q) }); return; }
      if (r.kind === 'person') {
        if (!Chat.canMessage(r.p)) { UC.ui.toast(t('chat.new.privacy'), { type: 'info' }); return; }
        Chat.startDirect(r.p.id).then(function (cid) { if (cid) { closeSearch(); open(cid); } }); return;
      }
      if (r.kind === 'file' && r.c) { open(r.c.id, { msg: r.m.id }); return; }
      if (r.kind === 'group' && Chat.member(r.g) && Chat.groupChat(r.g.id)) { closeSearch(); open(Chat.groupChat(r.g.id).id); return; }
      location.href = r.kind === 'file' ? fileHref(r) : groupHref(r.g);
    }
    function closeSearch() { $search.val(''); selected = 0; view.find = null; setUrl({ q: '', type: 'all' }); }

    /* find in one chat: newest hit first, like the results list */
    function makeFind(cid, q, byInput) {
      var needle = $.trim(q).toLowerCase();
      return { q: $.trim(q), input: !!byInput, i: 0, hits: needle ? Chat.messagesOf(cid).filter(function (m) { return m.type !== 'system' && matches(m.text, needle); }).map(function (m) { return m.id; }).reverse() : [] };
    }
    function findStatus() { var f = view.find; return !f.q ? '' : f.hits.length ? t('chat.search.resultOf', { i: f.i + 1, n: f.hits.length }) : t('chat.search.noneHere'); }
    function goToHit() { renderMessages(); if (view.find.hits.length) { reveal(view.find.hits[view.find.i]); } $('#chat-find-status').text(findStatus()); $('[data-action="find-next"]').prop('disabled', view.find.hits.length < 2); }

    /* thread header */
    function headButton(action, icon, label, more) { return '<button type="button" class="icon-btn chat-head__btn" data-action="' + action + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"' + (more || '') + '>' + UC.icon(icon) + '</button>'; }
    function renderHead() {
      var c = conversation(), $head = $('#chat-head').prop('hidden', !c), f = view.find;
      if (!c) { $head.empty(); return; }
      var back = '<button type="button" class="icon-btn chat-back" data-action="back" aria-label="' + esc(t('chat.thread.back')) + '">' + UC.icon('back') + '</button>';
      if (f && f.input) {
        $head.html(back + '<span class="input-wrap input-wrap--icon chat-head__find">' + UC.icon('search') + '<input class="input" id="chat-find" type="text" autocomplete="off" value="' + esc(f.q) + '" placeholder="' + esc(t('chat.search.inChat')) + '" aria-label="' + esc(t('chat.search.inChat')) + '"></span><span class="chat-head__status" id="chat-find-status" role="status">' + esc(findStatus()) + '</span>' +
          headButton('find-next', 'chev', t('chat.search.next'), f.hits.length < 2 ? ' disabled' : '') + headButton('find-close', 'x', t('chat.search.close')));
        return;
      }
      var g = groupOf(c), p = g ? null : Chat.other(c), state = Chat.presence(c);
      var tag = g ? ui.tag(t('chat.group.kind.' + g.kind), 'council') : Chat.isProfessor(p) && p.verified ? ui.tag(t('badge.verified'), 'success', 'check') : p.role !== 'student' && !Chat.isProfessor(p) ? ui.roleTag(p.role) : '';
      var sub = f ? '<p class="chat-head__sub" id="chat-find-status" role="status">' + esc(findStatus()) + '</p>' : '<p class="chat-head__sub' + (state.tone ? ' chat-head__sub--' + state.tone : '') + '">' + esc(state.text) + '</p>';
      $head.html(back + ui.chatAvatar(c, 44) + '<div class="chat-head__text"><div class="chat-head__line"><h2 class="chat-head__name">' + esc(Chat.title(c)) + '</h2>' + tag + '</div>' + sub + '</div>' +
        (f ? headButton('find-next', 'chev', t('chat.search.next'), f.hits.length < 2 ? ' disabled' : '') + headButton('find-close', 'x', t('chat.search.close')) :
          headButton('video', 'video', t('chat.thread.video')) + headButton('find', 'search', t('chat.search.inChat')) + headButton('toggle-panel', 'info', t('chat.panel.label'), ' aria-controls="chat-panel" aria-expanded="' + panelOpen() + '"') + headButton('thread-menu', 'more', t('chat.thread.more'), ' aria-haspopup="menu" aria-expanded="false"')));
    }

    /* pinned messages and office hours */
    function pins(c) { return (c.pins || []).map(function (id) { return Chat.find('messages', id); }).filter(Boolean); }
    function renderBars() {
      var c = conversation(), html = '', list = c ? pins(c) : [], p = c && c.type === 'direct' ? Chat.other(c) : null;
      if (list.length) {
        var folded = UC.store.get('chat:pinsFolded', {})[c.id], m = list[view.pin = view.pin % list.length];
        html += '<div class="chat-pins' + (folded ? ' chat-pins--folded' : '') + '">' + UC.icon('pin') + (folded ? '<span class="chat-pins__text">' + esc(Chat.tn('chat.pins.count', list.length)) + '</span>' :
          '<button type="button" class="chat-pins__text" data-action="go-to" data-target="' + esc(m.id) + '">' + esc(t('chat.pins.label')) + ' · ' + esc(Chat.bodyText(m)) + '</button>' + (list.length > 1 ? '<button type="button" class="chat-pins__count" data-action="next-pin" title="' + esc(t('chat.pins.next')) + '">' + esc(t('chat.pins.of', { i: view.pin + 1, n: list.length })) + '</button>' : '')) +
          '<button type="button" class="icon-btn chat-pins__fold" data-action="fold-pins" aria-expanded="' + !folded + '" aria-label="' + esc(t(folded ? 'chat.pins.show' : 'chat.pins.hide')) + '">' + UC.icon(folded ? 'chevd' : 'chevu') + '</button></div>';
      }
      if (p && Chat.isProfessor(p) && (p.officeHours || []).length) {
        html += '<div class="chat-office">' + UC.icon('clock') + '<span class="chat-office__text">' + esc(t('chat.office.title')) + ' · ' + esc(Chat.officeSummary(p)) + '</span>' + UC.ui.button(t('chat.meeting.request'), { size: 'sm', icon: 'cal', attrs: { 'data-action': 'request-meeting' } }) + '</div>';
      }
      $('#chat-bars').html(html);
    }

    /* messages: whole days, going back until at least four messages are on screen */
    function firstVisible(all) {
      var i = all.length - 1;
      while (i > 0 && (all.length - i < 4 || Chat.daysAgo(all[i - 1].createdAt) === Chat.daysAgo(all[i].createdAt))) { i--; }
      return Math.max(0, i);
    }
    function renderMessages() {
      var c = conversation(), day = null, html = '', all, g = groupOf(c), el = $messages[0];
      if (!c) {
        UC.ui.state($messages, 'empty', { icon: 'chat', title: t('chat.thread.pickTitle'), text: t('chat.thread.pickText') }); return;
      }
      all = Chat.messagesOf(c.id);
      if (!all.length) { $messages.html(ui.emptyThread(c)); return; }
      if (view.from === null || !all.some(function (m) { return m.id === view.from; })) { view.from = all[firstVisible(all)].id; }
      var start = all.findIndex(function (m) { return m.id === view.from; }), hit = view.find && view.find.hits.length ? view.find.hits[view.find.i] : view.hit;
      var members = g ? Chat.memberCount(g) : 2, nearEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 60, top = el.scrollTop;
      if (start > 0) { html += '<button type="button" class="btn btn--ghost btn--sm chat-earlier" data-action="earlier">' + UC.icon('chevu') + '<span>' + esc(t('chat.thread.earlier')) + '</span></button>'; }
      all.slice(start).forEach(function (m) {
        var d = Chat.daysAgo(m.createdAt);
        if (d !== day) { day = d; html += ui.dateDivider(Chat.dividerDay(m.createdAt)); }
        html += ui.message(m, { group: !!g, members: members, q: view.find ? view.find.q : '', hit: m.id === hit, tools: !Chat.state(c.id).blocked, byId: function (id) { return Chat.find('messages', id); } });
      });
      if (typing[c.id]) { html += ui.typing(Chat.person(typing[c.id])); }
      $messages.html(html);
      if (nearEnd) { scrollToEnd(); } else { el.scrollTop = top; }
      jumpButton();
    }
    function scrollToEnd() { var el = $messages[0]; el.scrollTop = el.scrollHeight; jumpButton(); }
    function jumpButton() { var el = $messages[0]; $('#chat-jump').prop('hidden', !conversation() || el.scrollHeight - el.scrollTop - el.clientHeight < 240); }
    /** Scrolls to a message (loading older ones when needed). It keeps its gold outline until something else is opened. */
    function reveal(id) {
      var all = Chat.messagesOf(current), i = all.findIndex(function (m) { return m.id === id; }), from = all.findIndex(function (m) { return m.id === view.from; });
      if (i < 0) { UC.ui.toast(t('chat.msg.quoteGone'), { type: 'info' }); return; }
      if (i < from) { while (i > 0 && Chat.daysAgo(all[i - 1].createdAt) === Chat.daysAgo(all[i].createdAt)) { i--; } view.from = all[i].id; }
      renderMessages();
      var node = $messages.find('[data-msg="' + $.escapeSelector(id) + '"]')[0], el = $messages[0];
      if (node) { el.scrollTop += node.getBoundingClientRect().top - el.getBoundingClientRect().top - Math.max(16, (el.clientHeight - node.offsetHeight) / 2); jumpButton(); }
    }
    function goTo(id) { view.hit = id; view.find = null; renderHead(); reveal(id); if (!WIDE.matches && url.panel) { closePanel(); } }

    /* composer, or the reason why there is none */
    function renderFooter() {
      var c = conversation(), $composer = $('#chat-composer'), $closed = $('#chat-closed'), blocked = c && Chat.state(c.id).blocked;
      $composer.prop('hidden', !c || !!blocked); $closed.prop('hidden', !blocked);
      if (blocked) { $closed.html('<div class="chat-notice"><span>' + esc(t('chat.block.notice', { name: Chat.title(c) })) + '</span>' + UC.ui.button(t('chat.block.undo'), { variant: 'secondary', size: 'sm', attrs: { 'data-action': 'unblock' } }) + '</div>'); }
      if (!c || composer) { return; }
      composer = Chat.composer($composer, {
        menu: c.type === 'group' ? function () { return [{ key: 'poll', icon: 'chart', label: t('chat.poll.new') }, { key: 'session', icon: 'cal', label: t('chat.session.new') }]; } : null,
        onMenu: function (k) { special(k); }, onTyping: function () { Chat.broadcast({ type: 'typing', conversationId: c.id }); },
        onSend: function (payload) { send(c.id, payload); }, onEdit: function (m, text) { Chat.patch('messages', m.id, { text: text, editedAt: UC.util.isoNow() }); }
      });
      if (drafts[c.id]) { composer.reset(drafts[c.id]); }
    }

    /* ---------- info panel ---------- */
    function section(title, trail) { return '<div class="section-title chat-panel__section"><h3>' + esc(title) + '</h3>' + (trail || '') + '</div>'; }
    function more(panel, label, name) { return '<button type="button" class="chat-link" data-action="panel" data-key="' + panel + '"' + (name ? ' aria-label="' + esc(name) + '"' : '') + '>' + esc(label) + '</button>'; }
    function renderPanel() {
      var c = conversation(), $panel = $('#chat-panel'), g = groupOf(c), key = url.panel && url.panel !== 'info' ? url.panel : null;
      if (!c) { $panel.empty(); return; }
      var body = key === 'files' ? filesPanel(c) : g && key === 'members' ? membersPanel(g) : g && key === 'links' ? linksPanel(c) : g && key === 'polls' ? pollsPanel(c) : g ? groupPanel(c, g) : Chat.isProfessor(Chat.other(c)) ? professorPanel(c) : personPanel(c);
      $panel.html('<button type="button" class="icon-btn chat-panel__close" data-action="close-panel" aria-label="' + esc(t('chat.panel.close')) + '">' + UC.icon(PHONE.matches ? 'back' : 'x') + '</button>' + body);
    }
    function subHead(title, trail) { return '<div class="section-title chat-panel__section"><span class="chat-panel__back"><button type="button" class="icon-btn" data-action="panel" data-key="info" aria-label="' + esc(t('common.back')) + '">' + UC.icon('back') + '</button><h3>' + esc(title) + '</h3></span>' + (trail || '') + '</div>'; }
    function fileCards(list) { return list.length ? '<div class="chat-panel__files">' + list.map(function (x) { return ui.file(x.file); }).join('') + '</div>' : '<p class="chat-panel__none">' + esc(t('chat.panel.noFiles')) + '</p>'; }

    function personPanel(c) {
      var p = Chat.other(c), files = Chat.filesOf(c.id);
      return ui.personAvatar(p, 72) + '<h2 class="chat-panel__name">' + esc(p.name) + '</h2><p class="chat-panel__sub">' + esc(Chat.programLine(p)) + '</p><hr>' +
        section(t('chat.panel.sharedFiles'), files.length > 2 ? more('files', t('chat.panel.seeAll', { n: files.length })) : '') + fileCards(files.slice(0, 2)) + '<hr>' + muteRow(c) +
        '<button type="button" class="chat-panel__row" data-action="report">' + UC.icon('flag', { cls: 'chat-panel__danger' }) + '<span>' + esc(t('chat.report.row')) + '</span></button>';
    }
    function muteRow(c) {
      return '<label class="chat-panel__row">' + UC.icon('bell') + '<span class="grow">' + esc(t('chat.mute.row')) + '</span><span class="toggle"><input type="checkbox" role="switch" data-action="mute"' + (Chat.isMuted(c.id) ? ' checked' : '') + '><span class="toggle__track"></span></span></label>';
    }
    function professorPanel(c) {
      var p = Chat.other(c), mine = Chat.coursesOf(Chat.person(Chat.me.id)), courses = Chat.coursesOf(p).map(Chat.course);
      return ui.personAvatar(p, 72) + '<h2 class="chat-panel__name">' + esc(p.name) + '</h2><p>' + ui.roleTag('professor') + '</p><p class="chat-panel__sub">' + esc(Chat.programLine(p)) + '</p><hr>' + section(t('chat.panel.courses')) +
        courses.map(function (x) { return ui.row({ titleHtml: mine.indexOf(x.code) > -1 ? '<a href="' + esc(Chat.link.course(x.code, 'announcements')) + '">' + esc(x.name) + '</a>' : esc(x.name), sub: x.code }); }).join('') + '<hr>' + section(t('chat.panel.availability')) +
        (p.quietHours ? ui.row({ icon: 'clock', title: t('chat.office.quietHours'), sub: p.quietHours.from + ' – ' + p.quietHours.to }) : '') + (p.repliesWithinDays ? ui.row({ icon: 'bell', title: t('chat.office.repliesWithin'), sub: Chat.tn('chat.office.workingDays', p.repliesWithinDays) }) : '') +
        '<div class="chat-panel__bottom">' + UC.ui.button(t('chat.profile.view'), { variant: 'secondary', block: true, attrs: { 'data-action': 'profile' } }) + '</div>';
    }
    function memberRow(g, id) {
      var p = Chat.person(id), role = Chat.member(g, id).role;
      var tag = id === Chat.me.id ? ui.tag(t('chat.members.you')) : role === 'admin' ? ui.tag(t('chat.members.admin'), 'danger') : role === 'moderator' ? ui.tag(t('chat.members.moderator'), 'warning') : Chat.isProfessor(p) ? ui.roleTag('professor') : '';
      return ui.row({ cls: 'chat-info-row--member', lead: ui.personAvatar(p, 32), title: Chat.displayName(p), trail: tag });
    }
    function members(g, limit) {
      var ids = g.members.map(function (m) { return m.id; }), known = limit ? ids.slice(0, limit) : ids, rest = Chat.memberCount(g) - known.length;
      return known.map(function (id) { return memberRow(g, id); }).join('') + (rest > 0 ? (limit && ids.length > limit ? more('members', t('chat.members.more', { n: rest })) : '<p class="chat-panel__none">' + esc(t('chat.members.more', { n: rest })) + '</p>') : '');
    }
    function addButton(g) { return Chat.canModerate(g) ? '<button type="button" class="chat-link" data-action="add-members">' + esc(t('chat.members.add')) + '</button>' : ''; }
    function groupPanel(c, g) {
      var course = Chat.course(g.courseCode), files = Chat.filesOf(c.id), links = Chat.linksOf(c.id).length, polls = specials(c).length;
      return ui.groupAvatar(g.name, 72) + '<h2 class="chat-panel__name">' + esc(g.name) + '</h2><p class="chat-panel__sub chat-panel__sub--small">' + (course ? esc(course.name + ' (' + course.code + ')') + ' · ' : '') + esc(t('chat.group.createdBy', { name: Chat.displayName(Chat.person(g.createdBy)) })) + '</p><hr>' +
        section(t('chat.members.title', { n: Chat.memberCount(g) }), addButton(g)) + members(g, 4) + '<hr>' + section(t('chat.panel.files'), files.length ? more('files', String(files.length), t('chat.panel.seeAll', { n: files.length })) : '') + fileCards(files.slice(0, 1)) +
        '<hr><button type="button" class="chat-panel__row" data-action="panel" data-key="polls">' + UC.icon('chart') + '<span class="grow">' + esc(t('chat.panel.polls')) + '</span><span class="chat-link">' + polls + '</span></button><button type="button" class="chat-panel__row" data-action="panel" data-key="links">' + UC.icon('globe') + '<span class="grow">' + esc(t('chat.panel.links')) + '</span><span class="chat-link">' + links + '</span></button>' +
        '<div class="chat-panel__bottom">' + UC.ui.button(t('chat.leave.action'), { variant: 'outline-danger', block: true, icon: 'back', attrs: { 'data-action': 'leave' } }) + '</div>';
    }
    function membersPanel(g) { return subHead(t('chat.members.title', { n: Chat.memberCount(g) }), addButton(g)) + members(g); }
    function filesPanel(c) { var files = Chat.filesOf(c.id); return subHead(t('chat.panel.files') + ' (' + files.length + ')') + fileCards(files); }
    function linksPanel(c) {
      var list = Chat.linksOf(c.id);
      return subHead(t('chat.panel.links')) + (list.length ? list.map(function (x) { return ui.row({ icon: 'globe', titleHtml: '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.url.replace(/^https?:\/\//, '')) + '</a>', sub: Chat.shortName(Chat.person(x.message.senderId)) + ' · ' + Chat.day(x.message.createdAt) }); }).join('') : '<p class="chat-panel__none">' + esc(t('chat.panel.noLinks')) + '</p>');
    }
    function specials(c) { return Chat.messagesOf(c.id).filter(function (m) { return m.type === 'poll' || m.type === 'session'; }); }
    function pollsPanel(c) {
      return subHead(t('chat.panel.polls')) + (specials(c).map(function (m) {
        var poll = m.type === 'poll', votes = poll ? m.options.reduce(function (n, o) { return n + o.votes.length; }, 0) : 0;
        return '<button type="button" class="chat-panel__row chat-panel__row--two" data-action="go-to" data-target="' + esc(m.id) + '">' + UC.icon(poll ? 'chart' : 'cal', { cls: poll ? 'chat-panel__poll' : 'chat-panel__session' }) + '<span class="chat-info-row__body"><span class="chat-info-row__title">' + esc(poll ? t('chat.preview.poll', { text: m.text }) : t('chat.panel.sessionRow', { time: Chat.dayTime(m.start) })) + '</span><span class="chat-info-row__sub">' +
          esc(poll ? t(Chat.pollClosed(m) ? 'chat.poll.closed' : 'chat.poll.open') + ' · ' + Chat.tn('chat.poll.votes', votes) : t('chat.panel.going', { n: m.rsvp.going.length })) + '</span></span></button>';
      }).join('') || '<p class="chat-panel__none">' + esc(t('chat.panel.noPolls')) + '</p>') + '<hr>' + UC.ui.button(t('chat.poll.new'), { variant: 'tonal', block: true, icon: 'chart', attrs: { 'data-action': 'new-poll' } }) + UC.ui.button(t('chat.session.schedule'), { variant: 'tonal', block: true, icon: 'cal', attrs: { 'data-action': 'new-session' } });
    }
    function openPanel(key) {
      if (WIDE.matches) { UC.store.set('chat:panelClosed', false); setUrl({ panel: key === 'info' ? null : key }); } else { setUrl({ panel: key || 'info' }, !url.panel); }
      renderPanel(); renderMode(); $('#chat-panel').scrollTop(0);
      if (!WIDE.matches) { $('.chat-panel__close').trigger('focus'); }
    }
    function closePanel() {
      if (WIDE.matches) { UC.store.set('chat:panelClosed', true); }
      setUrl({ panel: null }); renderPanel(); renderMode();
      if (!WIDE.matches) { $('[data-action="toggle-panel"]').trigger('focus'); }
    }

    /* ---------- sending ---------- */
    function send(cid, payload) {
      var m = { id: UC.util.uid('m'), conversationId: cid, senderId: Chat.me.id, type: 'text', text: payload.text, files: payload.files, replyTo: payload.replyTo, reactions: {}, starredBy: [], createdAt: UC.util.isoNow(), _status: 'sending' };
      Chat.data.messages.push(m); deliver(m);
    }
    function deliver(m) {
      var row = $.extend({}, m); delete row._status;
      m._status = 'sending'; view.engaged = true;
      Chat.changed(); if (m.conversationId === current) { scrollToEnd(); }
      UC.api.collection('messages').create(row).then(function () {
        delete m._status; Chat.changed(); Chat.broadcast({ type: 'data' }); answer(m);
      }, function () { m._status = 'failed'; Chat.changed(); });
    }
    function special(kind) {
      var c = conversation(), g = groupOf(c);
      function post(row) { Chat.add('messages', $.extend({ conversationId: c.id, senderId: Chat.me.id, files: [], replyTo: null, reactions: {}, starredBy: [] }, row)); if (c.id === current) { scrollToEnd(); } }
      if (kind === 'poll') { Chat.dialogs.poll(post); } else if (kind === 'session') { Chat.dialogs.session(g, post); }
    }

    /* ---------- simulated real time (skipped for people who are open in another tab) ---------- */
    function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function setTyping(cid, who, ms) {
      typing[cid] = who; if (cid === current) { renderMessages(); }
      clearTimeout(simulated['t' + cid]); simulated['t' + cid] = setTimeout(function () { delete typing[cid]; if (cid === current) { renderMessages(); } }, ms);
    }
    function simulateTyping(cid) {
      var c = conversation(), p = c && c.type === 'direct' ? Chat.other(c) : null;
      if (p && p.typingIn === cid && !simulated[cid]) { simulated[cid] = true; setTyping(cid, p.id, 12000); }
    }
    function incoming(cid, senderId, text, o) {
      delete typing[cid];
      Chat.add('messages', $.extend({ conversationId: cid, senderId: senderId, type: 'text', text: text, files: [], replyTo: null, reactions: {}, starredBy: [] }, o));
    }
    function answer(m) {
      var c = Chat.find('conversations', m.conversationId), p = c && c.type === 'direct' ? Chat.other(c) : null;
      if (!c || (p && Chat.data.live[p.id])) { return; }
      if (!p) { var reader = Chat.memberIds(c).filter(function (id) { return id !== Chat.me.id && Chat.isOnline(Chat.person(id)) && !Chat.data.live[id]; })[0]; if (reader) { later(1500, function () { seen(c.id, reader); }); } return; }
      if (Chat.isProfessor(p)) { later(900, function () { autoReply(c, p); }); return; }
      if (!Chat.isOnline(p)) { return; }
      later(1000, function () { seen(c.id, p.id); });
      if ((p.replies || []).length) {
        later(1800, function () { setTyping(c.id, p.id, 4000); });
        later(4000, function () { simulated.n = (simulated.n || 0) + 1; incoming(c.id, p.id, p.replies[(simulated.n - 1) % p.replies.length]); seen(c.id, p.id); });
      }
    }
    function seen(cid, userId) { Chat.setState(cid, { readAt: UC.util.isoNow() }, { userId: userId, quiet: true }); }
    /** Office hours, busy and quiet hours answer by themselves, at most once an hour. */
    function autoReply(c, p) {
      var s = Chat.officeStatus(p), hourAgo = new Date(Date.now() - 3600000).toISOString();
      if (['office', 'busy', 'quiet'].indexOf(s.key) < 0 || Chat.messagesOf(c.id).some(function (m) { return m.auto && m.createdAt > hourAgo; })) { return; }
      incoming(c.id, p.id, t('chat.auto.' + s.key, { time: s.until || '', days: Chat.tn('chat.office.workingDays', p.repliesWithinDays || 1) }), { auto: true });
    }

    /* ---------- message actions ---------- */
    function messageFrom(el) { return Chat.find('messages', $(el).closest('[data-msg]').attr('data-msg')); }
    function abilities(m, c) {
      var g = groupOf(c), mine = m.senderId === Chat.me.id;
      return { reply: true, forward: m.type === 'text', pin: !g || Chat.canModerate(g), pinned: (c.pins || []).indexOf(m.id) > -1, edit: mine && m.type === 'text' && !m.forwarded, remove: mine || (!!g && Chat.isGroupAdmin(g)) };
    }
    function messageMenu(at, m, onlyReactions) {
      var c = conversation();
      if (!m || m._status || m.type === 'system' || Chat.state(c.id).blocked) { return; }
      ui.messageMenu(at, m, abilities(m, c), onlyReactions, function (key) { messageAction(key, m, c); });
    }
    function messageAction(key, m, c) {
      if (key.indexOf('react:') === 0) { Chat.toggleReaction('messages', m, key.slice(6)); }
      if (key === 'reply') { composer.reply(m); }
      if (key === 'copy') { Chat.copy(m.text); }
      if (key === 'forward') { Chat.dialogs.forward(m); }
      if (key === 'star') { Chat.toggleStar('messages', m); }
      if (key === 'pin') { view.pin = 0; Chat.patch('conversations', c.id, { pins: Chat.toggled(c.pins || [], m.id) }); }
      if (key === 'calendar') { Chat.sessionToCalendar(m); }
      if (key === 'edit') { composer.edit(m); }
      if (key === 'delete') {
        UC.ui.confirm({ title: t('chat.delete.title'), text: t('chat.delete.text'), danger: true, confirmLabel: t('common.delete') }).then(function (ok) {
          if (!ok) { return; }
          if ((c.pins || []).indexOf(m.id) > -1) { Chat.patch('conversations', c.id, { pins: c.pins.filter(function (x) { return x !== m.id; }) }); }
          Chat.drop('messages', m.id);
        });
      }
    }
    function meetingAnswer(m, answer) {
      var c = conversation(), other = Chat.other(c), professor = Chat.isProfessor(other) ? other : Chat.person(Chat.me.id);
      function save(patch) {
        Chat.patch('messages', m.id, patch).then(function (ok) {
          if (ok) { UC.notify.add({ userId: other.id, type: 'event', title: t('chat.notify.meeting.' + patch.status, { name: Chat.displayName(Chat.me) }), body: Chat.longDate(m.start) + ' · ' + Chat.range(m.start, m.end), target: 'pages/chat/chat-hub.html?c=' + c.id + '&msg=' + m.id }); }
        });
      }
      if (answer === 'reschedule') { Chat.dialogs.meeting(professor, { reschedule: true }, function (slot) { save({ status: 'rescheduled', start: slot.start, end: slot.end, place: slot.place }); }); return; }
      save({ status: answer === 'accept' ? 'confirmed' : 'declined' });
    }
    function block(c) {
      Chat.dialogs.block(c).then(function (ok) { if (ok) { Chat.setState(c.id, { blocked: true }); UC.ui.toast(t('chat.block.done', { name: Chat.title(c) }), { type: 'success' }); } });
    }
    function threadMenu(at) {
      var c = conversation(), g = groupOf(c), muted = Chat.isMuted(c.id), admin = g && Chat.isGroupAdmin(g);
      Chat.menu(at, [
        { key: 'mute', icon: 'bell', label: t(muted ? 'chat.mute.undo' : 'chat.mute.action') },
        { key: 'archive', icon: 'down', label: t(Chat.isArchived(c) ? 'chat.archive.undo' : 'chat.archive.action') },
        { key: 'saved', icon: 'star', label: t('chat.saved.title') },
        admin && { key: 'settings', icon: 'sliders', label: t('chat.settings.menu'), badge: Chat.pendingFor(g).length },
        g ? { key: 'leave', icon: 'out', label: t('chat.leave.action'), danger: true } : { key: 'report', icon: 'flag', label: t('chat.report.row'), danger: true }
      ], function (k) {
        if (k === 'mute') { if (muted) { Chat.setState(c.id, { mutedUntil: null }); } else { Chat.dialogs.mute(c.id); } }
        if (k === 'archive') {
          if (Chat.isArchived(c)) { Chat.setState(c.id, { archivedAt: null }); return; }
          Chat.setState(c.id, { archivedAt: UC.util.isoNow() }); UC.ui.toast(t('chat.archive.done'), { type: 'success' }); backToList();
        }
        if (k === 'saved') { location.href = 'saved.html'; }
        if (k === 'settings') { location.href = Chat.link.settings(g.id, Chat.pendingFor(g).length ? 'requests' : 'overview'); }
        if (k === 'leave') { leave(g); }
        if (k === 'report') { report(c); }
      });
    }
    function report(c) { Chat.dialogs.report(c, function () { block(c); }); }
    function leave(g) { Chat.dialogs.leave(g).then(function (ok) { if (ok) { UC.ui.toast(t('chat.leave.done', { name: g.name }), { type: 'success' }); backToList(); } }); }
    /** Leaves the current thread: the list on phones, the top chat on larger screens */
    function backToList() { setUrl({ c: null, msg: null, panel: null }); show((Chat.inbox()[0] || {}).id || null); }
    function newChat() { Chat.dialogs.newChat(function (cid) { closeSearch(); open(cid); }); }

    /* ---------- events ---------- */
    var actions = {
      retry: start, 'new-chat': newChat, unblock: function () { Chat.setState(current, { blocked: false }); },
      filter: function (el) { setUrl({ f: el.getAttribute('data-key') }); renderList(); $('.chat-filter[data-key="' + url.f + '"]').trigger('focus'); },
      type: function (el) { selected = 0; setUrl({ type: el.getAttribute('data-key') }); renderList(); $('.chat-filter[data-key="' + url.type + '"]').trigger('focus'); },
      'clear-search': function () { closeSearch(); renderAll(); $search.trigger('focus'); },
      back: function () { backToList(); }, earlier: function () {
        var all = Chat.messagesOf(current), i = all.findIndex(function (m) { return m.id === view.from; }), el = $messages[0], bottom = el.scrollHeight - el.scrollTop;
        view.from = all[Math.max(0, i - 20)].id; renderMessages(); el.scrollTop = el.scrollHeight - bottom;
      },
      'to-bottom': scrollToEnd, video: function () { UC.ui.toast(t('chat.thread.videoSoon'), { type: 'info' }); },
      find: function () { view.find = makeFind(current, '', true); renderHead(); $('#chat-find').trigger('focus'); },
      'find-next': function () { view.find.i = (view.find.i + 1) % view.find.hits.length; goToHit(); },
      'find-close': function () { view.find = null; renderHead(); renderMessages(); $('[data-action="find"]').trigger('focus'); },
      'toggle-panel': function () { if (panelOpen()) { closePanel(); } else { openPanel('info'); } }, 'close-panel': closePanel,
      panel: function (el) { openPanel(el.getAttribute('data-key')); }, 'thread-menu': threadMenu,
      'next-pin': function () { view.pin += 1; renderBars(); $('.chat-pins__count').trigger('focus'); },
      'fold-pins': function () { UC.store.update('chat:pinsFolded', function (o) { o[current] = !o[current]; return o; }, {}); renderBars(); $('.chat-pins__fold').trigger('focus'); },
      'go-to': function (el) { goTo(el.getAttribute('data-target')); },
      'request-meeting': function () { var c = conversation(); Chat.dialogs.meeting(Chat.other(c), {}, function (slot) { Chat.add('messages', $.extend({ conversationId: c.id, senderId: Chat.me.id, type: 'meeting', status: 'pending', files: [], replyTo: null, reactions: {}, starredBy: [] }, slot)).then(function (ok) { if (ok) { UC.ui.toast(t('chat.meeting.sent'), { type: 'success' }); } }); scrollToEnd(); }); },
      meeting: function (el) { meetingAnswer(messageFrom(el), el.getAttribute('data-answer')); },
      'message-menu': function (el) { messageMenu(el, messageFrom(el)); }, 'react-menu': function (el) { messageMenu(el, messageFrom(el), true); },
      react: function (el) { Chat.toggleReaction('messages', messageFrom(el), el.getAttribute('data-key')); },
      'retry-send': function (el) { var m = messageFrom(el); m.createdAt = UC.util.isoNow(); deliver(m); },
      'open-file': function (el) { Chat.openFile(el.getAttribute('data-file')); }, vote: function (el) { Chat.vote(messageFrom(el), el.getAttribute('data-option')); },
      rsvp: function (el) { Chat.rsvp(messageFrom(el), el.getAttribute('data-answer')); }, 'to-calendar': function (el) { Chat.sessionToCalendar(messageFrom(el)); },
      wave: function () { send(current, { text: '👋', files: [], replyTo: null }); }, 'new-poll': function () { special('poll'); }, 'new-session': function () { special('session'); },
      'add-members': function () { Chat.dialogs.addMembers(groupOf(conversation())); }, report: function () { report(conversation()); }, leave: function () { leave(groupOf(conversation())); }, profile: function () { Chat.dialogs.profile(Chat.other(conversation())); }
    };
    $page.on('click', '[data-action]', function () {
      var key = this.getAttribute('data-action');
      if (key !== 'mute' && actions[key]) { actions[key](this); }
    }).on('change', '[data-action="mute"]', function () { Chat.setState(current, { mutedUntil: this.checked ? 'forever' : null }); $('[data-action="mute"]').trigger('focus');
    }).on('click', '[data-conversation],[data-result]', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) { return; }
      e.preventDefault();
      if (this.hasAttribute('data-result')) { openResult(+this.getAttribute('data-result')); } else { open(this.getAttribute('data-conversation')); }
    }).on('contextmenu', '.chat-bubble, .chat-card', function (e) {
      if (e.target.tagName === 'A' || String(window.getSelection())) { return; }
      e.preventDefault(); messageMenu({ x: e.clientX, y: e.clientY }, messageFrom(this));
    }).on('input', '#chat-find', UC.util.debounce(function () { if (view.find) { view.find = makeFind(current, $('#chat-find').val(), true); goToHit(); } }, 200))
      .on('keydown', '#chat-find', function (e) { if (e.key === 'Enter' && view.find && view.find.hits.length > 1) { e.preventDefault(); actions['find-next'](); } if (e.key === 'Escape') { actions['find-close'](); } });

    $search.on('input', UC.util.debounce(function () { selected = 0; setUrl({ q: $search.val() }); renderList(); $rows.scrollTop(0); }, 200)).on('keydown', function (e) {
      if (e.key === 'Escape' && url.q) { actions['clear-search'](); }
      if (!results.length || !url.q) { return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length; markSelected();
        $('#chat-result-' + selected)[0].scrollIntoView({ block: 'nearest' });
      }
      if (e.key === 'Enter') { e.preventDefault(); openResult(selected); }
    });
    $('#chat-thread').on('pointerdown focusin keydown', engage);
    $messages.on('scroll', jumpButton);
    $(document).on('visibilitychange', markRead)
      .on('keydown', function (e) {
        // browsers keep Ctrl+N for themselves in a normal tab, so Alt+N works everywhere
        if ((e.ctrlKey || e.altKey) && !e.shiftKey && !e.metaKey && e.key.toLowerCase() === 'n' && loaded && !$('.modal-backdrop').length) { e.preventDefault(); newChat(); }
        if (e.key === 'Escape' && !WIDE.matches && url.panel && !$('.chat-pop, .modal-backdrop').length) { closePanel(); }
      })
      .on('uc:lang', function () { if (loaded) { if (composer && current) { drafts[current] = composer.draft(); composer = null; } renderAll(); } })
      .on('uc:chat:typing', function (e, cid, who) { if (Chat.find('conversations', cid)) { setTyping(cid, who, 3500); } })
      .on('uc:chat', changed);
    $(window).on('popstate', function () { if (loaded) { applyUrl(); } });
    WIDE.addEventListener('change', function () { if (loaded) { renderPanel(); renderMode(); } });
    PHONE.addEventListener('change', function () { if (loaded) { renderPanel(); renderMode(); } });

    /** Runs after every local or remote data change */
    var lastSeen = null;
    function changed() {
      if (!loaded) { return; }
      var c = conversation(), last, focus = document.activeElement, key = focus && $page[0].contains(focus) ? focusKey(focus) : null;
      if (!c || !Chat.isMine(c)) { var next = (Chat.inbox()[0] || {}).id || null; if (next !== current) { if (url.c) { setUrl({ c: null, msg: null, panel: null }); } show(next); return; } }
      renderList(); if (!(view.find && view.find.input)) { renderHead(); } renderBars(); renderMessages(); renderFooter(); renderPanel(); renderMode();
      if (key) { var el = $page.find(key)[0]; if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); } }
      last = Chat.data.messages.filter(function (m) { return m.senderId !== Chat.me.id && m.type !== 'system'; }).sort(Chat.newestFirst)[0];
      if (last && lastSeen && last.createdAt > lastSeen && Chat.isMine(Chat.find('conversations', last.conversationId) || { type: 'direct', memberIds: [] })) { $('#chat-live').text(t('chat.msg.announce', { name: Chat.displayName(Chat.person(last.senderId)), text: Chat.bodyText(last) })); }
      lastSeen = last ? last.createdAt : '';
      markRead();
    }
    /** Panes are re-rendered as HTML: remember which control had the focus */
    function focusKey(el) {
      var msg = $(el).closest('[data-msg]').attr('data-msg'), parts = ['data-action', 'data-key', 'data-option', 'data-answer', 'data-conversation', 'data-result'].filter(function (a) { return el.hasAttribute(a); }).map(function (a) { return '[' + a + '="' + $.escapeSelector(el.getAttribute(a)) + '"]'; }).join('');
      return parts && !el.id ? (msg ? '[data-msg="' + $.escapeSelector(msg) + '"] ' : '') + parts : null;
    }

    /* ---------- start ---------- */
    function start() {
      var to = qs.get('to'), wantsNew = qs.get('new');
      loaded = false; UC.ui.state($rows, 'loading', { count: 7 }); $messages.html('<div class="chat-loading">' + UC.ui.skeleton('list', 4) + '</div>');
      $('#chat-composer,#chat-closed,#chat-head').prop('hidden', true); $chat.addClass('chat--no-panel');
      Chat.load().then(function () {
        loaded = true; Chat.updateBadge(); applyUrl(true);
        if (wantsNew) { setUrl({}); newChat(); }
        if (to && Chat.data.people[to] && to !== Chat.me.id) {
          setUrl({});
          if (Chat.canMessage(Chat.person(to))) { Chat.startDirect(to).then(function (cid) { if (cid) { open(cid); } }); } else { UC.ui.toast(t('chat.new.privacy'), { type: 'info' }); }
        }
      }, function () { UC.ui.state($rows, 'error'); $messages.empty(); });
    }
    start();
  });
})(jQuery, window.UC);
