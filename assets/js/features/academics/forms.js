(function ($, UC) {
  'use strict';
  UC.ready(function () {
        $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;

    UC.ui.state($root, 'loading');
    UC.api.collection('procedures').list().then(function (procedures) {
      UC.ui.render($root, procedures.map(function (p) {
        return '<details class="card academics-term"><summary><strong>' + esc(p.title) + '</strong></summary>' +
          '<div class="academics-facts"><div><small>' + esc(t('academics.forms.fee')) + '</small><br>' + esc(p.fee) + '</div>' +
          '<div><small>' + esc(t('academics.forms.ready')) + '</small><br>' + esc(p.ready) + '</div></div>' +
          '<ol class="academics-steps">' + p.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></details>';
      }).join(''));
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
