/* ==========================================================================
   UniChat · Create a study group · OWNER: Dev 2
   Figma: Create study group (wizard step 2). Three steps (Basics, Details, Invite) share one draft, which survives a reload.
   URL: ?step=1|2|3 and ?course=CS201 (preselects the linked course)
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, qs = UC.util.qs, STEPS = ['basics', 'details', 'invite'];

  UC.ready(function () {
    var ui = Chat.ui, Form = Chat.groupForm, $page = $('#page-content'), $body = $('#group-wizard'), draft = null, invited = [], step = 1;

    function save() { UC.store.set('chat:groupDraft', { userId: Chat.me.id, group: draft, invited: invited }); }
    function restore() {
      var saved = UC.store.get('chat:groupDraft');
      draft = Form.blank();
      if (saved && saved.userId === Chat.me.id) { Object.assign(draft, saved.group); invited = saved.invited || []; }
      if (Chat.course(qs.get('course'))) { draft.courseCode = qs.get('course'); }
    }
    function readUrl() {
      step = Math.min(3, Math.max(1, parseInt(qs.get('step'), 10) || 1));
      if (step === 3 && draft.name.length < 3) { step = 2; }        // no jumping to the invites of a group without a name
    }
    function go(n) {
      step = n; history.pushState(null, '', location.href); qs.set({ step: n, course: '' });
      render(); $('html,body').scrollTop(0); $body.find('.chat-wizard__title').trigger('focus');
    }

    function stepper() {
      return '<ol class="chat-steps" aria-label="' + esc(t('chat.create.progress', { n: step, total: 3 })) + '">' + STEPS.map(function (k, i) {
        var n = i + 1, done = n < step;
        return '<li class="chat-steps__item' + (done ? ' is-done' : n === step ? ' is-active' : '') + '"' + (n === step ? ' aria-current="step"' : '') + '><span class="chat-steps__dot">' + (done ? UC.icon('check', { label: t('chat.create.done') }) : n) + '</span><span>' + esc(t('chat.create.step.' + k)) + '</span></li>';
      }).join('') + '</ol>';
    }
    function preview() {
      var line = [Form.daysText(draft), Form.placeText(draft), t('chat.create.count', { n: 1, max: draft.max })].filter(Boolean).join(' · ');
      return '<p class="chat-label">' + esc(t('chat.create.preview')) + '</p><div class="chat-preview__band"></div><h2 class="chat-preview__name">' + esc(draft.name || t('chat.form.name')) + '</h2><p class="chat-preview__text">' + esc(draft.description || t('chat.create.noDescription')) + '</p><hr><p class="chat-preview__meta">' + esc(line) + '</p>';
    }
    function foot(back, next, icon) {
      return '<hr><div class="chat-wizard__foot">' + (back ? UC.ui.button(t('common.back'), { variant: 'secondary', attrs: { 'data-action': 'back' } }) : '<a class="btn btn--secondary" href="study-groups.html">' + esc(t('common.cancel')) + '</a>') + UC.ui.button(next, { icon: icon, attrs: { type: 'submit' } }) + '</div>';
    }
    function title(key) { return '<h2 class="chat-wizard__title" tabindex="-1">' + esc(t('chat.create.' + key)) + '</h2>'; }
    function form() {
      if (step === 1) { return title('basicsTitle') + '<p class="text-2">' + esc(t('chat.create.basicsText')) + '</p>' + Form.html(draft, ['name', 'course']) + foot(false, t('chat.create.toDetails')); }
      if (step === 2) { return title('detailsTitle') + Form.html(draft) + foot(true, t('chat.create.toInvites')); }
      return title('inviteTitle') + '<p class="text-2">' + esc(t('chat.create.inviteText')) + '</p><span class="input-wrap input-wrap--icon">' + UC.icon('search') + '<input class="input" id="invite-q" type="search" autocomplete="off" placeholder="' + esc(t('chat.new.search')) + '" aria-label="' + esc(t('chat.new.search')) + '"></span>' +
        '<p class="chat-wizard__count" id="invite-count" role="status"></p><div class="chat-new__list" id="invite-list"></div>' + foot(true, t('chat.create.submit'), 'check');
    }
    function render() {
      $body.html(stepper() + '<div class="chat-wizard"><form class="card chat-wizard__form" id="group-form" novalidate>' + form() + '</form>' +
        '<aside class="chat-wizard__side"><div class="card chat-preview" id="group-preview" aria-live="off">' + preview() + '</div><div class="card chat-hints"><h2 class="card__title">' + esc(t('chat.create.hints')) + '</h2><p>' + esc(t('chat.create.hintCourse')) + '</p><p>' + esc(t('chat.create.hintChange')) + '</p></div></aside></div>');
      if (step === 3) { people(); }
    }
    function people() {
      var course = draft.courseCode, list = Chat.findPeople($('#invite-q').val()).filter(function (p) { return p.role === 'student' || Chat.isProfessor(p); });
      function score(p) { return Chat.coursesOf(p).indexOf(course) > -1 ? 0 : 1; }
      list = list.map(function (p, i) { return { p: p, i: i }; }).sort(function (a, b) { return score(a.p) - score(b.p) || a.i - b.i; }).map(function (x) { return x.p; });
      $('#invite-list').html(list.map(function (p) { return Chat.personRow(p, invited.indexOf(p.id) > -1); }).join('') || '<p class="chat-new__none">' + esc(t('chat.new.none')) + '</p>');
      count();
    }
    function count() { $('#invite-count').text(t('chat.create.invited', { n: invited.length, left: draft.max - 1 - invited.length })); }

    function create() {
      var $go = $body.find('[type=submit]'), g = $.extend({}, draft, { id: UC.util.uid('g'), createdBy: Chat.me.id, createdAt: UC.util.isoNow(), members: [{ id: Chat.me.id, role: 'admin' }], extra: 0, invited: invited.slice(), waitlist: [] });
      UC.ui.setLoading($go, true);
      Chat.add('groups', g).then(function (ok) { return ok ? Chat.openGroupChat(g) : null; }).then(function (cid) {
        if (!cid) { UC.ui.setLoading($body.find('[type=submit]'), false); return; }
        return Chat.systemMessage(cid, 'created').then(function () {
          invited.forEach(function (id) { UC.notify.add({ userId: id, type: 'group', title: t('chat.notify.invited', { name: Chat.displayName(Chat.me), group: g.name }), target: 'pages/chat/study-groups.html?group=' + g.id }); });
          UC.store.remove('chat:groupDraft');
          location.href = Chat.link.chat(cid);
        });
      });
    }

    $page.on('submit', '#group-form', function (e) {
      e.preventDefault();
      if (step < 3) {
        if (!Form.validate($body, draft)) { return; }
        Object.assign(draft, Form.read($body)); save(); go(step + 1); return;
      }
      if (invited.length > draft.max - 1) { UC.ui.toast(t('chat.err.groupFull'), { type: 'error' }); return; }
      create();
    }).on('input change', '#group-form', function (e) {
      if (step === 3) { return; }
      Object.assign(draft, Form.read($body)); save(); $('#group-preview').html(preview());
      if ($(e.target).closest('.field').hasClass('has-error')) { UC.ui.fieldError($(e.target).closest('.field'), ''); }
    }).on('input', '#invite-q', UC.util.debounce(people, 150))
      .on('keydown', '#invite-q', function (e) { if (e.key === 'Enter') { e.preventDefault(); } })
      .on('change', '#invite-list input', function () {
        if (this.checked && invited.length >= draft.max - 1) { this.checked = false; UC.ui.toast(t('chat.err.groupFull'), { type: 'error' }); return; }
        invited = Chat.toggled(invited, this.value); save(); count();
      }).on('click', '[data-action="back"]', function () { go(step - 1); }).on('click', '[data-action="retry"]', start);
    $(window).on('popstate', function () { if (draft) { readUrl(); render(); } });
    $(document).on('uc:lang', function () { if (draft) { render(); } });

    function start() {
      UC.ui.state($body, 'loading', { skeleton: 'cards', count: 3 });
      Chat.load().then(function () { Chat.updateBadge(); restore(); readUrl(); render(); }, function () { UC.ui.state($body, 'error'); });
    }
    start();
  });
})(jQuery, window.UC);
