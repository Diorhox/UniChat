/* ==========================================================================
   UniChat · study group card · OWNER: Dev 2 (used by Study groups and by #study-partners in the course channels)
     UC.chat.groupCard(group)       HTML of one card
     UC.chat.bindGroupCards($root)  makes the buttons work: join, ask, waitlist, cancel, open chat, invitations
   The label follows privacy: Join group (public) · Request to join (approval) · Join waitlist (full). Members get "Open chat".
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, ui = Chat.ui;

  function myRequest(g) { return Chat.data.requests.filter(function (r) { return r.groupId === g.id && r.userId === Chat.me.id && r.status === 'pending'; })[0]; }
  Chat.isInvited = function (g) { return !Chat.member(g) && (g.invited || []).indexOf(Chat.me.id) > -1; };
  Chat.myJoinRequest = myRequest;

  function action(g) {
    function button(key, variant, icon) { return UC.ui.button(t('chat.groups.' + key), { variant: variant, block: true, icon: icon, attrs: { 'data-group-action': key } }); }
    if (Chat.member(g)) { return button('openChat', 'tonal', 'chat'); }
    if (!UC.auth.can('chatStudyGroups')) { return ''; }          // professors see the groups of their course, but do not join
    if (Chat.isInvited(g)) { return '<div class="chat-group__pair">' + button('decline', 'secondary') + button('accept', 'primary') + '</div>'; }
    if (myRequest(g)) { return button('cancelRequest', 'secondary', 'clock'); }
    if (Chat.isFull(g)) { return (g.waitlist || []).indexOf(Chat.me.id) > -1 ? button('leaveWaitlist', 'secondary', 'check') : button('waitlist', 'secondary'); }
    // invite-only groups are never listed: whoever sees this card came through the invite link
    return g.privacy === 'approval' ? button('request', 'tonal') : button('join', 'primary');
  }

  /** o.manage: admins get a link to the group settings */
  Chat.groupCard = function (g, o) {
    var course = Chat.course(g.courseCode), n = Chat.memberCount(g), full = Chat.isFull(g);
    return '<article class="card chat-group" data-group="' + esc(g.id) + '"><div class="chat-group__head">' + ui.groupAvatar(g.name, 48) + '<div class="chat-group__title"><h2>' + esc(g.name) + '</h2><p>' + esc(course ? course.name + ' · ' + course.code : g.topic || t('chat.groups.noCourse')) + '</p></div>' +
        (o && o.manage && Chat.isGroupAdmin(g) ? '<a class="icon-btn chat-group__settings" href="' + esc(Chat.link.settings(g.id, 'overview')) + '" aria-label="' + esc(t('chat.settings.menu')) + '" title="' + esc(t('chat.settings.menu')) + '">' + UC.icon('sliders') + '</a>' : '') + '</div>' +
      '<p class="chat-group__text">' + esc(g.description) + '</p>' +
      '<ul class="chat-group__facts"><li title="' + esc(t('chat.groups.members')) + '">' + UC.icon('users', { label: t('chat.groups.members') }) + n + ' / ' + g.max + (full ? ' (' + esc(t('chat.groups.full')) + ')' : '') + '</li>' +
        (Chat.meetingLine(g) ? '<li title="' + esc(t('chat.groups.meets')) + '">' + UC.icon('clock', { label: t('chat.groups.meets') }) + esc(Chat.meetingLine(g)) + '</li>' : '') + '</ul>' +
      (action(g) ? '<div class="chat-group__action">' + action(g) + '</div>' : '') + '</article>';
  };

  Chat.bindGroupCards = function ($root) {
    $root.on('click', '[data-group-action]', function () {
      var key = this.getAttribute('data-group-action'), g = Chat.group($(this).closest('[data-group]').attr('data-group')), me = Chat.me.id;
      if (!g) { return; }
      function open() { Chat.openGroupChat(g).then(function (cid) { if (cid) { location.href = Chat.link.chat(cid); } }); }
      function join() {
        if (Chat.isFull(g)) { UC.ui.toast(t('chat.err.groupFull'), { type: 'error' }); return; }
        Chat.addMember(g, me).then(function (ok) {
          if (!ok) { return; }
          Chat.setState(Chat.groupChat(g.id).id, { readAt: UC.util.isoNow() }, { quiet: true });
          UC.ui.toast(t('chat.groups.joined', { name: g.name }), { type: 'success' });
        });
      }
      if (key === 'openChat') { open(); }
      if (key === 'join' || key === 'accept') { join(); }
      if (key === 'decline') { Chat.patch('groups', g.id, { invited: g.invited.filter(function (x) { return x !== me; }) }); }
      if (key === 'waitlist' || key === 'leaveWaitlist') { Chat.patch('groups', g.id, { waitlist: Chat.toggled(g.waitlist || [], me) }).then(function (ok) { if (ok && key === 'waitlist') { UC.ui.toast(t('chat.groups.waiting'), { type: 'success' }); } }); }
      if (key === 'cancelRequest') { Chat.drop('requests', myRequest(g).id); }
      if (key === 'request') {
        Chat.dialogs.askToJoin(g, function (message) {
          Chat.add('requests', { groupId: g.id, userId: me, status: 'pending', message: message }).then(function (ok) {
            if (!ok) { return; }
            g.members.filter(function (m) { return m.role === 'admin'; }).forEach(function (m) {
              UC.notify.add({ userId: m.id, type: 'group', title: t('chat.notify.request', { name: Chat.displayName(Chat.me), group: g.name }), target: 'pages/chat/group-settings.html?g=' + g.id + '&tab=requests' });
            });
            UC.ui.toast(t('chat.groups.requested'), { type: 'success' });
          });
        });
      }
    });
  };
})(jQuery, window.UC);
