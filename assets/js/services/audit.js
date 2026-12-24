/* UniChat services · audit.js · OWNER: Dev 3 (starter version by Dev 1)
   UC.audit.log({ type:'content_removed', target:'Comment #8841', details:'spam' })  — call it for EVERY moderation/admin/staff action.
   The actor and timestamp are added automatically. UC.audit.list() returns newest first. */
(function ($, w) {
  'use strict';
  var UC = w.UC;
  UC.audit = {
    log: function (e) {
      var u = UC.auth.current(), rows = UC.api._all('audit');
      var row = $.extend({ id: UC.util.uid('au'), actorId: u && u.id, actorName: u && u.name, actorRole: u && u.role, at: UC.util.isoNow() }, e);
      rows.unshift(row); UC.api._set('audit', rows); return row;
    },
    list: function () { return UC.api._all('audit'); }
  };
})(jQuery, window);
