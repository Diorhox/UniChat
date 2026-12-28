/* ==========================================================================
   UniChat core · loader.js · OWNER: Dev 1
   ONE <script> tag per page replaces ~25 tags and guarantees the right load order.

   <script src="../../assets/js/core/loader.js"
           data-lang-files="chat"                (optional) module translation files: i18n/en/chat.js + i18n/sq/chat.js
           data-data="conversations,messages"    (optional) seed files from assets/js/data/ (users + faculties always load)
           data-page="chat/chat-hub"></script>   (optional) page script: assets/js/features/chat/chat-hub.js

   Order: jQuery → app → utils → store → i18n engine → translations → seed data → api → auth → icons → ui
          → shell → services → devtools → page script.
   Scripts are injected with async=false, which keeps execution in exactly this order.
   ========================================================================== */
(function () {
  'use strict';
  var me = document.currentScript, d = me.dataset;
  var base = me.src.replace(/core\/loader\.js(\?.*)?$/, '');
  var list = function (s) { return (s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };

  function inject(src, onerror) {
    var el = document.createElement('script');
    el.src = src; el.async = false;
    el.onerror = onerror || function () { console.error('[UniChat loader] could not load', src); };
    document.head.appendChild(el);
    return el;
  }

  var files = ['core/app.js', 'core/utils.js', 'core/store.js', 'core/i18n.js', 'i18n/en/core.js', 'i18n/sq/core.js'];
  // Every page with the top bar gets global search (Ctrl+K): its texts, the data it searches, its script and styles.
  var hasShell = document.body.dataset.shell !== 'none';
  var SEARCH_DATA = ['chat-dates', 'groups', 'events', 'clubs', 'listings', 'opportunities', 'courses', 'posts', 'announcements', 'resources'];
  function unique(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  if (hasShell && !document.querySelector('link[href$="pages/search.css"]')) {
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = base.replace(/js\/$/, 'css/pages/search.css');
    document.head.appendChild(css);
  }
  unique(list(d.langFiles).concat(hasShell ? ['search'] : [])).forEach(function (m) { files.push('i18n/en/' + m + '.js', 'i18n/sq/' + m + '.js'); });
  files.push('data/users.js', 'data/faculties.js');
  // The top bar reads notifications on every page: always load their seed, or the first page saves an empty list.
  var seeds = unique((hasShell ? SEARCH_DATA : []).concat(list(d.data)));
  if (seeds.indexOf('notifications') < 0) { seeds.push('notifications'); }
  seeds.forEach(function (n) { files.push('data/' + n + '.js'); });
  files.push('core/api.js', 'core/auth.js', 'core/icons.js', 'core/ui.js', 'core/shell.js',
    'services/notify.js', 'services/audit.js', 'services/bookmarks.js', 'services/ics.js', 'core/devtools.js');
  unique(list(d.page).concat(hasShell ? ['search/palette'] : [])).forEach(function (p) { files.push('features/' + p + '.js'); });

  function rest() { files.forEach(function (f) { inject(base + f); }); }

  // jQuery first (local copy; falls back to the CDN if the file is missing), then everything else in order.
  var jq = inject(base + 'vendor/jquery-3.7.1.min.js', function () {
    console.warn('[UniChat loader] local jQuery not found, using CDN');
    var cdn = inject('https://code.jquery.com/jquery-3.7.1.min.js');
    cdn.onload = rest;
  });
  jq.onload = rest;
})();
