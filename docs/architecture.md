# Architecture: how a page works

## One page = HTML + JS + (optional) CSS
```
pages/chat/chat-hub.html            markup for the screen (inside <main id="page-content">)
assets/js/features/chat/chat-hub.js behaviour
assets/css/pages/chat.css           module styles (shared by all chat screens)
```
Copy `docs/page-template.html`, rename it and fill in the three marked places.

## The loader (one script tag per page)
```html
<script src="../../assets/js/core/loader.js"
        data-lang-files="chat"                   <!-- i18n/en/chat.js + i18n/sq/chat.js (core is always loaded) -->
        data-data="conversations,messages"       <!-- seed files from assets/js/data/ (users + faculties always load) -->
        data-page="chat/chat-hub"></script>      <!-- assets/js/features/chat/chat-hub.js (comma-separate several) -->
```
It loads, in this exact order: jQuery → `app` → `utils` → `store` → `i18n` (engine) → translations → seed data → `api` → `auth`
→ `icons` → `ui` → `shell` → `services/*` → `devtools` → your page script. Scripts are classic (no ES modules) and share one global: `window.UC`.

## `<body>` attributes
| Attribute | Meaning |
|---|---|
| `data-shell="app"` (default) | full shell: sidebar, top bar, mobile bottom nav. `none` = public page (login…), `auto` = shell only when logged in |
| `data-roles="student,professor"` | roles allowed. Others are sent to the 403 page. Omit = any logged-in user |
| `data-nav="chat"` | which nav item is highlighted |
| `data-redirect-auth` | logged-in users are sent to their home page (login, register) |
| `data-root="./"` | only for the root `index.html` |

## Your page script
```js
(function ($, UC) {
  'use strict';
  UC.ready(function () {                         // runs after the guard + shell are ready
    var $list = $('#chat-list');
    function load() {
      UC.ui.state($list, 'loading');
      UC.api.collection('conversations').list({ sort: '-updatedAt' }).then(function (rows) {
        if (!rows.length) { return UC.ui.state($list, 'empty', { title: UC.i18n.t('chat.empty') }); }
        UC.ui.render($list, rows.map(row).join(''));   // build HTML with UC.util.esc() on every piece of data
      }).catch(function () { UC.ui.state($list, 'error'); });
    }
    $('#page-content').on('click', '[data-action="retry"]', load);   // delegated events, never inline onclick
    load();
  });
})(jQuery, window.UC);
```
Every screen needs **loading, empty and error** states, both languages, dark mode and a 360 px layout.

## Core API cheat sheet
| Need | Use |
|---|---|
| Current user, permissions | `UC.auth.current()`, `UC.auth.can('moderate')` |
| Mock data | `UC.api.collection('posts').list/get/create/update/remove` (Promises) |
| Persist UI state | `UC.store.get/set/update` (never `localStorage` directly) |
| Translate | `data-i18n="chat.title"` in HTML, `UC.i18n.t('chat.title', {n: 3})` in JS |
| Escape data | `UC.util.esc(text)` |
| Icons | `UC.icon('bell')` or `<span data-icon="bell"></span>` |
| Components | `UC.ui.avatar / roleChip / chip / button / tabs / segmented / callout / progress / empty / error / skeleton` |
| Feedback | `UC.ui.toast`, `UC.ui.modal.open`, `UC.ui.confirm` |
| URL state (tabs/filters) | `UC.util.qs.get('tab')`, `UC.util.qs.set({tab: 'unread'})` |
| Notifications | `UC.notify.add({type, title, body, target})` |
| Audit log | `UC.audit.log({type, target, details})` |
| Bookmarks | `UC.bookmarks.toggle({type, id})` |
| Calendar file | `UC.ics.download([{title, start, end}])` |
| Nav badge | `UC.shell.setBadge('chat', 3)` |

## Mock data
Add a file in `assets/js/data/` that calls `UC.seed.add('posts', [ … ])`, then list it in `data-data="posts"` on the pages that need it.
If you change the shape of existing seed rows, bump `UC.config.seedVersion` in `core/app.js` (tell Dev 1) so everybody's browser reloads fresh data, or use the dev panel's "Reset mock data".
Demo passwords are plain text on purpose: this is a prototype.
