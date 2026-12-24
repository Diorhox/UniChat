/* ==========================================================================
   UniChat core · app.js  ·  OWNER: Dev 1
   Creates the single global namespace `UC`, global config, the seed registry
   and the "ready" queue. Everything else hangs off window.UC.
   ========================================================================== */
(function (w) {
  'use strict';
  var UC = (w.UC = w.UC || {});

  UC.version = '0.1.0';

  UC.config = {
    prefix: 'uc:',          // localStorage key prefix
    seedVersion: 1,         // bump when seed data changes shape: wipes the mock DB on next load
    latency: [200, 400],    // simulated API latency range (ms)
    langs: ['sq', 'en'],
    defaultLang: 'en',
    demoPassword: 'demo1234',
    devtools: true          // set false before the final demo to hide the dev panel
  };

  /* Pages always live two folders deep (pages/<module>/<screen>.html), so assets are at ../../.
     The root index.html overrides this with <body data-root="./">. */
  UC.root = (document.body && document.body.dataset.root) || '../../';
  UC.url = function (path) { return UC.root + String(path).replace(/^\//, ''); };

  /* Seed registry: data files call UC.seed.add('users', [...]). api.js reads from here. */
  UC.seed = {
    _r: {},
    add: function (name, rows) { this._r[name] = (this._r[name] || []).concat(rows || []); },
    get: function (name) { return this._r[name] || []; },
    names: function () { return Object.keys(this._r); }
  };

  /* Ready queue: use UC.ready(fn) in feature scripts. fn runs after auth guard + shell render. */
  var queue = [], booted = false;
  UC.ready = function (fn) { if (booted) { fn(); } else { queue.push(fn); } };
  UC.bootDone = function () {
    booted = true;
    queue.splice(0).forEach(function (fn) {
      try { fn(); } catch (e) { console.error('[UniChat] error in UC.ready callback', e); }
    });
    if (w.jQuery) { w.jQuery(document).trigger('uc:ready'); }
  };
})(window);
