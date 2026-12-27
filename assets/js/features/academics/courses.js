(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $root = $('#screen-root');
    var esc = UC.util.esc;

    UC.ui.state($root, 'loading');
    UC.api.collection('courses').list().then(function (courses) {
      if (!courses.length) {
        return UC.ui.state($root, 'empty', { title: UC.i18n.t('academics.courses.empty') });
      }
      UC.ui.render($root, courses.map(function (c) {
        return '<div class="card"><p>' + esc(c.code) + '</p><h2>' + esc(c.name) + '</h2><p>' + esc(c.ects + ' ECTS') + '</p></div>';
      }).join(''));
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
