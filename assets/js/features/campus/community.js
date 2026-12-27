(function ($, UC) {
  'use strict';
  UC.auth.define('proposalManage', ['staff', 'council']);
  UC.campusCommunity = {
    personName: function (id, fallback) {
      var user = UC.api._all('users').filter(function (u) { return u.id === id; })[0];
      return user ? user.name : (fallback || UC.i18n.t('campusCommunity.member'));
    },
    notify: function (userId, data) {
      return UC.notify.add($.extend({ userId: userId, type: 'system', preferenceGroup: 'community' }, data));
    },
    report: function (data) {
      return UC.api.collection('reports').create($.extend({ status: 'queued', source: 'campus-community' }, data));
    },
    safeExternalUrl: function (url) {
      try { var parsed = new URL(url, window.location.href); return /^https?:$/.test(parsed.protocol) ? parsed.href : ''; }
      catch (e) { return ''; }
    },
    currentUser: function () { return UC.auth.current(); }
  };
})(jQuery, window.UC);
