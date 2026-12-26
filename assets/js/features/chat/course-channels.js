/* ==========================================================================
   UniChat · Course channels · OWNER: Dev 2
   Figma: Course channels (announcement-only + discussion). URL: ?course=CS201&channel=announcements&post=<id>
   Every course has the same five channels (UC.chat.CHANNELS). Each channel keeps its own read and muted state in
   chatStates, scope "ch:<course>:<channel>". Announcements and materials are written by the professor only.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, qs = UC.util.qs;

  UC.ready(function () {
    var ui = Chat.ui, $page = $('#page-content'), $chat = $('#chat'), $messages = $('#chat-messages'), $composer = $('#chat-composer'), $closed = $('#chat-closed');
    var PHONE = window.matchMedia('(max-width: 767px)'), course = null, channel = null, chosen = false, hit = null, loaded = false, composer = null, composerFor = '';

    function scope(key) { return 'ch:' + course.code + ':' + (key || channel); }
    function posts(key) { return Chat.data.posts.filter(function (p) { return p.courseCode === course.code && p.channel === (key || channel); }).sort(Chat.newestFirst); }
    function unread(key) { var since = Chat.state(scope(key)).readAt || ''; return posts(key).filter(function (p) { return p.senderId !== Chat.me.id && p.createdAt > since; }); }
    function canPost() { return channel === 'announcements' || channel === 'materials' ? UC.auth.can('chatPostAnnouncement') && course.professorId === Chat.me.id : true; }
    function groups() { return Chat.data.groups.filter(function (g) { return g.kind === 'study' && g.courseCode === course.code && (g.privacy !== 'invite' || Chat.member(g)); }); }

    function readUrl() {
      var mine = Chat.myCourses(), wanted = qs.get('course'), key = qs.get('channel');
      course = mine.filter(function (c) { return c.code === wanted; })[0] || null;
      if (wanted && !course && mine.length) { UC.ui.toast(t('chat.err.noCourse'), { type: 'error' }); }
      course = course || mine[0] || null;
      chosen = Chat.CHANNELS.some(function (c) { return c.key === key; });
      channel = chosen ? key : 'announcements'; hit = qs.get('post');
    }
    function go(code, key, post) {
      history.pushState(null, '', location.href); qs.set({ course: code, channel: key, post: post || '' });
      readUrl(); render(true);
    }

    /* ---------- render ---------- */
    function render(moved) {
      if (!course) {
        $chat.addClass('chat--empty'); $('#channel-head,#channel-list,#channel-foot').empty(); $('#chat-head').prop('hidden', true); $composer.prop('hidden', true); $closed.prop('hidden', true);
        UC.ui.state($messages, 'empty', { icon: 'book', title: t('chat.channel.noneTitle'), text: t('chat.channel.noneText') }); return;
      }
      $chat.removeClass('chat--empty').toggleClass('chat--thread', chosen);
      renderList(); renderHead(); renderPosts(moved); renderFoot();
      if (loaded && (chosen || !PHONE.matches) && !document.hidden && unread().length) { Chat.setState(scope(), { readAt: UC.util.isoNow() }, { quiet: true }); }
    }
    function meta(key) {
      if (key === 'announcements') { return t('chat.channel.professorOnly'); }
      if (key === 'general-discussion') { var n = unread(key).length; return n ? t('chat.channel.new', { n: n }) : ''; }
      if (key === 'questions') { var open = posts(key).filter(function (p) { return !p.answers.length; }).length; return open ? t('chat.channel.unanswered', { n: open }) : ''; }
      if (key === 'materials') { var latest = unread(key)[0]; return latest ? t('chat.channel.newFile', { name: latest.title }) : ''; }
      return '';
    }
    function renderList() {
      var many = Chat.myCourses().length > 1, name = esc(course.name), line = course.code + ' · ' + Chat.tn('chat.group.members', course.memberCount) + ' · ' + Chat.shortName(Chat.person(course.professorId));
      $('#channel-head').html('<h1 class="chat-course__name">' + (many ? '<button type="button" class="chat-course__switch" data-action="courses" aria-haspopup="menu" aria-expanded="false" title="' + esc(t('chat.channel.switch')) + '"><span class="truncate">' + name + '</span>' + UC.icon('chevd') + '</button>' : name) + '</h1><p class="chat-course__line">' + esc(line) + '</p>');
      $('#channel-list').html(Chat.CHANNELS.map(function (c) {
        var on = c.key === channel && (chosen || !PHONE.matches), info = meta(c.key), muted = Chat.isMuted(scope(c.key));
        return '<a class="chat-channel' + (on ? ' is-active' : '') + '" href="' + esc(Chat.link.course(course.code, c.key)) + '" data-channel="' + c.key + '"' + (on ? ' aria-current="page"' : '') + '>' + UC.icon(c.icon) + '<span class="chat-channel__name"># ' + c.key + '</span>' + (muted ? UC.icon('bell', { cls: 'chat-channel__muted', label: t('chat.mute.muted') }) : '') + (info ? '<span class="chat-channel__meta">' + esc(info) + '</span>' : '') + '</a>';
      }).join(''));
      $('#channel-foot').html('<button type="button" class="chat-panel__row" data-action="members">' + UC.icon('users') + '<span class="grow">' + esc(t('chat.members.title', { n: course.memberCount })) + '</span>' + UC.icon('chev') + '</button>');
    }
    function renderHead() {
      var muted = Chat.isMuted(scope());
      function button(action, icon, label, more) { return '<button type="button" class="icon-btn chat-head__btn" data-action="' + action + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"' + (more || '') + '>' + UC.icon(icon) + '</button>'; }
      $('#chat-head').prop('hidden', false).html('<button type="button" class="icon-btn chat-back" data-action="back" aria-label="' + esc(t('chat.channel.back')) + '">' + UC.icon('back') + '</button><span class="avatar avatar--professor chat-head__channel" aria-hidden="true">#' + channel.charAt(0) + '</span>' +
        '<div class="chat-head__text"><h2 class="chat-head__name"># ' + channel + '</h2><p class="chat-head__sub">' + esc(canPost() && (channel === 'announcements' || channel === 'materials') ? t('chat.channel.youPost') : t('chat.channel.about.' + channel)) + '</p></div>' +
        button('mute', 'bell', t(muted ? 'chat.mute.undo' : 'chat.mute.action'), ' aria-pressed="' + muted + '"') + button('members', 'users', t('chat.members.title', { n: course.memberCount })) + button('menu', 'more', t('chat.thread.more'), ' aria-haspopup="menu" aria-expanded="false"'));
    }
    function author(p, trail) {
      var who = Chat.person(p.senderId);
      return '<header class="chat-post__head">' + ui.personAvatar(who, 32) + '<strong>' + esc(Chat.displayName(who)) + '</strong>' + (Chat.isProfessor(who) ? ui.roleTag('professor') : '') + (trail || '') + '<time datetime="' + esc(p.createdAt) + '">' + esc(Chat.stamp(p.createdAt)) + '</time></header>';
    }
    function tools(p) {
      var starred = Chat.isStarred(p), own = p.senderId === Chat.me.id || course.professorId === Chat.me.id, label = t(starred ? 'chat.menu.unstar' : 'chat.menu.star');
      return '<span class="chat-post__tools"><button type="button" class="icon-btn' + (starred ? ' is-on' : '') + '" data-action="star" aria-pressed="' + starred + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + UC.icon('star') + '</button>' +
        (own ? '<button type="button" class="icon-btn" data-action="delete" aria-label="' + esc(t('common.delete')) + '" title="' + esc(t('common.delete')) + '">' + UC.icon('trash') + '</button>' : '') + '</span>';
    }
    function files(p) { return p.files.length ? '<div class="chat-post__files">' + p.files.map(ui.file).join('') + '</div>' : ''; }
    function shell(p, cls, html) { return '<article class="card chat-post' + cls + (p.id === hit ? ' is-hit' : '') + '" data-post="' + esc(p.id) + '">' + html + '</article>'; }
    var draw = {
      announcements: function (p) {
        var done = p.ackBy.indexOf(Chat.me.id) > -1;
        return shell(p, ' card--official', author(p, tools(p)) + '<h3 class="chat-post__title">' + esc(p.title) + '</h3>' + (p.text ? '<p class="chat-post__text">' + ui.text(p.text) + '</p>' : '') + files(p) +
          '<footer class="chat-post__foot">' + UC.icon('eye') + '<span class="grow">' + esc(t('chat.channel.seen', { n: Math.min(course.memberCount, p.seen + p.ackBy.length), total: course.memberCount })) + '</span>' +
          (UC.auth.can('chatPostAnnouncement') ? '' : UC.ui.button(t(done ? 'chat.channel.acknowledged' : 'chat.channel.acknowledge'), { variant: done ? 'ghost' : 'tonal', icon: 'check', attrs: { 'data-action': 'acknowledge', disabled: done } })) + '</footer>');
      },
      materials: function (p) { return shell(p, '', author(p, tools(p)) + '<h3 class="chat-post__title">' + esc(p.title) + '</h3>' + (p.text ? '<p class="chat-post__text">' + ui.text(p.text) + '</p>' : '') + files(p)); },
      questions: function (p) {
        return shell(p, '', author(p, (p.answers.length ? '' : ui.tag(t('chat.channel.open'), 'warning')) + tools(p)) + '<h3 class="chat-post__title">' + esc(p.title) + '</h3>' + (p.text ? '<p class="chat-post__text">' + ui.text(p.text) + '</p>' : '') +
          (p.answers.length ? '<ul class="chat-answers">' + p.answers.map(function (a) {
            var who = Chat.person(a.senderId);
            return '<li>' + ui.personAvatar(who, 28) + '<div><p class="chat-answers__head"><strong>' + esc(Chat.displayName(who)) + '</strong>' + (Chat.isProfessor(who) ? ui.roleTag('professor') : '') + '<time datetime="' + esc(a.createdAt) + '">' + esc(Chat.stamp(a.createdAt)) + '</time></p><p>' + ui.text(a.text) + '</p></div></li>';
          }).join('') + '</ul>' : '') +
          '<form class="chat-answer" data-form="answer"><input class="input" maxlength="1000" autocomplete="off" placeholder="' + esc(t('chat.channel.answerPh')) + '" aria-label="' + esc(t('chat.channel.answerTo', { title: p.title })) + '">' + UC.ui.button(t('chat.channel.answer'), { variant: 'tonal', attrs: { type: 'submit' } }) + '</form>');
      }
    };
    function renderPosts(moved) {
      var list = posts(), html = '', section = null, el = $messages[0], top = el.scrollTop, atEnd = el.scrollHeight - top - el.clientHeight < 60, typed = {};
      $messages.find('.chat-answer input').each(function () { if (this.value) { typed[$(this).closest('[data-post]').attr('data-post')] = this.value; } });
      if (channel === 'study-partners') {
        var g = groups();
        if (g.length) { $messages.html('<div class="chat-groups chat-groups--two">' + g.map(function (x) { return Chat.groupCard(x); }).join('') + '</div>'); } else { UC.ui.state($messages, 'empty', { icon: 'users', title: t('chat.channel.empty.study-partners'), text: t('chat.channel.emptyGroups') }); }
      } else if (!list.length) {
        UC.ui.state($messages, 'empty', { icon: Chat.CHANNELS.filter(function (c) { return c.key === channel; })[0].icon, title: t('chat.channel.empty.' + channel), text: t(canPost() ? 'chat.channel.emptyFirst' : 'chat.channel.emptyWait') });
      } else if (channel === 'general-discussion') {
        list.reverse().forEach(function (p) {
          var day = Chat.dividerDay(p.createdAt);
          if (day !== section) { section = day; html += ui.dateDivider(day); }
          html += ui.message(p, { group: true, ticks: false, tools: true, hit: p.id === hit, byId: function (id) { return Chat.find('posts', id); } });
        });
        $messages.html(html);
      } else {
        list.forEach(function (p) {
          var part = t(Chat.daysAgo(p.createdAt) < 7 ? 'chat.channel.thisWeek' : 'chat.channel.earlier');
          if (part !== section) { section = part; html += ui.dateDivider(part); }
          html += draw[channel](p);
        });
        $messages.html(html);
        Object.keys(typed).forEach(function (id) { $messages.find('[data-post="' + $.escapeSelector(id) + '"] .chat-answer input').val(typed[id]); });
      }
      var target = moved && hit && $messages.find('.is-hit')[0];
      if (target) { el.scrollTop += target.getBoundingClientRect().top - el.getBoundingClientRect().top - 60; } else if (channel === 'general-discussion' && (moved || atEnd)) { el.scrollTop = el.scrollHeight; } else { el.scrollTop = moved ? 0 : top; }
    }
    function renderFoot() {
      var key = course.code + channel, writes = canPost() && channel !== 'study-partners', notice = '';
      $composer.prop('hidden', !writes); $closed.prop('hidden', writes);
      if (!writes) {
        composerFor = '';
        if (channel === 'announcements') { notice = UC.icon('lock') + '<span>' + esc(t('chat.channel.readOnly')) + '</span><button type="button" class="chat-link" data-action="discuss">' + esc(t('chat.channel.openChannel')) + '</button>'; }
        if (channel === 'materials') { notice = UC.icon('lock') + '<span>' + esc(t('chat.channel.readOnlyFiles')) + '</span>'; }
        if (channel === 'study-partners') { notice = UC.icon('users') + '<span>' + esc(t('chat.channel.partners')) + '</span>' + (UC.auth.can('chatStudyGroups') ? '<a class="chat-link" href="create-group.html?course=' + encodeURIComponent(course.code) + '">' + esc(t('chat.groups.create')) + '</a>' : ''); }
        $closed.html('<div class="chat-notice">' + notice + '</div>'); return;
      }
      if (composerFor === key) { return; }
      composerFor = key;
      composer = Chat.composer($composer, { files: channel !== 'questions', placeholder: channel === 'general-discussion' ? undefined : t('chat.channel.write.' + channel), sendKey: channel === 'questions' ? 'chat.channel.ask' : channel === 'general-discussion' ? undefined : 'chat.channel.post', onSend: send, onEdit: function (m, text) { Chat.patch('posts', m.id, { text: text, editedAt: UC.util.isoNow() }); } });
    }

    /* ---------- actions ---------- */
    /** Outside the discussion the first line becomes the title and the rest the text */
    function send(payload) {
      var talk = channel === 'general-discussion', at = payload.text.indexOf('\n'), title = talk ? '' : at < 0 ? payload.text : payload.text.slice(0, at), text = talk ? payload.text : at < 0 ? '' : $.trim(payload.text.slice(at));
      var post = { id: UC.util.uid('cp'), courseCode: course.code, channel: channel, senderId: Chat.me.id, createdAt: UC.util.isoNow(), type: 'text', title: title || (talk ? '' : payload.files[0].name), text: text, files: payload.files, replyTo: payload.replyTo, reactions: {}, starredBy: [], ackBy: [], seen: 0, answers: [] };
      var tell = channel === 'announcements' ? Chat.data.users.filter(function (u) { return u.role === 'student' && Chat.coursesOf(Chat.person(u.id)).indexOf(course.code) > -1; }) : [], name = course.name;
      Chat.add('posts', post).then(function (ok) {
        if (ok) { tell.forEach(function (u) { UC.notify.add({ userId: u.id, type: 'official', title: name + ': ' + post.title, body: post.text, target: 'pages/chat/' + Chat.link.course(post.courseCode, post.channel, { post: post.id }) }); }); } else { composer.reset({ text: payload.text, files: payload.files, replyTo: null }); }
      });
      if (talk) { $messages[0].scrollTop = $messages[0].scrollHeight; } else { $messages[0].scrollTop = 0; }
    }
    function postFrom(el) { return Chat.find('posts', $(el).closest('[data-post],[data-msg]').attr('data-post') || $(el).closest('[data-msg]').attr('data-msg')); }
    function remove(p) { UC.ui.confirm({ title: t('chat.delete.title'), text: t('chat.delete.text'), danger: true, confirmLabel: t('common.delete') }).then(function (ok) { if (ok) { Chat.drop('posts', p.id); } }); }
    function messageMenu(at, p, onlyReactions) {
      var mine = p.senderId === Chat.me.id;
      ui.messageMenu(at, p, { reply: true, edit: mine, remove: mine || course.professorId === Chat.me.id }, onlyReactions, function (key) {
        if (key.indexOf('react:') === 0) { Chat.toggleReaction('posts', p, key.slice(6)); }
        if (key === 'reply') { composer.reply(p); }
        if (key === 'copy') { Chat.copy(p.text); }
        if (key === 'star') { Chat.toggleStar('posts', p); }
        if (key === 'edit') { composer.edit(p); }
        if (key === 'delete') { remove(p); }
      });
    }
    function members() {
      var people = Object.keys(Chat.data.people).map(Chat.person).filter(function (p) { return !Chat.isProfessor(p) && Chat.coursesOf(p).indexOf(course.code) > -1; }), rest = course.memberCount - people.length - 1;
      function row(p) { return ui.row({ cls: 'chat-info-row--member', lead: ui.personAvatar(p, 36, true), title: Chat.displayName(p), sub: Chat.programLine(p), trail: p.id === Chat.me.id ? ui.tag(t('chat.members.you')) : Chat.isProfessor(p) ? ui.roleTag('professor') : '' }); }
      UC.ui.modal.open({ title: t('chat.members.title', { n: course.memberCount }), size: 'sm', html: '<div class="chat-new__list" tabindex="0">' + [Chat.person(course.professorId)].concat(people).map(row).join('') + (rest > 0 ? '<p class="chat-panel__none">' + esc(t('chat.members.more', { n: rest })) + '</p>' : '') + '</div>' });
    }
    var actions = {
      retry: start, members: members, back: function () { qs.set({ channel: '', post: '' }); readUrl(); render(); $('.chat-channel').first().trigger('focus'); },
      courses: function (el) { Chat.menu(el, Chat.myCourses().map(function (c) { return { key: c.code, label: c.name + ' (' + c.code + ')', checked: c === course }; }), function (code) { if (PHONE.matches) { qs.set({ course: code, channel: '', post: '' }); readUrl(); render(true); } else { go(code, channel); } $('[data-action="courses"]').trigger('focus'); }); },
      mute: function () { if (Chat.isMuted(scope())) { Chat.setState(scope(), { mutedUntil: null }); } else { Chat.dialogs.mute(scope()); } },
      menu: function (el) {
        Chat.menu(el, [{ key: 'link', icon: 'copy', label: t('chat.channel.copyLink') }, { key: 'read', icon: 'check', label: t('chat.channel.readAll') }], function (k) {
          if (k === 'link') { Chat.copy(new URL(Chat.link.course(course.code, channel), location.href).href, t('chat.settings.copied')); }
          if (k === 'read') { Chat.CHANNELS.forEach(function (c) { if (unread(c.key).length) { Chat.setState(scope(c.key), { readAt: UC.util.isoNow() }, { quiet: true }); } }); UC.ui.toast(t('chat.channel.readDone'), { type: 'success' }); }
        });
      },
      discuss: function () { go(course.code, 'general-discussion'); }, star: function (el) { Chat.toggleStar('posts', postFrom(el)); }, 'delete': function (el) { remove(postFrom(el)); },
      acknowledge: function (el) { var p = postFrom(el); Chat.patch('posts', p.id, { ackBy: p.ackBy.concat(Chat.me.id) }).then(function (ok) { if (ok) { UC.ui.toast(t('chat.channel.ackDone'), { type: 'success' }); } }); },
      'open-file': function (el) { Chat.openFile(el.getAttribute('data-file')); }, react: function (el) { Chat.toggleReaction('posts', postFrom(el), el.getAttribute('data-key')); },
      'react-menu': function (el) { messageMenu(el, postFrom(el), true); }, 'message-menu': function (el) { messageMenu(el, postFrom(el)); },
      'go-to': function (el) { hit = el.getAttribute('data-target'); renderPosts(true); }
    };
    $page.on('click', '[data-action]', function () { var fn = actions[this.getAttribute('data-action')]; if (fn) { fn(this); } })
      .on('click', '[data-channel]', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) { return; } e.preventDefault(); go(course.code, this.getAttribute('data-channel')); if (!PHONE.matches) { $('[data-channel="' + channel + '"]').trigger('focus'); } })
      .on('contextmenu', '.chat-bubble', function (e) { if (e.target.tagName === 'A' || String(window.getSelection())) { return; } e.preventDefault(); messageMenu({ x: e.clientX, y: e.clientY }, postFrom(this)); })
      .on('submit', '[data-form="answer"]', function (e) {
        var $input = $(this).find('input'), text = $.trim($input.val()), p = postFrom(this);
        e.preventDefault(); if (!text) { $input.trigger('focus'); return; }
        $input.val('');
        Chat.patch('posts', p.id, { answers: p.answers.concat({ senderId: Chat.me.id, createdAt: UC.util.isoNow(), text: text }) }).then(function (ok) {
          if (!ok) { $page.find('[data-post="' + $.escapeSelector(p.id) + '"] .chat-answer input').val(text); return; }
          if (p.senderId !== Chat.me.id && Chat.find('users', p.senderId)) { UC.notify.add({ userId: p.senderId, type: 'message', title: t('chat.notify.answer', { name: Chat.displayName(Chat.me) }), body: text, target: 'pages/chat/' + Chat.link.course(p.courseCode, p.channel, { post: p.id }) }); }
        });
      });
    Chat.bindGroupCards($messages);
    $(document).on('uc:chat', function () {
      if (!loaded) { return; }
      var el = document.activeElement, $in = el && $page[0].contains(el) ? $(el) : null, post = $in && $in.closest('[data-post]').attr('data-post'), act = $in && $in.attr('data-action'), typing = $in && $in.closest('.chat-answer').length;
      render();
      if (post && (act || typing)) { $page.find('[data-post="' + $.escapeSelector(post) + '"] ' + (typing ? '.chat-answer input' : '[data-action="' + act + '"]')).trigger('focus'); } else if (act) { $page.find('[data-action="' + act + '"]').first().trigger('focus'); }
    }).on('uc:lang', function () { if (loaded) { composerFor = ''; render(); } }).on('visibilitychange', function () { if (loaded && !document.hidden) { render(); } });
    $(window).on('popstate', function () { if (loaded) { readUrl(); render(true); } });
    PHONE.addEventListener('change', function () { if (loaded) { render(); } });

    function start() {
      loaded = false; $('#channel-list').html(UC.ui.skeleton('list', 5)); $messages.html(UC.ui.skeleton('cards', 3)); $('#chat-head').prop('hidden', true); $composer.prop('hidden', true); $closed.prop('hidden', true);
      Chat.load().then(function () { loaded = true; Chat.updateBadge(); readUrl(); render(true); }, function () { $('#channel-list').empty(); UC.ui.state($messages, 'error'); $chat.addClass('chat--empty'); });
    }
    start();
  });
})(jQuery, window.UC);
