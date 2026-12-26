/* ==========================================================================
   UniChat · chat message components · OWNER: Dev 2
   UC.chat.ui.*: functions that return HTML strings (all data is escaped here). No events, no data access.
   Reference board with every state: pages/chat/message-states.html
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, icon = UC.icon;
  var ui = Chat.ui = {};

  /* ---------- avatars ---------- */
  /** Groups use the first letters of the last two words ("DS Exam Prep" → EP) on the community color. */
  ui.groupAvatar = function (name, size, text) {
    var w = String(name).trim().split(/\s+/), letters = text || (w.length > 1 ? w[w.length - 2].charAt(0) + w[w.length - 1].charAt(0) : w[0].slice(0, 2));
    return '<span class="avatar chat-avatar--group" style="--s:' + size + 'px" role="img" aria-label="' + esc(name) + '">' + esc(letters) + '</span>';
  };
  ui.personAvatar = function (p, size, dot) {
    var a = UC.ui.avatar({ name: Chat.displayName(p), role: p.role }, { size: size });
    return dot && Chat.isOnline(p) ? '<span class="chat-presence">' + a + '<span class="chat-presence__dot" title="' + esc(t('chat.person.online')) + '"></span></span>' : a;
  };
  ui.chatAvatar = function (c, size, dot) { return c.type === 'direct' ? ui.personAvatar(Chat.other(c), size, dot) : ui.groupAvatar(Chat.title(c), size); };
  ui.tag = function (text, tone, iconName) { return '<span class="chip chat-tag' + (tone ? ' chip--' + tone : '') + '">' + (iconName ? icon(iconName) : '') + esc(text) + '</span>'; };
  ui.roleTag = function (role) { return ui.tag(t('role.' + role), role); };

  /* ---------- text ---------- */
  function marked(text, q) {
    if (!q) { return esc(text); }
    var out = '', low = text.toLowerCase(), needle = q.toLowerCase(), from = 0, at;
    if (low.length !== text.length) { return esc(text); }        // rare letters change length in lower case: skip the highlight
    while ((at = low.indexOf(needle, from)) > -1) {
      out += esc(text.slice(from, at)) + '<mark class="chat-mark">' + esc(text.slice(at, at + needle.length)) + '</mark>';
      from = at + needle.length;
    }
    return out + esc(text.slice(from));
  }
  ui.marked = marked;
  /** Escaped text with links and the search term highlighted */
  ui.text = function (text, q) {
    var out = '', from = 0;
    String(text).replace(Chat.URL_RE, function (url, at) {
      out += marked(text.slice(from, at), q) + '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(url) + '</a>';
      from = at + url.length; return url;
    });
    return out + marked(String(text).slice(from), q);
  };

  /* ---------- pieces of a message ---------- */
  ui.file = function (f) {
    var image = Chat.isImage(f);
    return '<button type="button" class="chat-file" data-action="open-file" data-file="' + esc(f.id) + '">' +
      (f.thumb ? '<img class="chat-file__icon chat-file__thumb" src="' + esc(f.thumb) + '" alt="">' : '<span class="chat-file__icon' + (image ? ' chat-file__icon--image' : '') + '">' + icon(image ? 'image' : 'file') + '</span>') +
      '<span class="chat-file__body"><span class="chat-file__name">' + esc(f.name) + '</span><span class="chat-file__size">' + esc(Chat.fileSize(f.size)) + '</span></span></button>';
  };
  ui.quote = function (m) {
    if (!m) { return '<span class="chat-quote"><span class="chat-quote__text">' + esc(t('chat.msg.quoteGone')) + '</span></span>'; }
    return '<button type="button" class="chat-quote" data-action="go-to" data-target="' + esc(m.id) + '"><span class="chat-quote__name">' + esc(Chat.displayName(Chat.person(m.senderId))) +
      '</span><span class="chat-quote__text">' + esc(Chat.bodyText(m)) + '</span></button>';
  };
  ui.dateDivider = function (label) { return '<div class="divider divider--label chat-day" role="separator">' + esc(label) + '</div>'; };
  ui.typing = function (p) {
    return '<div class="chat-msg chat-msg--typing">' + ui.personAvatar(p, 32) + '<span class="chat-typing" role="img" aria-label="' + esc(t('chat.msg.typing', { name: Chat.shortName(p) })) + '"><i></i><i></i><i></i></span></div>';
  };
  function reactions(m) {
    return Chat.REACTIONS.concat(Chat.MORE_REACTIONS).filter(function (k) { return m.reactions && m.reactions[k] && m.reactions[k].length; }).map(function (k) {
      var on = m.reactions[k].indexOf(Chat.me.id) > -1, names = m.reactions[k].map(function (id) { return Chat.displayName(Chat.person(id)); }).join(', ');
      return '<button type="button" class="chat-reaction" data-action="react" data-key="' + k + '" aria-pressed="' + on + '" title="' + esc(names) + '">' + esc(t('chat.react.' + k)) + ' · ' + m.reactions[k].length + '</button>';
    }).join('');
  }
  function tick(m) {
    if (m._status) { return ''; }
    var read = Chat.isRead(m), label = t(read ? 'chat.msg.read' : 'chat.msg.sent');
    return '<span class="chat-tick' + (read ? ' chat-tick--read' : '') + '" title="' + esc(label) + '">' + icon('check', { label: label }) + '</span>';
  }
  function meta(m, mine, o) {
    if (m._status === 'failed') { return '<button type="button" class="chat-failed" data-action="retry-send">' + icon('refresh') + esc(t('chat.msg.failed')) + '</button>'; }
    if (m._status === 'sending') { return '<div class="chat-msg__meta"><span>' + esc(t('chat.msg.sending')) + '</span></div>'; }
    return '<div class="chat-msg__meta">' + reactions(m) + (Chat.isStarred(m) ? '<span class="chat-star" title="' + esc(t('chat.msg.starred')) + '">' + icon('star', { label: t('chat.msg.starred') }) + '</span>' : '') +
      '<time datetime="' + esc(m.createdAt) + '">' + esc(UC.util.formatTime(m.createdAt)) + '</time>' + (m.editedAt ? '<span>' + esc(t('chat.msg.edited')) + '</span>' : '') + (mine && o.ticks !== false ? tick(m) : '') + '</div>';
  }

  /* ---------- special messages ---------- */
  function checkbox(on) { return '<span class="chat-check' + (on ? ' is-on' : '') + '">' + (on ? icon('check') : '') + '</span>'; }

  ui.poll = function (m, memberTotal, q) {
    var closed = Chat.pollClosed(m), voters = {}, total = 0;
    m.options.forEach(function (o) { total += o.votes.length; o.votes.forEach(function (id) { voters[id] = 1; }); });
    return '<div class="chat-card"><div class="chat-card__head">' + icon('chart', { cls: 'chat-card__icon' }) + '<strong>' + esc(t('chat.poll.title')) + ' · ' + marked(m.text, q) + '</strong></div>' +
      '<div class="chat-poll" role="' + (m.multi ? 'group' : 'radiogroup') + '" aria-label="' + esc(m.text) + '">' +
      m.options.map(function (o) {
        var on = o.votes.indexOf(Chat.me.id) > -1, n = o.votes.length;
        return '<button type="button" class="chat-poll__option' + (on ? ' is-on' : '') + '" role="' + (m.multi ? 'checkbox' : 'radio') + '" aria-checked="' + on + '" data-action="vote" data-option="' + esc(o.id) + '"' + (closed ? ' disabled' : '') + '>' +
          '<span class="chat-poll__row">' + checkbox(on) + '<span class="chat-poll__label">' + esc(o.label) + '</span><span class="chat-poll__votes">' + esc(Chat.tn('chat.poll.votes', n)) + '</span></span>' +
          '<span class="chat-poll__track"><span class="chat-poll__bar" style="width:' + (total ? Math.round(n / total * 100) : 0) + '%"></span></span></button>';
      }).join('') + '</div>' +
      '<p class="chat-card__foot">' + esc(t('chat.poll.voted', { n: Object.keys(voters).length, total: memberTotal })) + ' · ' + esc(closed ? t('chat.poll.closed') : m.closesAt ? t('chat.poll.closes', { time: Chat.until(m.closesAt) }) : t('chat.poll.open')) + '</p></div>';
  };

  ui.session = function (m, q) {
    var r = m.rsvp, answers = ['going', 'maybe', 'no'];
    return '<div class="chat-card chat-card--session"><div class="chat-card__head">' + icon('cal', { cls: 'chat-card__icon' }) + '<strong>' + esc(t('chat.session.title')) + '</strong>' + ui.tag(Chat.dayTime(m.start), 'council') + '</div>' +
      '<p class="chat-card__text">' + esc(m.place) + ' · ' + marked(m.text, q) + '</p>' +
      '<div class="chat-card__people">' + r.going.slice(0, 4).map(function (id) { return ui.personAvatar(Chat.person(id), 28); }).join('') +
        '<span class="chat-card__count">' + esc(t('chat.session.count', { going: r.going.length, maybe: r.maybe.length, no: r.no.length })) + '</span>' +
        '<button type="button" class="icon-btn chat-card__ics" data-action="to-calendar" title="' + esc(t('chat.session.calendar')) + '" aria-label="' + esc(t('chat.session.calendar')) + '">' + icon('down') + '</button></div>' +
      '<div class="chat-card__answers" role="group" aria-label="' + esc(t('chat.session.rsvp')) + '">' + answers.map(function (k) {
        var on = r[k].indexOf(Chat.me.id) > -1;
        return UC.ui.button(t('chat.session.' + k), { variant: on ? 'primary' : 'secondary', icon: on ? 'check' : '', attrs: { 'data-action': 'rsvp', 'data-answer': k, 'aria-pressed': String(on) } });
      }).join('') + '</div></div>';
  };

  var MEETING_TONE = { pending: 'warning', confirmed: 'success', declined: 'danger', rescheduled: '' };
  ui.meeting = function (m, q) {
    var mine = m.senderId === Chat.me.id, actions = [];
    if (m.status === 'pending' && !mine) { actions = ['accept', 'reschedule', 'decline']; }
    if (m.status === 'rescheduled' && mine) { actions = ['accept', 'decline']; }
    return '<div class="chat-card chat-card--meeting"><div class="chat-card__head">' + icon('cal', { cls: 'chat-card__icon' }) + '<strong>' + esc(t('chat.meeting.title')) + '</strong>' +
      ui.tag(t('chat.meeting.' + m.status), MEETING_TONE[m.status], m.status === 'confirmed' ? 'check' : m.status === 'declined' ? 'x' : 'clock') + '</div>' +
      '<p class="chat-card__date">' + esc(Chat.longDate(m.start)) + ' · ' + esc(Chat.range(m.start, m.end)) + '</p>' +
      '<p class="chat-card__topic">' + esc(t('chat.meeting.topic')) + ': ' + marked(m.text, q) + '</p>' +
      (actions.length ? '<div class="chat-card__answers">' + actions.map(function (a) {
        return UC.ui.button(t('chat.meeting.' + a), { variant: a === 'accept' ? 'primary' : 'secondary', attrs: { 'data-action': 'meeting', 'data-answer': a } });
      }).join('') + '</div>' : '') + '</div>';
  };

  /* ---------- a whole message ----------
     o: { group, members, q (highlight term), hit (gold outline), tools, ticks, byId(id) } */
  ui.message = function (m, o) {
    o = o || {};
    if (m.type === 'system') { return '<p class="chat-system" data-msg="' + esc(m.id) + '">' + esc(Chat.systemText(m)) + '</p>'; }
    var mine = m.senderId === Chat.me.id, sender = Chat.person(m.senderId), card = m.type !== 'text';
    var name = !mine && !card && (o.group || m.auto) ? '<div class="chat-msg__author">' + esc(m.auto ? t('chat.msg.autoReply') : Chat.displayName(sender)) + (Chat.isProfessor(sender) ? ui.roleTag('professor') : '') + '</div>' : '';
    var body = m.type === 'poll' ? ui.poll(m, o.members, o.q) : m.type === 'session' ? ui.session(m, o.q) : m.type === 'meeting' ? ui.meeting(m, o.q) :
      '<div class="chat-bubble">' + (m.forwarded ? '<span class="chat-bubble__forwarded">' + icon('share') + esc(t('chat.msg.forwarded')) + '</span>' : '') +
        (m.replyTo ? ui.quote(o.byId ? o.byId(m.replyTo) : null) : '') + (m.text ? '<p class="chat-bubble__text">' + ui.text(m.text, o.q) + '</p>' : '') + (m.files || []).map(ui.file).join('') + '</div>';
    var tools = o.tools && !m._status ? '<div class="chat-msg__tools">' + (card ? '' : '<button type="button" class="icon-btn chat-msg__tool chat-msg__tool--react" data-action="react-menu" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(t('chat.msg.react')) + '">' + icon('smile') + '</button>') +
      '<button type="button" class="icon-btn chat-msg__tool" data-action="message-menu" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(t('chat.msg.actions')) + '">' + icon('more') + '</button></div>' : '';
    return '<article class="chat-msg' + (mine ? ' chat-msg--out' : '') + (card ? ' chat-msg--card' : '') + (m._status ? ' chat-msg--' + m._status : '') + (o.hit ? ' is-hit' : '') + '" data-msg="' + esc(m.id) + '">' +
      (mine ? '' : ui.personAvatar(sender, 32)) + '<div class="chat-msg__col">' + name + '<div class="chat-msg__body">' + body + tools + '</div>' + (card && !Chat.isStarred(m) && !m._status ? '' : meta(m, mine, o)) + '</div></article>';
  };

  /* ---------- menus ---------- */
  ui.contextItems = function (m, can) {
    can = can || {};
    return [
      can.reply && { key: 'reply', icon: 'reply', label: t('chat.menu.reply') },
      m.text && { key: 'copy', icon: 'copy', label: t('chat.menu.copy') },
      can.forward && { key: 'forward', icon: 'share', label: t('chat.menu.forward') },
      { key: 'star', icon: 'star', label: t(Chat.isStarred(m) ? 'chat.menu.unstar' : 'chat.menu.star') },
      can.pin && { key: 'pin', icon: 'pin', label: t(can.pinned ? 'chat.menu.unpin' : 'chat.menu.pin') },
      m.type === 'session' && { key: 'calendar', icon: 'cal', label: t('chat.session.calendar') },
      can.edit && { key: 'edit', icon: 'edit', label: t('common.edit') },
      can.remove && { key: 'delete', icon: 'trash', label: t('common.delete'), danger: true }
    ];
  };
  ui.reactionPicker = function (m, all) {
    function one(k) {
      var on = !!(m.reactions && m.reactions[k] && m.reactions[k].indexOf(Chat.me.id) > -1);
      return '<button type="button" class="chat-react__item" data-pick="react:' + k + '" aria-pressed="' + on + '">' + esc(t('chat.react.' + k)) + '</button>';
    }
    return '<div class="chat-react" role="group" aria-label="' + esc(t('chat.msg.react')) + '">' + Chat.REACTIONS.map(one).join('') +
      (all ? Chat.MORE_REACTIONS.map(one).join('') : '<button type="button" class="chat-react__more" data-more aria-label="' + esc(t('chat.react.more')) + '">' + icon('plus') + '</button>') + '</div>';
  };

  /* ---------- composer (behaviour: components/composer.js) ---------- */
  ui.replyBar = function (m) {
    return '<div class="chat-context">' + icon('reply') + '<div class="chat-context__body"><strong>' + esc(t('chat.composer.replyingTo', { name: Chat.displayName(Chat.person(m.senderId)) })) + '</strong><span class="truncate">' + esc(Chat.bodyText(m)) + '</span></div>' + closeContext() + '</div>';
  };
  ui.editBar = function () { return '<div class="chat-context chat-context--edit">' + icon('edit') + '<div class="chat-context__body"><strong>' + esc(t('chat.composer.editing')) + '</strong></div>' + closeContext() + '</div>'; };
  function closeContext() { return '<button type="button" class="icon-btn chat-context__close" data-composer="cancel" aria-label="' + esc(t('common.cancel')) + '">' + icon('x') + '</button>'; }
  ui.composerRow = function (o) {
    o = o || {};
    function tool(key, name, label, more) { return '<button type="button" class="icon-btn chat-composer__tool" data-composer="' + key + '"' + (more || '') + ' aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(name) + '</button>'; }
    return '<form class="chat-composer__row">' + (o.files === false ? '' : tool('attach', 'clip', t('chat.composer.attach'), o.menu ? ' aria-haspopup="menu" aria-expanded="false"' : '') + tool('image', 'image', t('chat.composer.image'))) +
      '<textarea class="input chat-composer__input" rows="1" maxlength="4000" aria-label="' + esc(o.placeholder || t('chat.composer.placeholder')) + '" placeholder="' + esc(o.placeholder || t('chat.composer.placeholder')) + '"></textarea>' +
      tool('emoji', 'smile', t('chat.composer.emoji'), ' aria-haspopup="menu" aria-expanded="false"') + '<button type="submit" class="btn btn--primary chat-composer__send">' + icon('send') + '<span>' + esc(t(o.sendKey || 'chat.composer.send')) + '</span></button></form>';
  };
  ui.tray = function (files) {
    var total = files.reduce(function (n, f) { return n + f.size; }, 0);
    return '<div class="chat-tray"><ul class="chat-tray__list">' + files.map(function (f) {
      var image = Chat.isImage(f);
      return '<li class="chat-tray__item' + (image ? ' chat-tray__item--image' : '') + '" title="' + esc(f.name) + '">' + (f.thumb ? '<img src="' + esc(f.thumb) + '" alt="' + esc(f.name) + '">' : icon(image ? 'image' : 'file', { label: f.name })) +
        '<button type="button" class="chat-tray__remove" data-composer="remove" data-file="' + esc(f.id) + '" aria-label="' + esc(t('chat.composer.removeFile', { name: f.name })) + '">' + icon('x') + '</button></li>';
    }).join('') + '</ul><p class="chat-tray__total">' + esc(Chat.tn('chat.composer.files', files.length)) + ' · ' + esc(t('chat.composer.size', { size: Chat.fileSize(total), max: Chat.fileSize(Chat.MAX_BYTES) })) + '</p></div>';
  };

  /** Reactions plus the context menu of one message. onPick gets a menu key or "react:<name>". */
  ui.messageMenu = function (at, m, can, onlyReactions, onPick) {
    Chat.popover(at, (m.type === 'text' ? ui.reactionPicker(m) : '') + (onlyReactions ? '' : Chat.menuHtml(ui.contextItems(m, can))), onPick);
    $('.chat-pop').on('click', '[data-more]', function () {
      $(this).closest('.chat-react').replaceWith(ui.reactionPicker(m, true));
      $('.chat-pop .chat-react__item').eq(Chat.REACTIONS.length).trigger('focus');
    });
  };

  /* ---------- rows ---------- */
  /** Conversation row: { c, href, active, title (html), text (html), time, unread, muted, failed, dot, attrs } */
  ui.chatRow = function (o) {
    return '<a class="chat-row' + (o.active ? ' is-active' : '') + (o.unread ? ' is-unread' : '') + '" href="' + esc(o.href) + '" ' + (o.attrs || 'data-conversation="' + esc(o.c.id) + '"') + (o.active && !o.attrs ? ' aria-current="true"' : '') + '>' + ui.chatAvatar(o.c, 44, o.dot) +
      '<span class="chat-row__body"><span class="chat-row__line"><span class="chat-row__name">' + o.title + '</span>' + (o.muted ? '<span class="chat-row__muted" title="' + esc(Chat.mutedLabel(o.c.id)) + '">' + icon('bell', { label: t('chat.mute.muted') }) + '</span>' : '') + '<span class="chat-row__time">' + esc(o.time) + '</span></span>' +
      '<span class="chat-row__line"><span class="chat-row__text">' + o.text + '</span>' + (o.failed ? '<span class="chat-row__failed">' + icon('alert', { label: t('chat.msg.failed') }) + '</span>' : '') +
      (o.unread ? '<span class="chat-count" aria-label="' + esc(Chat.tn('chat.hub.unread', o.unread)) + '">' + (o.unread > 99 ? '99+' : o.unread) + '</span>' : '') + '</span></span></a>';
  };

  /* ---------- screen states ---------- */
  ui.emptyThread = function (c) {
    var direct = c.type === 'direct';
    return UC.ui.empty({ icon: 'chat', title: t('chat.thread.emptyTitle'), text: direct ? t('chat.thread.emptyDirect', { name: Chat.shortName(Chat.other(c)) }) : t('chat.thread.emptyGroup'),
      action: { label: t('chat.thread.wave'), icon: 'smile', variant: 'tonal', attrs: { 'data-action': 'wave' } } });
  };
  ui.row = function (o) {
    return '<div class="chat-info-row' + (o.cls ? ' ' + o.cls : '') + '">' + (o.icon ? icon(o.icon, { cls: 'chat-info-row__icon' }) : o.lead || '') + '<div class="chat-info-row__body"><span class="chat-info-row__title">' + (o.titleHtml || esc(o.title)) + '</span>' +
      (o.sub ? '<span class="chat-info-row__sub">' + esc(o.sub) + '</span>' : '') + '</div>' + (o.trail || '') + '</div>';
  };
})(jQuery, window.UC);
