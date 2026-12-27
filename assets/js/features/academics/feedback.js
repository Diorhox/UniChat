(function ($, UC) {
  'use strict';
  UC.ready(function () {
        $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    // only a "submitted" flag is kept, never the answers together with the author
    var key = 'academics:feedback:' + UC.auth.current().id;

    function text(name) { return esc(t('academics.feedback.' + name)); }

    function draw() {
      if (UC.store.get(key, false)) {
        return UC.ui.render($root, '<div class="card"><p>' + text('thanks') + '</p></div>');
      }
      var questions = [1, 2, 3, 4, 5].map(function (q) {
        return '<fieldset class="academics-form"><legend>' + text('q' + q) + '</legend>' + [1, 2, 3, 4, 5].map(function (n) {
          return '<label><input type="radio" name="q' + q + '" value="' + n + '" required> ' + n + '</label>';
        }).join('') + '</fieldset>';
      }).join('');

      UC.ui.render($root, '<form id="feedback-form" class="card">' + questions +
        '<p><label>' + text('well') + '<textarea class="input" name="well"></textarea></label></p>' +
        '<p><label>' + text('improve') + '<textarea class="input" name="improve"></textarea></label></p>' +
        '<button type="submit" class="btn btn--secondary">' + text('submit') + '</button></form>');
    }

    $root.on('submit', '#feedback-form', function (e) {
      e.preventDefault();
      UC.store.set(key, true);
      draw();
    });

    draw();
  });
})(jQuery, window.UC);
