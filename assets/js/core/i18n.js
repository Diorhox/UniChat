/* UniChat core · i18n.js · OWNER: Dev 1
   Translation engine. Each developer registers keys from their own files:
     UC.i18n.add('en', { chat: { title: 'Chats' } });   →  key "chat.title"
   In HTML:  <h1 data-i18n="chat.title"></h1>   <input data-i18n-placeholder="chat.search">
             also data-i18n-title, data-i18n-aria-label.   In JS: UC.i18n.t('chat.title', {n: 3}).
   Missing keys fall back to English, then to the key itself (and are logged in dev mode). */
(function ($, w) {
  'use strict';
  var UC = w.UC, missing = {};

  function flatten(obj, prefix, out) {
    out = out || {};
    Object.keys(obj).forEach(function (k) {
      var key = prefix ? prefix + '.' + k : k;
      if (obj[k] && typeof obj[k] === 'object') { flatten(obj[k], key, out); } else { out[key] = obj[k]; }
    });
    return out;
  }

  UC.i18n = {
    dict: { en: {}, sq: {} },
    lang: 'en',
    add: function (lang, obj) { Object.assign(this.dict[lang] = this.dict[lang] || {}, flatten(obj)); },
    t: function (key, vars, fallback) {
      var d = UC.i18n.dict, s = d[UC.i18n.lang][key];
      if (s == null) { s = d.en[key]; }
      if (s == null) {
        if (UC.config.devtools && !missing[key]) { missing[key] = 1; console.warn('[i18n] missing key:', key); }
        s = fallback != null ? fallback : key;
      }
      return vars ? String(s).replace(/\{(\w+)\}/g, function (m, n) { return vars[n] != null ? vars[n] : m; }) : s;
    },
    init: function () {
      var saved = UC.store.get('lang');
      var guess = (navigator.language || '').toLowerCase().indexOf('sq') === 0 ? 'sq' : UC.config.defaultLang;
      UC.i18n.lang = UC.config.langs.indexOf(saved) > -1 ? saved : guess;
      document.documentElement.lang = UC.i18n.lang;
    },
    setLang: function (lang) {
      if (UC.config.langs.indexOf(lang) < 0) { return; }
      UC.i18n.lang = lang; UC.store.set('lang', lang);
      document.documentElement.lang = lang;
      UC.i18n.apply(document);
      $(document).trigger('uc:lang', [lang]);
    },
    /** Translate every [data-i18n*] element inside root. Call again after you inject new HTML. */
    apply: function (root) {
      var $r = $(root || document), t = UC.i18n.t;
      $r.find('[data-i18n]').addBack('[data-i18n]').each(function () { this.textContent = t(this.getAttribute('data-i18n')); });
      ['placeholder', 'title', 'aria-label', 'value'].forEach(function (a) {
        var sel = '[data-i18n-' + a + ']';
        $r.find(sel).addBack(sel).each(function () { this.setAttribute(a, t(this.getAttribute('data-i18n-' + a))); });
      });
    }
  };
})(jQuery, window);
