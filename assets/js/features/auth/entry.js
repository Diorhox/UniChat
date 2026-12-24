/* UniChat · root index.html redirect · OWNER: Dev 1
   Logged in → the user's home page. Not logged in → login (switch to the welcome page once Dev 1 builds it). */
(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var u = UC.auth.current();
    location.replace(UC.url(u ? UC.auth.homeFor(u.role) : 'pages/auth/login.html'));
  });
})(jQuery, window.UC);
