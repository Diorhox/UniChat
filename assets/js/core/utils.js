/* UniChat core · utils.js · OWNER: Dev 1 — small, dependency-free helpers under UC.util */
(function (w) {
  'use strict';
  var UC = w.UC;
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };

  UC.util = {
    /** Escape text before putting it into an HTML string. ALWAYS use for user/mock data. */
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"'`]/g, function (c) { return ESC[c]; }); },
    uid: function (prefix) { return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
    clone: function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); },
    sleep: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); },
    rand: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    debounce: function (fn, ms) {
      var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms || 200); };
    },
    throttle: function (fn, ms) {
      var last = 0; return function () { var n = Date.now(); if (n - last >= (ms || 200)) { last = n; fn.apply(this, arguments); } };
    },
    initials: function (name) {
      var parts = String(name || '?').replace(/\b(Prof|Dr)\.?/gi, '').trim().split(/\s+/).filter(Boolean);
      if (!parts.length) { return '?'; }
      return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    },
    slug: function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); },
    groupBy: function (arr, keyFn) {
      return arr.reduce(function (acc, x) { var k = typeof keyFn === 'function' ? keyFn(x) : x[keyFn]; (acc[k] = acc[k] || []).push(x); return acc; }, {});
    },
    /** sortBy(arr, 'name') asc  ·  sortBy(arr, '-createdAt') desc */
    sortBy: function (arr, key) {
      var dir = 1; if (key.charAt(0) === '-') { dir = -1; key = key.slice(1); }
      return arr.slice().sort(function (a, b) { return (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * dir; });
    },
    isoNow: function () { return new Date().toISOString(); },

    /** Query-string helpers: the URL is the source of truth for tabs and filters. */
    qs: {
      get: function (name, def) { var v = new URLSearchParams(location.search).get(name); return v == null ? (def === undefined ? null : def) : v; },
      all: function () { var o = {}; new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; }); return o; },
      /** set({tab:'unread', q:''}) merges into the URL without reloading; empty values are removed. */
      set: function (obj) {
        var p = new URLSearchParams(location.search);
        Object.keys(obj).forEach(function (k) { if (obj[k] === '' || obj[k] == null) { p.delete(k); } else { p.set(k, obj[k]); } });
        var s = p.toString();
        history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
      }
    },

    locale: function () { return (UC.i18n && UC.i18n.lang === 'sq') ? 'sq-AL' : 'en-GB'; },
    formatDate: function (d, o) {
      o = o || {}; var dt = new Date(d); if (isNaN(dt)) { return ''; }
      var opt = { day: 'numeric', month: o.month || 'short' };
      if (o.year) { opt.year = 'numeric'; }
      if (o.weekday) { opt.weekday = 'short'; }
      var s = dt.toLocaleDateString(UC.util.locale(), opt);
      return o.time ? s + ' · ' + UC.util.formatTime(dt) : s;
    },
    formatTime: function (d) { return new Date(d).toLocaleTimeString(UC.util.locale(), { hour: '2-digit', minute: '2-digit', hour12: false }); },
    timeAgo: function (d) {
      var s = Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 1000)), t = UC.i18n.t;
      if (s < 60) { return t('time.now'); }
      if (s < 3600) { return t('time.minAgo', { n: Math.floor(s / 60) }); }
      if (s < 86400) { return t('time.hourAgo', { n: Math.floor(s / 3600) }); }
      if (s < 604800) { return t('time.dayAgo', { n: Math.floor(s / 86400) }); }
      return UC.util.formatDate(d, { year: true });
    },
    /** Same-origin, in-app relative path only ("pages/feed/home.html"). Used for ?next= redirects. */
    safeNext: function (p) { return (p && /^pages\/[a-z0-9\-\/]+\.html(\?[^#]*)?$/i.test(p) && p.indexOf('..') < 0) ? p : null; }
  };
})(window);
