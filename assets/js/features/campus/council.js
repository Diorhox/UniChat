/* UniChat feature · student council profile · Dev 5 */
(function ($, w) {
  'use strict';
  var UC = w.UC, esc = UC.util.esc, t = UC.i18n.t, user;
  var MEETING_ID = 'open_meeting_dec_24', POLL_ID = 'library_hours_2026';

  function keyedStore(key) {
    var values = UC.store.get(key, {}) || {};
    return values[user.id] || false;
  }

  function setKeyedStore(key, value) {
    UC.store.update(key, function (values) {
      values = values || {};
      values[user.id] = value;
      return values;
    }, {});
  }

  function renderActions() {
    var following = UC.store.get('councilFollowing', {}) || {};
    var isFollowing = following[user.id] !== false;
    var attending = keyedStore('councilMeetingAttendance');
    $('[data-council-action="follow"]').attr('aria-pressed', isFollowing)
      .find('[data-i18n]').text(t(isFollowing ? 'campusCouncil.following' : 'campusCouncil.follow'));
    $('[data-council-action="attend"]').attr('aria-pressed', !!attending)
      .find('[data-i18n]').text(t(attending ? 'campusCouncil.attending' : 'campusCouncil.attend'));
  }

  function setTab(name, scroll) {
    UC.util.qs.set({ tab: name });
    $('[data-council-tab]').each(function () {
      var selected = this.getAttribute('data-council-tab') === name;
      $(this).toggleClass('is-active', selected).attr('aria-current', selected ? 'page' : null);
    });
    var targets = { announcements: '#council-announcement', members: '#council-members', minutes: '#council-minutes' };
    if (scroll && targets[name]) {
      var target = document.querySelector(targets[name]);
      if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    } else if (name === 'about' && scroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function openMessage() {
    UC.ui.modal.open({
      title: t('campusCouncil.messageTitle'),
      html: '<div class="field"><label class="field__label" for="council-message">' + esc(t('campusCouncil.messageLabel')) + '</label>' +
        '<textarea id="council-message" class="textarea" maxlength="1000" rows="5" placeholder="' + esc(t('campusCouncil.messagePlaceholder')) + '"></textarea></div>' +
        '<label class="flex items-center gap-2 campus-council-modal__anonymous"><input type="checkbox" id="council-message-anonymous"><span>' + esc(t('campusCouncil.anonymous')) + '</span></label>',
      actions: [
        { label: t('campusCouncil.cancel'), variant: 'secondary' },
        { label: t('campusCouncil.submit'), variant: 'primary', onClick: function (modal) {
          var body = $(modal.el).find('#council-message').val().trim();
          if (!body) { UC.ui.toast(t('campusCouncil.messageRequired'), { type: 'error' }); return false; }
          var anonymous = $(modal.el).find('#council-message-anonymous').prop('checked');
          var submit = modal.el.querySelectorAll('[data-modal-action]')[1];
          UC.ui.setLoading(submit, true);
          UC.api.collection('councilMessages').create({
            authorId: anonymous ? null : user.id, anonymous: anonymous, body: body, recipientId: 'u_council', status: 'new'
          }).then(function () {
            UC.notify.add({
              userId: 'u_council', type: 'group', preferenceGroup: 'community',
              title: t('campusCouncil.sendMessage'), body: anonymous ? t('campusCouncil.anonymous') : user.name,
              target: 'pages/campus/council.html'
            });
            modal.close(true);
            UC.ui.toast(t('campusCouncil.messageSent'), { type: 'success' });
          }).catch(function (error) {
            console.error('[UniChat council] could not send message', error);
            UC.ui.setLoading(submit, false);
            UC.ui.toast(t('campusCouncil.messageError'), { type: 'error' });
          });
          return false;
        } }
      ]
    });
  }

  function openPoll() {
    var votes = UC.store.get('councilPollVotes', {}) || {};
    if (votes[user.id]) { UC.ui.toast(t('campusCouncil.pollAlreadyVoted'), { type: 'info' }); return; }
    UC.ui.modal.open({
      title: t('campusCouncil.pollTitle'),
      html: '<fieldset class="stack-sm"><legend class="fw-600">' + esc(t('campusCouncil.pollQuestion')) + '</legend>' +
        '<label class="flex items-center gap-2"><input type="radio" name="council-poll" value="extended" checked><span>' + esc(t('campusCouncil.pollExtended')) + '</span></label>' +
        '<label class="flex items-center gap-2"><input type="radio" name="council-poll" value="regular"><span>' + esc(t('campusCouncil.pollRegular')) + '</span></label></fieldset>',
      actions: [
        { label: t('common.cancel'), variant: 'secondary' },
        { label: t('campusCouncil.pollVote'), variant: 'primary', onClick: function (modal) {
          var selected = $(modal.el).find('[name="council-poll"]:checked').val();
          UC.store.update('councilPollVotes', function (allVotes) {
            allVotes = allVotes || {};
            if (!allVotes[user.id]) { allVotes[user.id] = { pollId: POLL_ID, choice: selected, at: UC.util.isoNow() }; }
            return allVotes;
          }, {});
          UC.store.update('councilPollCount', function (count) { return (count || 412) + 1; }, 412);
          modal.close(true);
          UC.ui.toast(t('campusCouncil.pollSaved'), { type: 'success' });
        } }
      ]
    });
  }

  function openMinutes(title, all) {
    UC.ui.modal.open({ title: title || t('campusCouncil.allMinutesTitle'), size: 'sm',
      html: '<p class="text-2">' + esc(t(all ? 'campusCouncil.allMinutesText' : 'campusCouncil.minuteModalText')) + '</p>' });
  }

  UC.ready(function () {
    user = UC.auth.current();
    var initialTab = UC.util.qs.get('tab', 'about');
    setTab(initialTab, false);
    renderActions();
    $('#page-content').on('click', '[data-council-tab]', function () {
      var tab = this.getAttribute('data-council-tab');
      if (tab === 'proposals') { window.location.href = UC.url('pages/campus/proposals.html'); return; }
      if (tab === 'announcements') { window.location.href = UC.url('pages/announcements/index.html'); return; }
      setTab(tab, true);
    }).on('click', '[data-council-action="contact"]', function () {
      window.location.href = UC.url('pages/chat/chat-hub.html?user=u_council');
    }).on('click', '[data-council-action="follow"]', function () {
      var following = UC.store.get('councilFollowing', {}) || {};
      var next = following[user.id] === false;
      following[user.id] = next;
      UC.store.set('councilFollowing', following);
      renderActions();
      UC.ui.toast(t(next ? 'campusCouncil.followAdded' : 'campusCouncil.followRemoved'), { type: 'success' });
    }).on('click', '[data-council-action="attend"]', function () {
      var next = !keyedStore('councilMeetingAttendance');
      setKeyedStore('councilMeetingAttendance', next);
      renderActions();
      if (next) {
        UC.notify.add({
          type: 'event', preferenceGroup: 'events', title: t('campusCouncil.attendanceAdded'),
          body: t('campusCouncil.meetingDate'), target: 'pages/campus/council.html'
        });
      }
      UC.ui.toast(t(next ? 'campusCouncil.attendanceAdded' : 'campusCouncil.attendanceRemoved'), { type: 'success' });
    }).on('click', '[data-council-action="message"]', openMessage)
      .on('click', '[data-council-action="poll"]', openPoll)
      .on('click', '[data-council-action="all-minutes"]', function () { openMinutes(null, true); })
      .on('click', '[data-council-minute]', function () { openMinutes($(this).find('strong').text()); });
    $(document).on('uc:lang', renderActions);
  });
})(jQuery, window);
