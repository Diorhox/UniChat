/* ==========================================================================
   UniChat core · api.js · OWNER: Dev 1
   Mock "backend". Every collection (users, posts, courses…) lives in localStorage under "uc:db:<name>",
   is seeded from UC.seed (assets/js/data/*.js) the first time it is read, and is accessed through
   Promise-based methods that resolve after a simulated delay.

     UC.api.collection('posts').list({ where: { lane: 'official' }, sort: '-createdAt', limit: 10 })
       .then(function (posts) { ... }).catch(function (err) { UC.ui.state('#list', 'error'); });
     UC.api.collection('posts').create({ title: 'Hello' })   → resolves with the new row (id + createdAt added)
     .get(id) · .update(id, patch) · .remove(id) · .count(opts)

   list() options:  where: { field: value | function(v,row) }, filter: function(row), q: 'text', fields: ['title','body'],
                    sort: 'name' | '-createdAt', limit, offset
   Dev tools flags (latency / force error / offline) are honoured here.
   ========================================================================== */
(function ($, w) {
  'use strict';
  var UC = w.UC, P = 'db:';

  // Wipe the mock DB when the seed data version changes (bump UC.config.seedVersion).
  if (UC.store.get('seedVersion') !== UC.config.seedVersion) {
    UC.store.keys(P).forEach(UC.store.remove);
    UC.store.set('seedVersion', UC.config.seedVersion);
  }

  function load(name) {
    var rows = UC.store.get(P + name, null);
    if (rows === null) {
      rows = UC.util.clone(UC.seed.get(name));
      if (rows.length) { UC.store.set(P + name, rows); } // never save "empty" just because a page didn't load the seed
    }
    return rows;
  }
  function save(name, rows) { UC.store.set(P + name, rows); return rows; }

  function delay() {
    var f = UC.store.get('dev', {}), L = UC.config.latency;
    var ms = f.latency != null ? f.latency : UC.util.rand(L[0], L[1]);
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (f.offline || w.navigator.onLine === false) { reject({ code: 'offline', message: 'You are offline.' }); }
        else if (f.forceError) { reject({ code: 'forced_error', message: 'Forced error (dev tools).' }); }
        else { resolve(); }
      }, ms);
    });
  }

  function matches(row, o) {
    if (o.where) {
      for (var k in o.where) {
        if (!Object.prototype.hasOwnProperty.call(o.where, k)) { continue; }
        var cond = o.where[k];
        if (typeof cond === 'function' ? !cond(row[k], row) : row[k] !== cond) { return false; }
      }
    }
    if (o.filter && !o.filter(row)) { return false; }
    if (o.q) {
      var q = String(o.q).toLowerCase(), fields = o.fields || Object.keys(row);
      var hit = fields.some(function (f) { return String(row[f] == null ? '' : row[f]).toLowerCase().indexOf(q) > -1; });
      if (!hit) { return false; }
    }
    return true;
  }

  function query(name, o) {
    o = o || {};
    var rows = load(name).filter(function (r) { return matches(r, o); });
    if (o.sort) { rows = UC.util.sortBy(rows, o.sort); }
    var total = rows.length;
    if (o.offset) { rows = rows.slice(o.offset); }
    if (o.limit) { rows = rows.slice(0, o.limit); }
    return { rows: UC.util.clone(rows), total: total };
  }

  UC.api = {
    delay: delay,
    collection: function (name) {
      return {
        list: function (o) { return delay().then(function () { return query(name, o).rows; }); },
        /** Like list() but resolves { rows, total } (for pagination). */
        page: function (o) { return delay().then(function () { return query(name, o); }); },
        count: function (o) { return delay().then(function () { return query(name, o).total; }); },
        get: function (id) {
          return delay().then(function () {
            var r = load(name).filter(function (x) { return x.id === id; })[0];
            if (!r) { throw { code: 'not_found', message: name + ' ' + id + ' not found' }; }
            return UC.util.clone(r);
          });
        },
        create: function (row) {
          return delay().then(function () {
            var rows = load(name), r = Object.assign({ id: UC.util.uid(name.charAt(0)), createdAt: UC.util.isoNow() }, UC.util.clone(row));
            rows.unshift(r); save(name, rows); return UC.util.clone(r);
          });
        },
        update: function (id, patch) {
          return delay().then(function () {
            var rows = load(name), i = rows.findIndex(function (x) { return x.id === id; });
            if (i < 0) { throw { code: 'not_found', message: name + ' ' + id + ' not found' }; }
            rows[i] = Object.assign({}, rows[i], UC.util.clone(patch), { updatedAt: UC.util.isoNow() });
            save(name, rows); return UC.util.clone(rows[i]);
          });
        },
        remove: function (id) {
          return delay().then(function () { save(name, load(name).filter(function (x) { return x.id !== id; })); return true; });
        }
      };
    },
    /** SYNC read for core code (auth, shell, badges). Feature code should use the Promise API above. */
    _all: function (name) { return UC.util.clone(load(name)); },
    _set: function (name, rows) { return save(name, rows); },
    /** Wipe all mock data (keeps language/theme/session) and reload with fresh seed data. */
    reset: function () { UC.store.keys(P).forEach(UC.store.remove); UC.store.remove('seedVersion'); w.location.reload(); }
  };
})(jQuery, window);
