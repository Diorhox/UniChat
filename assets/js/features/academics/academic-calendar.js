(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $root = $('#screen-root');
    var esc = UC.util.esc;

    UC.ui.state($root, 'loading');
    UC.api.collection('terms').list().then(function (terms) {
      terms.sort(function (a, b) { return a.date.localeCompare(b.date); });
      UC.ui.render($root, terms.map(function (x) {
        return '<div class="card academics-term"><strong>' + esc(x.name) + '</strong><p>' + esc(x.date + (x.end ? ' – ' + x.end : '')) + '</p></div>';
      }).join(''));
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
