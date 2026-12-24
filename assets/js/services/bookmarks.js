/* UniChat services · bookmarks.js · OWNER: Dev 3 (starter version by Dev 1)
   One bookmarks store for every module: UC.bookmarks.toggle({type:'announcement', id:'a_1'}) → true if now saved.
   .has(item) · .list(type?) · types: announcement | post | resource | listing | opportunity | question */
(function ($, w) {
  'use strict';
  var UC = w.UC, KEY = 'bookmarks';
  function uid() { var u = UC.auth.current(); return u ? u.id : 'anon'; }
  function all() { return UC.store.get(KEY, {})[uid()] || []; }
  function save(list) { UC.store.update(KEY, function (o) { o[uid()] = list; return o; }, {}); $(document).trigger('uc:bookmarks'); }
  UC.bookmarks = {
    has: function (i) { return all().some(function (b) { return b.type === i.type && b.id === i.id; }); },
    toggle: function (i) {
      var list = all(), idx = list.findIndex(function (b) { return b.type === i.type && b.id === i.id; });
      if (idx > -1) { list.splice(idx, 1); save(list); return false; }
      list.unshift({ type: i.type, id: i.id, at: UC.util.isoNow() }); save(list); return true;
    },
    list: function (type) { return all().filter(function (b) { return !type || b.type === type; }); }
  };
})(jQuery, window);
