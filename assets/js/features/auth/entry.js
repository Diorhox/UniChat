/* UniChat · root index.html redirect · OWNER: Dev 1
   Logged in → the user's home page. Not logged in → welcome page. */
(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var u = UC.auth.current();
    location.replace(UC.url(u ? UC.auth.homeFor(u.role) : 'pages/auth/welcome.html'));
  });
})(jQuery, window.UC);
