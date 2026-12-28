/* ==========================================================================
   UniChat core · shell.js · OWNER: Dev 1
   Boots every page: applies theme + language, runs the auth/role guard, then renders the sidebar,
   top bar and mobile bottom navigation around <main id="page-content">.

   <body> data attributes (set per page):
     data-shell="app"|"none"|"auto"   app = full shell (default) · none = public page · auto = shell only when logged in
     data-roles="student,professor"   roles allowed (omit = any logged-in user). Others are sent to the 403 page.
     data-nav="chat"                  which nav item is highlighted (home|announcements|chat|academics|campus|notifications|more|admin)
     data-redirect-auth               logged-in users visiting this page (e.g. login) are sent to their home page
   Feature scripts should wrap their code in UC.ready(function () { … }) so it runs after the shell exists.
   ========================================================================== */
(function ($, w) {
  'use strict';
  var UC = w.UC, esc = UC.util.esc, t = function (k, v) { return UC.i18n.t(k, v); };

  /* ---------- theme ---------- */
  UC.theme = {
    get: function () { return UC.store.get('theme', 'light'); },
    set: function (mode) { UC.store.set('theme', mode); UC.theme.apply(); $(document).trigger('uc:theme', [mode]); },
    apply: function () {
      var m = UC.theme.get(), eff = m === 'system' ? (w.matchMedia && w.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : m;
      document.documentElement.dataset.theme = eff;
    },
    toggle: function () { UC.theme.set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); }
  };

  /* ---------- navigation config ---------- */
  var NAV = {
    home:          { icon: 'home',      href: 'pages/feed/home.html',               label: 'nav.home' },
    announcements: { icon: 'megaphone', href: 'pages/announcements/index.html',     label: 'nav.announcements' },
    chat:          { icon: 'chat',      href: 'pages/chat/chat-hub.html',           label: 'nav.chat' },
    academics:     { icon: 'book',      href: 'pages/academics/today.html',         label: 'nav.academics' },
    campus:        { icon: 'cal',       href: 'pages/campus/events.html',           label: 'nav.campus' },
    notifications: { icon: 'bell',      href: 'pages/notifications/index.html',     label: 'nav.notifications' },
    staffTools:    { icon: 'brief',     href: 'pages/admin/approvals.html',         label: 'nav.staffTools' },
    councilTools:  { icon: 'users',     href: 'pages/campus/council.html',          label: 'nav.councilTools' },
    admin:         { icon: 'shield',    href: 'pages/admin/index.html',             label: 'nav.admin' }
  };
  var BASE = ['home', 'announcements', 'chat', 'academics', 'campus', 'notifications'];
  var MOBILE = [
    { key: 'home', icon: 'home', href: NAV.home.href, label: 'nav.home' },
    { key: 'announcements', icon: 'megaphone', href: NAV.announcements.href, label: 'nav.news' },
    { key: 'chat', icon: 'chat', href: NAV.chat.href, label: 'nav.chat' },
    { key: 'academics', icon: 'book', href: NAV.academics.href, label: 'nav.study' },
    { key: 'more', icon: 'menu', href: 'pages/profile/more.html', label: 'nav.more' }
  ];

  /** Items for a role. Labels differ per role (Figma "Role-based navigation"); order and icons stay stable. */
  function navFor(role) {
    var items = BASE.map(function (k) { return { key: k, def: NAV[k], label: NAV[k].label }; });
    if (role === 'professor') { items[3].label = 'nav.myCourses'; }
    if (role === 'staff') { items[3].label = 'nav.faculty'; items.push({ key: 'staffTools', def: NAV.staffTools, label: NAV.staffTools.label }); }
    if (role === 'council') { items.push({ key: 'councilTools', def: NAV.councilTools, label: NAV.councilTools.label }); }
    if (role === 'admin') { items.push({ key: 'admin', def: NAV.admin, label: NAV.admin.label }); }
    return items;
  }

  var badges = {};
  UC.shell = {
    /** Dev 2: UC.shell.setBadge('chat', 3). Dev 5's notification count is wired automatically. */
    setBadge: function (key, n) {
      badges[key] = n;
      var html = n > 0 ? (n > 99 ? '99+' : n) : '';
      $('[data-badge="' + key + '"]').text(html).toggle(n > 0);
    },
    setOffline: function (on) { $('.app, body').toggleClass('is-offline', !!on); }
  };

  function userName(u) { return esc(u.name); }

  function render(user) {
    var active = document.body.dataset.nav || '';
    var items = navFor(user.role);
    var sidebarNav = items.map(function (i) {
      return '<a class="nav__item' + (i.key === active ? ' is-active' : '') + '" href="' + UC.url(i.def.href) + '"' + (i.key === active ? ' aria-current="page"' : '') + '>' +
        UC.icon(i.def.icon) + '<span data-i18n="' + i.label + '">' + esc(t(i.label)) + '</span><span class="badge-count nav__badge" data-badge="' + i.key + '" hidden></span></a>';
    }).join('');
    var bottom = MOBILE.map(function (i) {
      return '<a class="bottomnav__item' + (i.key === active ? ' is-active' : '') + '" href="' + UC.url(i.href) + '">' + UC.icon(i.icon) + '<span data-i18n="' + i.label + '">' + esc(t(i.label)) + '</span>' +
        '<span class="badge-count bottomnav__badge" data-badge="' + i.key + '" hidden></span></a>';
    }).join('');
    var theme = document.documentElement.dataset.theme;
    var lang = UC.i18n.lang;
    var brand = '<span class="brand__mark">U</span><span class="brand__text"><strong>UniChat</strong><small>' + esc(t('shell.university')) + '</small></span>';

    var html =
      '<a class="skip-link" href="#page-content" data-i18n="shell.skip">' + esc(t('shell.skip')) + '</a>' +
      '<div class="app" id="app-shell">' +
        '<aside class="sidebar" id="sidebar" data-i18n-aria-label="shell.primaryNav" aria-label="' + esc(t('shell.primaryNav')) + '">' +
          '<a class="brand" href="' + UC.url(NAV.home.href) + '">' + brand + '</a>' +
          '<nav class="nav">' + sidebarNav + '</nav>' +
          '<div class="sidebar__spacer"></div>' +
          '<a class="usercard" href="' + UC.url('pages/profile/my-profile.html') + '">' + UC.ui.avatar(user, { size: 36 }) +
            '<span class="usercard__text"><span class="usercard__name">' + userName(user) + '</span><span class="usercard__role">' + esc(t('role.' + user.role)) + ' · ' + esc(user.faculty || '') + '</span></span></a>' +
        '</aside>' +
        '<div class="sidebar-backdrop" data-action="close-drawer"></div>' +
        '<div class="app__main">' +
          '<div class="offline-banner" role="status">' + UC.icon('wifioff') + '<span>' + esc(t('state.offline')) + '</span></div>' +
          '<header class="topbar">' +
            '<button class="icon-btn topbar__menu" data-action="open-drawer" aria-label="' + esc(t('shell.menu')) + '">' + UC.icon('menu') + '</button>' +
            '<a class="brand topbar__brand" href="' + UC.url(NAV.home.href) + '" aria-label="UniChat">' + brand + '</a>' +
            '<button class="searchbox" data-action="open-search" data-i18n-aria-label="shell.search" aria-label="' + esc(t('shell.search')) + '">' + UC.icon('search') + '<span data-i18n="shell.searchPlaceholder">' + esc(t('shell.searchPlaceholder')) + '</span><kbd>Ctrl K</kbd></button>' +
            '<div class="topbar__spacer"></div>' +
            '<div class="langswitch" role="group" aria-label="' + esc(t('shell.language')) + '"><button data-lang="sq" aria-pressed="' + (lang === 'sq') + '">SQ</button><button data-lang="en" aria-pressed="' + (lang === 'en') + '">EN</button></div>' +
            '<button class="icon-btn topbar__theme" data-action="toggle-theme" aria-label="' + esc(t('shell.theme')) + '">' + UC.icon(theme === 'dark' ? 'sun' : 'moon') + '</button>' +
            '<a class="icon-btn" href="' + UC.url(NAV.notifications.href) + '" aria-label="' + esc(t('nav.notifications')) + '">' + UC.icon('bell') + '<span class="badge-count icon-btn__dot" data-badge="notifications" hidden></span></a>' +
            '<div class="menu-wrap">' +
              '<button class="avatar-btn" data-action="toggle-usermenu" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(t('shell.userMenu')) + '">' + UC.ui.avatar(user, { size: 34 }) + '</button>' +
              '<div class="menu" id="usermenu" role="menu" hidden>' +
                '<div class="menu__header"><div class="fw-600">' + userName(user) + '</div><div class="text-xs text-2">' + esc(user.email) + '</div></div>' +
                '<a class="menu__item" role="menuitem" href="' + UC.url('pages/profile/my-profile.html') + '">' + UC.icon('user') + '<span data-i18n="shell.profile">' + esc(t('shell.profile')) + '</span></a>' +
                (UC.auth.needsVerification(user) ? '<a class="menu__item" role="menuitem" href="' + UC.url('pages/auth/role-verification.html') + '">' + UC.icon('shield') + '<span data-i18n="shell.verify">' + esc(t('shell.verify')) + '</span></a>' : '') +
                '<a class="menu__item" role="menuitem" href="' + UC.url('pages/settings/account.html') + '">' + UC.icon('sliders') + '<span data-i18n="shell.settings">' + esc(t('shell.settings')) + '</span></a>' +
                '<a class="menu__item" role="menuitem" href="' + UC.url('pages/help/help-center.html') + '">' + UC.icon('help') + '<span data-i18n="shell.help">' + esc(t('shell.help')) + '</span></a>' +
                '<button class="menu__item menu__item--danger" role="menuitem" data-action="logout">' + UC.icon('out') + '<span data-i18n="shell.logout">' + esc(t('shell.logout')) + '</span></button>' +
              '</div>' +
            '</div>' +
          '</header>' +
          '<div class="page" id="page-wrapper"></div>' +
        '</div>' +
        '<nav class="bottomnav" aria-label="' + esc(t('shell.primaryNav')) + '">' + bottom + '</nav>' +
      '</div>';

    var $main = $('#page-content');
    $('body').prepend(html);
    $('#page-wrapper').append($main);
  }

  function bind() {
    var $app = $('#app-shell');
    $(document).on('click', '[data-action="open-drawer"]', function () { $app.addClass('app--drawer-open'); });
    $(document).on('click', '[data-action="close-drawer"]', function () { $app.removeClass('app--drawer-open'); });
    $(document).on('click', '[data-action="toggle-theme"]', function () {
      UC.theme.toggle();
    });
    $(document).on('click', '[data-action="logout"]', function () { UC.auth.logout(); });
    $(document).on('click', '[data-action="toggle-usermenu"]', function (e) {
      e.stopPropagation();
      var $m = $('#usermenu'), open = $m.prop('hidden');
      $m.prop('hidden', !open); $(this).attr('aria-expanded', open);
      if (open) { $m.find('a,button').first().focus(); }
    });
    $(document).on('click', function (e) { if (!$(e.target).closest('.menu-wrap').length) { $('#usermenu').prop('hidden', true); $('[data-action="toggle-usermenu"]').attr('aria-expanded', false); } });
    // the icon follows the theme wherever it is changed (top bar, Settings, dev panel)
    $(document).on('uc:theme', function () {
      $('.topbar__theme').html(UC.icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'));
    });
    // screens marked data-lang-reload don't redraw themselves: reload them, unless that would lose typed text
    $(document).on('uc:lang', function () {
      if (document.body.dataset.langReload === undefined) { return; }
      var typed = $('#page-content').find('textarea, input[type="text"]').toArray().some(function (el) { return el.value !== el.defaultValue; });
      if (!typed) { w.location.reload(); }
    });
    // keep the top bar in step when the language is changed elsewhere (Settings, dev panel)
    $(document).on('uc:lang', function (e, l) {
      $('.langswitch button').each(function () { $(this).attr('aria-pressed', this.getAttribute('data-lang') === l); });
    });
    $(document).on('click', '[data-lang]', function () {
      var l = this.getAttribute('data-lang'); UC.i18n.setLang(l);
      $('.langswitch button').each(function () { $(this).attr('aria-pressed', this.getAttribute('data-lang') === l); });
    });
    $(document).on('click', '[data-action="open-search"]', function () { UC.shell.openSearch(); });
    $(document).on('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); UC.shell.openSearch(); }
      if (e.key === 'Escape') { $app.removeClass('app--drawer-open'); $('#usermenu').prop('hidden', true); }
    });
  }
  /** Dev 5 sets UC.search = { handled: true } and listens to 'uc:search:open' to show the Ctrl+K palette. */
  UC.shell.openSearch = function () {
    if (UC.search && UC.search.handled) { $(document).trigger('uc:search:open'); } else { UC.ui.toast(t('shell.searchSoon'), { type: 'info' }); }
  };

  function guard(mode) {
    var d = document.body.dataset, user = UC.auth.current();
    if (!user) {
      var here = location.pathname.indexOf('/pages/') > -1 ? location.pathname.slice(location.pathname.indexOf('/pages/') + 1) + location.search : '';
      location.replace(UC.url('pages/auth/login.html') + (here ? '?next=' + encodeURIComponent(here) : '')); return null;
    }
    var roles = (d.roles || '').split(',').filter(Boolean);
    if (roles.length && roles.indexOf(user.role) < 0) { location.replace(UC.url('pages/system/403.html')); return null; }
    return user;
  }

  function stubs() {
    var $m = $('#page-content[data-stub]');
    if ($m.length) { $m.html(UC.ui.stubCard({ title: $m.data('stubTitle'), owner: $m.data('stubOwner'), figma: $m.data('stubFigma') })); }
  }

  /* ---------- boot ---------- */
  $(function () {
    UC.theme.apply(); UC.i18n.init();
    // pages without the app shell (welcome, login, sign-up) still need a language switch
    function pageLangSwitch() {
      var $slot = $('[data-lang-slot]');
      var $box = $('<div class="langswitch langswitch--page' + ($slot.length ? '' : ' langswitch--corner') + '" role="group" data-i18n-aria-label="shell.language">' +
        '<button type="button" data-lang="sq">SQ</button><button type="button" data-lang="en">EN</button></div>');
      function mark() { $box.find('button').each(function () { $(this).attr('aria-pressed', this.getAttribute('data-lang') === UC.i18n.lang); }); }
      $box.on('click', 'button', function () { UC.i18n.setLang(this.getAttribute('data-lang')); });
      $(document).on('uc:lang', function () { UC.ui.clearFieldErrors(document.body); mark(); });
      mark();
      if ($slot.length) { $slot.append($box); } else { $('body').append($box); }
    }
    var d = document.body.dataset, mode = d.shell || 'app', user = UC.auth.current();
    $('body').append('<div id="toast-root" class="toast-root" aria-live="polite"></div>');

    if (mode === 'none' || (mode === 'auto' && !user)) {
      if (d.redirectAuth !== undefined && user) { location.replace(UC.url(UC.auth.homeFor(user.role))); return; }
      stubs(); pageLangSwitch(); UC.i18n.apply(document); UC.icon.apply(document); UC.bootDone(); return;
    }
    user = guard(mode);
    if (!user) { return; }

    render(user); bind(); stubs();
    UC.i18n.apply(document); UC.icon.apply(document);
    if (w.navigator.onLine === false || UC.store.get('dev', {}).offline) { UC.shell.setOffline(true); }
    $(w).on('offline', function () { UC.shell.setOffline(true); }).on('online', function () { UC.shell.setOffline(false); });
    if (UC.notify) { UC.shell.setBadge('notifications', UC.notify.count()); $(document).on('uc:notify', function () { UC.shell.setBadge('notifications', UC.notify.count()); }); }
    UC.bootDone();
  });
})(jQuery, window);
