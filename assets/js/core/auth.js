/* ==========================================================================
   UniChat core · auth.js · OWNER: Dev 1
   Mock authentication, current user and permissions.

     UC.auth.current()            → user object or null (sync)
     UC.auth.can('moderate')      → true/false by role. NEVER compare roles inline in pages.
     UC.auth.login(email, pw)     → Promise<user> (rejects: invalid_credentials | locked)
     UC.auth.logout()             → clears session and goes to login
     UC.auth.setRole('professor') → "View as" for demos: switches to the demo account of that role
   All demo accounts use the password in UC.config.demoPassword ("demo1234").
   ========================================================================== */
(function ($, w) {
  'use strict';
  var UC = w.UC;

  /* action → roles allowed. Add actions with UC.auth.define('myAction', ['staff']) in your module. */
  var PERMS = {
    viewAdmin: ['staff', 'admin'],
    publishAnnouncement: ['professor', 'staff', 'council'],
    approveAnnouncement: ['staff', 'admin'],
    postOfficial: ['professor', 'staff', 'council'],
    moderate: ['admin'],
    verifyRoles: ['staff', 'admin'],
    manageUsers: ['admin'],
    createPoll: ['staff', 'council'],
    createEvent: ['professor', 'staff', 'council'],
    viewAnalytics: ['professor', 'staff', 'admin'],
    uploadVerifiedMaterial: ['professor', 'staff'],
    useOfficeHours: ['professor']
  };

  var DEMO = { student: 'u_arta', professor: 'u_valdrin', staff: 'u_secretariat', council: 'u_council', admin: 'u_mod' };
  var HOME = { student: 'pages/feed/home.html', professor: 'pages/feed/home.html', council: 'pages/feed/home.html',
               staff: 'pages/admin/index.html', admin: 'pages/admin/index.html' };

  function findUser(id) { return UC.api._all('users').filter(function (u) { return u.id === id; })[0] || null; }

  UC.auth = {
    DEMO: DEMO,
    HOME: HOME,
    define: function (action, roles) { PERMS[action] = roles; },
    current: function () { var s = UC.store.get('session'); return s ? findUser(s.userId) : null; },
    isLoggedIn: function () { return !!UC.auth.current(); },
    can: function (action, user) {
      user = user || UC.auth.current();
      return !!user && (PERMS[action] || []).indexOf(user.role) > -1;
    },
    homeFor: function (role) { return HOME[role] || 'pages/feed/home.html'; },

    login: function (email, password) {
      return UC.api.delay().then(function () {
        var lock = UC.store.get('loginLock');
        if (lock && lock.until > Date.now()) { throw { code: 'locked', seconds: Math.ceil((lock.until - Date.now()) / 1000) }; }
        var user = UC.api._all('users').filter(function (u) { return u.email.toLowerCase() === String(email).trim().toLowerCase(); })[0];
        if (!user || user.password !== password) {
          var n = (UC.store.get('loginFails', 0) || 0) + 1;
          UC.store.set('loginFails', n);
          if (n >= 5) { UC.store.set('loginLock', { until: Date.now() + 60000 }); UC.store.set('loginFails', 0); throw { code: 'locked', seconds: 60 }; }
          throw { code: 'invalid_credentials' };
        }
        UC.store.set('loginFails', 0); UC.store.remove('loginLock');
        UC.store.set('session', { userId: user.id, at: Date.now() });
        return user;
      });
    },
    logout: function () { UC.store.remove('session'); w.location.href = UC.url('pages/auth/login.html'); },
    setRole: function (role) {
      var id = DEMO[role]; if (!id) { return false; }
      UC.store.set('session', { userId: id, at: Date.now() }); return true;
    }
  };

  // registered as professor, staff or council but not approved yet
  UC.auth.needsVerification = function (u) {
    return !!u && u.role === 'student' && ['professor', 'staff', 'council'].indexOf(u.requestedRole) > -1;
  };
})(jQuery, window);
