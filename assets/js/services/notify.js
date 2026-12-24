/* UniChat services · notify.js · OWNER: Dev 5 (starter version written by Dev 1 so every page can call it)
   UC.notify.add({ type, title, body, target, actions, userId })  → creates a notification for a user (default: current user)
   Types: official | message | group | deadline | event | moderation | system.   target = in-app path, e.g. 'pages/announcements/detail.html?id=a_1'
   UC.notify.list() · .count() (unread) · .markRead(id) · .markAll()   Fires 'uc:notify' on document when anything changes. */
(function ($, w) {
  'use strict';
  var UC = w.UC;
  function me() { var u = UC.auth.current(); return u && u.id; }
  function all() { return UC.api._all('notifications'); }
  UC.notify = {
    add: function (n) {
      var rows = all();
      var row = $.extend({ id: UC.util.uid('n'), userId: me(), type: 'system', read: false, createdAt: UC.util.isoNow() }, n);
      rows.unshift(row); UC.api._set('notifications', rows); $(document).trigger('uc:notify'); return row;
    },
    list: function () { var id = me(); return all().filter(function (n) { return n.userId === id; }); },
    count: function () { return UC.notify.list().filter(function (n) { return !n.read; }).length; },
    markRead: function (id) { UC.api._set('notifications', all().map(function (n) { if (n.id === id) { n.read = true; } return n; })); $(document).trigger('uc:notify'); },
    markAll: function () { var id = me(); UC.api._set('notifications', all().map(function (n) { if (n.userId === id) { n.read = true; } return n; })); $(document).trigger('uc:notify'); }
  };
})(jQuery, window);
