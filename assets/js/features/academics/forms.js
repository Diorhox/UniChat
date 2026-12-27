(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;

    UC.ui.state($root, 'loading');
    UC.api.collection('procedures').list().then(function (procedures) {
      UC.ui.render($root, procedures.map(function (p) {
        return '<details class="card academics-term"><summary><strong>' + esc(p.title) + '</strong></summary>' +
          '<p>' + esc(t('academics.forms.fee') + ': ' + p.fee + ' · ' + t('academics.forms.ready') + ': ' + p.ready) + '</p>' +
          '<ol>' + p.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></details>';
      }).join(''));
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
