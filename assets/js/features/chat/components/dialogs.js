/* ==========================================================================
   UniChat · chat dialogs · OWNER: Dev 2
   Every dialog uses the shared modal (UC.ui.modal / UC.ui.confirm): new chat, people picker, poll, session, meeting,
   mute, report / block, forward, leave group, profile, ask to join. Functions live in UC.chat.dialogs.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, ui = Chat.ui;
  var Dialogs = Chat.dialogs = {};

  function field(id, label, control, hint) {
    return '<div class="field" id="field-' + id + '"><label class="field__label" for="' + id + '">' + esc(label) + '</label>' + control + (hint ? '<span class="field__hint">' + esc(hint) + '</span>' : '') + '<span class="field__error" role="alert"></span></div>';
  }
  function radios(name, items, checked) {
    return items.map(function (i) { return '<label class="check"><input type="radio" name="' + name + '" value="' + esc(i.key) + '"' + (i.key === checked ? ' checked' : '') + '><span>' + esc(i.label) + '</span></label>'; }).join('');
  }
  function required($m, id) {
    var ok = !!$.trim($m.find('#' + id).val()); UC.ui.fieldError($m.find('#field-' + id), ok ? '' : t('chat.err.required')); return ok;
  }
  function localDate(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  Dialogs.field = field;

  /* ---------- picker: rows with a checkbox, used by New chat, Add members, Forward and the group wizard ---------- */
  Chat.pickRow = function (o) {
    return '<label class="chat-pick' + (o.disabled ? ' is-disabled' : '') + '">' + o.avatar + '<span class="chat-pick__body"><span class="chat-pick__name">' + esc(o.name) + '</span><span class="chat-pick__sub">' + esc(o.sub) + '</span></span>' +
      '<input type="checkbox" value="' + esc(o.id) + '"' + (o.checked ? ' checked' : '') + (o.disabled ? ' disabled' : '') + '></label>';
  };
  function personSub(p) {
    var shared = Chat.sharedCourses(p)[0], course = shared && Chat.course(shared);
    if (Chat.isProfessor(p)) {
      course = course || Chat.course(Chat.coursesOf(p)[0]);
      return [course ? course.name : p.program, Chat.officeText(p)].filter(Boolean).join(' · ');
    }
    if (p.role !== 'student') { return Chat.programLine(p); }
    return [course ? course.name : p.faculty, p.year ? t('chat.person.year', { n: p.year }) : ''].filter(Boolean).join(' · ');
  }
  Chat.personRow = function (p, checked, locked) {
    var allowed = Chat.canMessage(p);
    return Chat.pickRow({ id: p.id, avatar: ui.personAvatar(p, 40), name: Chat.displayName(p), sub: locked || (allowed ? personSub(p) : t('chat.new.privacy')), checked: checked, disabled: !!locked || !allowed });
  };
  /** People you can start a chat with, best matches first: shared courses, then the rest */
  Chat.findPeople = function (q, o) {
    o = o || {}; q = $.trim(q || '').toLowerCase();
    return Object.keys(Chat.data.people).map(Chat.person).filter(function (p) {
      if (p.id === Chat.me.id || (p.privacy || {}).appearInSearch === false) { return false; }
      if (o.professors !== undefined && Chat.isProfessor(p) !== o.professors) { return false; }
      if (!q) { return true; }
      var courses = Chat.coursesOf(p).map(function (c) { return c + ' ' + (Chat.course(c) || {}).name; }).join(' ');
      return (p.name + ' ' + courses).toLowerCase().indexOf(q) > -1;
    }).map(function (p, i) { return { p: p, i: i, score: Chat.sharedCourses(p).length ? 0 : 1 }; })
      .sort(function (a, b) { return a.score - b.score || a.i - b.i; }).map(function (x) { return x.p; });
  };

  /* ---------- new chat ---------- */
  Dialogs.newChat = function (open) {
    var picked = [], tab = 'people';
    var ctrl = UC.ui.modal.open({
      title: t('chat.new.title'),
      html: '<span class="input-wrap input-wrap--icon">' + UC.icon('search') + '<input class="input" id="new-chat-q" type="search" autocomplete="off" autofocus placeholder="' + esc(t('chat.new.search')) + '" aria-label="' + esc(t('chat.new.search')) + '"></span>' +
        '<div class="chat-new__tabs"></div><div class="chat-new__list"></div>' +
        '<div class="field chat-new__group" id="field-new-group" hidden><label class="field__label" for="new-group">' + esc(t('chat.new.groupName')) + '</label><input class="input" id="new-group" maxlength="60"><span class="field__error" role="alert"></span></div>' +
        (UC.auth.can('chatStudyGroups') ? '<a class="btn btn--tonal btn--block" href="create-group.html">' + UC.icon('users') + '<span>' + esc(t('chat.new.studyGroup')) + '</span></a>' : ''),
      actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t('chat.new.start'), variant: 'primary', onClick: submit }]
    });
    var $m = $(ctrl.el), $go = $m.find('[data-modal-action="1"]');

    function rows() {
      var q = $m.find('#new-chat-q').val(), html, list;
      if (tab === 'groups') {
        list = Chat.inbox().filter(function (c) { return c.type === 'group' && Chat.title(c).toLowerCase().indexOf($.trim(q).toLowerCase()) > -1; });
        html = list.map(function (c) { return Chat.pickRow({ id: c.id, avatar: ui.chatAvatar(c, 40), name: Chat.title(c), sub: Chat.tn('chat.group.members', Chat.memberCount(Chat.group(c.groupId))), checked: picked.indexOf(c.id) > -1 }); }).join('');
      } else {
        list = Chat.findPeople(q, tab === 'professors' ? { professors: true } : {});
        if (!$.trim(q) && tab === 'people') {
          list.sort(function (a, b) { return (a.suggested || 99) - (b.suggested || 99); });
          list = list.filter(function (p, i) { return i < 8 || picked.indexOf(p.id) > -1; });
        }
        html = list.map(function (p) { return Chat.personRow(p, picked.indexOf(p.id) > -1); }).join('');
      }
      $m.find('.chat-new__list').html(html ? ($.trim(q) || tab !== 'people' ? '' : '<p class="chat-caps">' + esc(t('chat.new.suggested')) + '</p>') + html : '<p class="chat-new__none">' + esc(t('chat.new.none')) + '</p>');
      $m.find('.chat-new__tabs').html(UC.ui.segmented([{ key: 'people', label: t('chat.new.people') }, { key: 'professors', label: t('chat.new.professors') }, { key: 'groups', label: t('chat.new.groups') }], tab));
      buttons();
    }
    function buttons() {
      var many = picked.length > 1;
      $m.find('#field-new-group').prop('hidden', !many);
      $go.text(many ? t('chat.new.createGroup', { n: picked.length }) : t(tab === 'groups' ? 'chat.new.open' : 'chat.new.start')).prop('disabled', !picked.length);
    }
    function submit() {
      if (!picked.length) { return false; }
      if (tab === 'groups') { open(picked[0]); return true; }
      if (picked.length === 1) { finish(Chat.startDirect(picked[0])); return false; }
      if (!required($m, 'new-group')) { $m.find('#new-group').trigger('focus'); return false; }
      var g = { id: UC.util.uid('g'), kind: 'general', name: $.trim($m.find('#new-group').val()), courseCode: null, relatedCourses: [], faculty: Chat.me.faculty, year: Chat.me.year || null, description: '', max: 50, privacy: 'invite',
        days: [], time: '', place: '', createdBy: Chat.me.id, members: [{ id: Chat.me.id, role: 'admin' }].concat(picked.map(function (id) { return { id: id, role: 'member' }; })), extra: 0, invited: [], waitlist: [] };
      finish(Chat.add('groups', g).then(function (ok) {
        return ok ? Chat.openGroupChat(g).then(function (cid) { if (cid) { Chat.systemMessage(cid, 'created'); notify(picked, g); } return cid; }) : null;
      }));
      return false;
    }
    function finish(promise) {
      UC.ui.setLoading($go, true);
      promise.then(function (cid) { if (cid) { ctrl.close(); open(cid); } else { UC.ui.setLoading($go, false); } });
    }
    $m.on('input', '#new-chat-q', UC.util.debounce(rows, 120)).on('click', '[data-seg]', function () {
      var key = this.getAttribute('data-seg');
      if ((key === 'groups') !== (tab === 'groups')) { picked = []; }
      tab = key; rows(); $m.find('[data-seg="' + key + '"]').trigger('focus');
    }).on('change', '.chat-pick input', function () {
      var id = this.value;
      if (tab === 'groups') { picked = this.checked ? [id] : []; $m.find('.chat-pick input').not(this).prop('checked', false); } else { picked = Chat.toggled(picked, id); }
      buttons();
    }).on('keydown', '#new-chat-q', function (e) { if (e.key === 'Enter') { e.preventDefault(); } });
    rows();
  };
  function notify(ids, g) {
    ids.forEach(function (id) { UC.notify.add({ userId: id, type: 'group', title: t('chat.notify.added', { name: Chat.displayName(Chat.me), group: g.name }), target: 'pages/chat/chat-hub.html?c=' + ((Chat.groupChat(g.id) || {}).id || '') }); });
  }

  /* ---------- pick people for an existing group ---------- */
  Dialogs.addMembers = function (g) {
    var picked = [], ctrl = UC.ui.modal.open({
      title: t('chat.members.addTitle'),
      html: '<span class="input-wrap input-wrap--icon">' + UC.icon('search') + '<input class="input" id="add-q" type="search" autocomplete="off" autofocus placeholder="' + esc(t('chat.new.search')) + '" aria-label="' + esc(t('chat.new.search')) + '"></span><p class="text-xs text-2">' + esc(t('chat.members.spots', { n: Math.max(0, g.max - Chat.memberCount(g)) })) + '</p><div class="chat-new__list"></div>',
      actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t('chat.members.add'), variant: 'primary', onClick: function () {
        if (!picked.length) { return false; }
        if (Chat.memberCount(g) + picked.length > g.max) { UC.ui.toast(t('chat.err.groupFull'), { type: 'error' }); return false; }
        picked.reduce(function (p, id) { return p.then(function (ok) { return ok && Chat.addMember(g, id); }); }, Promise.resolve(true)).then(function (ok) {
          if (ok) { notify(picked, g); UC.ui.toast(Chat.tn('chat.members.added', picked.length), { type: 'success' }); }
        });
      } }]
    });
    var $m = $(ctrl.el);
    function rows() {
      var html = Chat.findPeople($m.find('#add-q').val()).map(function (p) { return Chat.personRow(p, picked.indexOf(p.id) > -1, Chat.member(g, p.id) ? t('chat.members.already') : ''); }).join('');
      $m.find('.chat-new__list').html(html || '<p class="chat-new__none">' + esc(t('chat.new.none')) + '</p>');
    }
    $m.on('input', '#add-q', UC.util.debounce(rows, 120)).on('change', '.chat-pick input', function () { picked = Chat.toggled(picked, this.value); });
    rows();
  };

  Dialogs.forward = function (m) {
    var picked = [], ctrl = UC.ui.modal.open({
      title: t('chat.forward.title'), html: '<div class="chat-new__list">' + Chat.inbox().filter(function (c) { return !Chat.state(c.id).blocked; }).map(function (c) {
        return Chat.pickRow({ id: c.id, avatar: ui.chatAvatar(c, 40), name: Chat.title(c), sub: c.type === 'direct' ? Chat.programLine(Chat.other(c)) : Chat.tn('chat.group.members', Chat.memberCount(Chat.group(c.groupId))) });
      }).join('') + '</div>',
      actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t('chat.forward.send'), variant: 'primary', onClick: function () {
        if (!picked.length) { return false; }
        Promise.all(picked.map(function (cid) {
          return Chat.add('messages', { conversationId: cid, senderId: Chat.me.id, type: 'text', text: m.text, files: UC.util.clone(m.files || []), forwarded: true, replyTo: null, reactions: {}, starredBy: [] });
        })).then(function (ok) { if (ok.every(Boolean)) { UC.ui.toast(Chat.tn('chat.forward.done', picked.length), { type: 'success' }); } });
      } }]
    });
    $(ctrl.el).on('change', '.chat-pick input', function () { picked = Chat.toggled(picked, this.value); });
  };

  /* ---------- poll and study session ---------- */
  Dialogs.poll = function (send) {
    function option(i) { return '<input class="input" data-option maxlength="60" aria-label="' + esc(t('chat.poll.option', { n: i })) + '" placeholder="' + esc(t('chat.poll.option', { n: i })) + '">'; }
    var soon = new Date(Date.now() + 86400000), ctrl = UC.ui.modal.open({
      title: t('chat.poll.new'),
      html: field('poll-q', t('chat.poll.question'), '<input class="input" id="poll-q" maxlength="120" autofocus placeholder="' + esc(t('chat.poll.questionPh')) + '">') +
        '<fieldset class="field chat-fieldset" id="field-poll-options"><legend class="field__label">' + esc(t('chat.poll.options')) + '</legend><div class="chat-poll-form">' + option(1) + option(2) + option(3) + '</div>' +
        '<button type="button" class="btn btn--ghost btn--sm chat-poll-form__add">' + UC.icon('plus') + '<span>' + esc(t('chat.poll.addOption')) + '</span></button><span class="field__error" role="alert"></span></fieldset>' +
        '<div class="form-row">' + field('poll-date', t('chat.poll.closeDate'), '<input class="input" id="poll-date" type="date" value="' + localDate(soon) + '">') + field('poll-time', t('chat.poll.closeTime'), '<input class="input" id="poll-time" type="time" value="12:00">') + '</div>' +
        '<label class="check"><input type="checkbox" id="poll-multi"><span>' + esc(t('chat.poll.multi')) + '</span></label>',
      actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t('chat.poll.create'), variant: 'primary', onClick: function () {
        var options = $m.find('[data-option]').map(function () { return $.trim(this.value); }).get().filter(function (x, i, all) { return x && all.indexOf(x) === i; });
        var closes = new Date($m.find('#poll-date').val() + 'T' + ($m.find('#poll-time').val() || '12:00')), okQ = required($m, 'poll-q'), okO = options.length > 1, okD = !isNaN(closes) && closes > new Date();
        UC.ui.fieldError($m.find('#field-poll-options'), okO ? '' : t('chat.err.twoOptions'));
        UC.ui.fieldError($m.find('#field-poll-date'), okD ? '' : t('chat.err.future'));
        if (!okQ || !okO || !okD) { return false; }
        send({ type: 'poll', text: $.trim($m.find('#poll-q').val()), multi: $m.find('#poll-multi').prop('checked'), closesAt: closes.toISOString(), options: options.map(function (x, i) { return { id: 'o' + (i + 1), label: x, votes: [] }; }) });
      } }]
    }), $m = $(ctrl.el);
    $m.on('click', '.chat-poll-form__add', function () {
      var n = $m.find('[data-option]').length + 1; $m.find('.chat-poll-form').append(option(n)); $m.find('[data-option]').last().trigger('focus');
      if (n >= 8) { $(this).remove(); }
    });
  };

  Dialogs.session = function (g, send) {
    var next = new Date(Date.now() + 86400000), i;
    for (i = 0; i < 7 && g.days.length && g.days.indexOf(Chat.WEEK[next.getDay()]) < 0; i++) { next.setDate(next.getDate() + 1); }
    var ctrl = UC.ui.modal.open({
      title: t('chat.session.new'),
      html: field('session-topic', t('chat.session.topic'), '<input class="input" id="session-topic" maxlength="100" autofocus placeholder="' + esc(t('chat.session.topicPh')) + '">') +
        '<div class="form-row">' + field('session-date', t('chat.session.date'), '<input class="input" id="session-date" type="date" value="' + localDate(next) + '">') + field('session-time', t('chat.session.time'), '<input class="input" id="session-time" type="time" value="' + esc(g.time || '16:00') + '">') + '</div>' +
        field('session-place', t('chat.session.place'), '<input class="input" id="session-place" maxlength="80" value="' + esc(g.place) + '">'),
      actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t('chat.session.create'), variant: 'primary', onClick: function () {
        var start = new Date($m.find('#session-date').val() + 'T' + $m.find('#session-time').val()), a = required($m, 'session-topic'), b = required($m, 'session-place'), c = !isNaN(start) && start > new Date();
        UC.ui.fieldError($m.find('#field-session-date'), c ? '' : t('chat.err.future'));
        if (!a || !b || !c) { return false; }
        send({ type: 'session', text: $.trim($m.find('#session-topic').val()), place: $.trim($m.find('#session-place').val()), start: start.toISOString(), end: new Date(+start + 5400000).toISOString(), rsvp: { going: [Chat.me.id], maybe: [], no: [] } });
      } }]
    }), $m = $(ctrl.el);
  };

  /* ---------- meeting with a professor (slots come from the shared officeHours model) ---------- */
  Dialogs.meeting = function (professor, o, send) {
    var slots = Chat.officeSlots(professor, 24);
    if (!slots.length) { UC.ui.toast(t('chat.meeting.noSlots'), { type: 'info' }); return; }
    var ctrl = UC.ui.modal.open({
      title: t(o.reschedule ? 'chat.meeting.rescheduleTitle' : 'chat.meeting.request'), size: 'sm',
      html: field('meeting-slot', t('chat.meeting.slot'), '<select class="select" id="meeting-slot">' + slots.map(function (s, i) { return '<option value="' + i + '">' + esc(Chat.longDate(s.start) + ' · ' + Chat.range(s.start, s.end)) + '</option>'; }).join('') + '</select>') +
        (o.reschedule ? '' : field('meeting-topic', t('chat.meeting.topic'), '<input class="input" id="meeting-topic" maxlength="100" placeholder="' + esc(t('chat.meeting.topicPh')) + '">')),
      actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t(o.reschedule ? 'chat.meeting.propose' : 'chat.meeting.send'), variant: 'primary', onClick: function () {
        var s = slots[+$m.find('#meeting-slot').val()];
        if (!o.reschedule && !required($m, 'meeting-topic')) { return false; }
        send({ start: s.start, end: s.end, place: s.room, text: $.trim($m.find('#meeting-topic').val() || '') });
      } }]
    }), $m = $(ctrl.el);
  };

  /* ---------- mute, report, leave ---------- */
  Dialogs.mute = function (scope) {
    var ctrl = UC.ui.modal.open({
      title: t('chat.mute.title'), size: 'sm', html: radios('mute', ['hour', 'tomorrow', 'forever'].map(function (k) { return { key: k, label: t('chat.mute.' + k) }; }), 'hour') + '<p class="text-xs text-2">' + esc(t('chat.mute.hint')) + '</p>',
      actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t('chat.mute.action'), variant: 'primary', onClick: function () {
        var k = $(ctrl.el).find('input:checked').val(), d = new Date();
        if (k === 'hour') { d.setHours(d.getHours() + 1); } else { d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); }
        Chat.setState(scope, { mutedUntil: k === 'forever' ? 'forever' : d.toISOString() });
      } }]
    });
  };
  Dialogs.block = function (c) {
    var p = Chat.other(c);
    return UC.ui.confirm({ title: t('chat.block.title', { name: Chat.displayName(p) }), text: t('chat.block.text'), danger: true, confirmLabel: t('chat.block.action') });
  };
  Dialogs.report = function (c, onBlock) {
    var p = Chat.other(c), reasons = ['spam', 'harassment', 'impersonation', 'other'];
    var ctrl = UC.ui.modal.open({
      title: t('chat.report.title', { name: Chat.displayName(p) }),
      html: '<fieldset class="chat-fieldset stack-sm"><legend class="field__label">' + esc(t('chat.report.why')) + '</legend>' + radios('reason', reasons.map(function (k) { return { key: k, label: t('chat.report.' + k) }; }), 'spam') + '</fieldset>' +
        field('report-details', t('chat.report.details'), '<textarea class="textarea" id="report-details" maxlength="500"></textarea>') + '<label class="check"><input type="checkbox" id="report-block"><span>' + esc(t('chat.report.block')) + '</span></label>',
      actions: [{ label: t('chat.report.onlyBlock'), variant: 'outline-danger', onClick: function () { onBlock(); } }, { label: t('chat.report.send'), variant: 'danger', onClick: function () {
        var $m = $(ctrl.el), reason = $m.find('input[name=reason]:checked').val(), details = $.trim($m.find('#report-details').val());
        UC.notify.add({ userId: UC.auth.DEMO.admin, type: 'moderation', title: t('chat.report.notice', { name: Chat.displayName(p) }), body: t('chat.report.' + reason) + (details ? ': ' + details : '') });
        UC.ui.toast(t('chat.report.sent'), { type: 'success' });
        if ($m.find('#report-block').prop('checked')) { onBlock(); }
      } }]
    });
  };
  /** Resolves true once the current user has left the group. The last admin must hand the group over first. */
  Dialogs.leave = function (g) {
    var c = Chat.groupChat(g.id), others = g.members.filter(function (m) { return m.id !== Chat.me.id; });
    var lastAdmin = Chat.isGroupAdmin(g) && !others.some(function (m) { return m.role === 'admin'; });
    function leave(members) {
      if (c) { Chat.systemMessage(c.id, 'left'); }
      return Chat.patch('groups', g.id, { members: members });
    }
    if (lastAdmin && others.length) {
      var ctrl = UC.ui.modal.open({
        title: t('chat.leave.transferTitle'), size: 'sm',
        html: '<p class="text-2">' + esc(t('chat.leave.transferText')) + '</p>' + field('leave-admin', t('chat.leave.newAdmin'), '<select class="select" id="leave-admin">' + others.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(Chat.displayName(Chat.person(m.id))) + '</option>'; }).join('') + '</select>'),
        actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t('chat.leave.transfer'), variant: 'danger', onClick: function (m) { m.close($(m.el).find('#leave-admin').val()); return false; } }]
      });
      return ctrl.closed.then(function (id) { return id ? leave(others.map(function (m) { return m.id === id ? { id: m.id, role: 'admin' } : m; })) : false; });
    }
    return UC.ui.confirm({ title: t('chat.leave.title', { name: g.name }), text: t('chat.leave.text'), danger: true, confirmLabel: t('chat.leave.action') }).then(function (ok) { return ok ? leave(others) : false; });
  };

  Dialogs.profile = function (p) {
    var hours = Chat.isProfessor(p) ? Chat.officeSummary(p) : '';
    UC.ui.modal.open({
      title: t('chat.profile.title'),
      html: '<div class="chat-profile">' + ui.personAvatar(p, 72) + '<div class="stack-sm"><h3>' + esc(p.name) + '</h3><div class="flex wrap gap-2">' + ui.roleTag(p.role) + (p.verified ? ui.tag(t('badge.verified'), 'success', 'check') : '') + '</div><p class="text-2 text-sm">' + esc(Chat.programLine(p)) + '</p></div></div>' +
        (p.bio ? '<p>' + esc(p.bio) + '</p>' : '') + (p.email ? ui.row({ icon: 'mail', title: t('chat.profile.email'), sub: p.email }) : '') + (hours ? ui.row({ icon: 'clock', title: t('chat.office.title'), sub: hours }) : ''),
      actions: [{ label: t('common.close'), variant: 'secondary' }]
    });
  };

  /** Optional note for the group admins. Calls send(message). */
  Dialogs.askToJoin = function (g, send) {
    var ctrl = UC.ui.modal.open({
      title: t('chat.join.title', { name: g.name }), size: 'sm', html: field('join-note', t('chat.join.note'), '<textarea class="textarea" id="join-note" maxlength="300" autofocus placeholder="' + esc(t('chat.join.notePh')) + '"></textarea>'),
      actions: [{ label: t('common.cancel'), variant: 'secondary' }, { label: t('chat.join.send'), variant: 'primary', onClick: function () { send($.trim($(ctrl.el).find('#join-note').val())); } }]
    });
  };
})(jQuery, window.UC);
