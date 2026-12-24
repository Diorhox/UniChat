/* UniChat core · store.js · OWNER: Dev 1
   localStorage wrapper. Keys are namespaced with UC.config.prefix ("uc:"). Values are JSON.
   Never call localStorage directly in feature code. Falls back to memory if storage is blocked. */
(function ($, w) {
  'use strict';
  var UC = w.UC, P = UC.config.prefix, mem = {};
  var ok = (function () { try { var k = '__uc_test'; w.localStorage.setItem(k, '1'); w.localStorage.removeItem(k); return true; } catch (e) { return false; } })();

  function readRaw(k) { return ok ? w.localStorage.getItem(P + k) : (k in mem ? mem[k] : null); }
  function parse(raw, def) { if (raw == null) { return def === undefined ? null : def; } try { return JSON.parse(raw); } catch (e) { return def === undefined ? null : def; } }

  UC.store = {
    get: function (k, def) { return parse(readRaw(k), def); },
    set: function (k, v) {
      var s = JSON.stringify(v);
      if (ok) { w.localStorage.setItem(P + k, s); } else { mem[k] = s; }
      $(document).trigger('uc:store', [k, v]);
      return v;
    },
    remove: function (k) { if (ok) { w.localStorage.removeItem(P + k); } else { delete mem[k]; } $(document).trigger('uc:store', [k, null]); },
    /** update('cart', function (c) { c.push(1); return c; }, []) */
    update: function (k, fn, def) { return UC.store.set(k, fn(UC.store.get(k, def))); },
    keys: function (prefix) {
      var out = [], all = ok ? Object.keys(w.localStorage).filter(function (x) { return x.indexOf(P) === 0; }).map(function (x) { return x.slice(P.length); }) : Object.keys(mem);
      all.forEach(function (k) { if (!prefix || k.indexOf(prefix) === 0) { out.push(k); } });
      return out;
    },
    clear: function (prefix) { UC.store.keys(prefix).forEach(UC.store.remove); },
    /** on('theme', cb): fires in this tab and in other tabs (storage event). Returns an off() function. */
    on: function (k, cb) {
      function local(e, key, val) { if (key === k) { cb(val); } }
      function cross(e) { if (e.originalEvent.key === P + k) { cb(parse(e.originalEvent.newValue)); } }
      $(document).on('uc:store', local); $(w).on('storage', cross);
      return function () { $(document).off('uc:store', local); $(w).off('storage', cross); };
    }
  };
})(jQuery, window);
