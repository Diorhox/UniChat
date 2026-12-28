(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var me = UC.auth.current().id;
    // answers are stored without the author; only "which courses I rated" is kept per user
    var answersKey = 'academics:feedback:answers';
    var doneKey = 'academics:feedback:' + me;

    UC.auth.define('academicsTeaching', ['professor']);
    var teaching = UC.auth.can('academicsTeaching');

    function text(name) { return esc(t('academics.feedback.' + name)); }

    function rated() {
      var list = UC.store.get(doneKey, []);
      return Array.isArray(list) ? list : [];
    }

    UC.ui.state($root, 'loading');
    UC.api.collection('courses').list().then(function (courses) {
      // professor: averages per course, only from 5 responses so nobody can be identified
      function results() {
        var answers = UC.store.get(answersKey, []);
        UC.ui.render($root, courses.filter(function (c) { return c.professorId === me; }).map(function (c) {
          var list = answers.filter(function (a) { return a.courseId === c.id; });
          var body = list.length < 5 ? '<p>' + text('need') + '</p>' : [1, 2, 3, 4, 5].map(function (q) {
            var sum = list.reduce(function (total, a) { return total + a.scores[q - 1]; }, 0);
            return '<div class="academics-row"><span>' + text('q' + q) + '</span><strong>' + (sum / list.length).toFixed(1) + '</strong></div>';
          }).join('') + list.map(function (a) {
            return [a.well, a.improve].filter(Boolean).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
          }).join('');
          return '<div class="card academics-term"><h2>' + esc(c.name) + '</h2><p>' + text('responses') + ': ' + list.length + '</p>' + body + '</div>';
        }).join(''));
      }

      function form() {
        var follow = UC.store.get('academics:follow:' + me, ['CS201', 'MAT101', 'CS204']);
        var open = courses.filter(function (c) { return follow.indexOf(c.id) > -1 && rated().indexOf(c.id) === -1; });
        if (!open.length) {
          return UC.ui.render($root, '<div class="card"><p>' + text('all') + '</p></div>');
        }
        var questions = [1, 2, 3, 4, 5].map(function (q) {
          return '<fieldset class="academics-form"><legend>' + text('q' + q) + '</legend>' + [1, 2, 3, 4, 5].map(function (n) {
            return '<label><input type="radio" name="q' + q + '" value="' + n + '" required> ' + n + '</label>';
          }).join('') + '</fieldset>';
        }).join('');
        var options = open.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('');

        UC.ui.render($root, '<form id="feedback-form" class="card">' +
          '<p><label>' + text('course') + ' <select class="input" name="course">' + options + '</select></label></p>' + questions +
          '<p><label>' + text('well') + '<textarea class="input" name="well"></textarea></label></p>' +
          '<p><label>' + text('improve') + '<textarea class="input" name="improve"></textarea></label></p>' +
          '<button type="submit" class="btn btn--secondary">' + text('submit') + '</button></form>');
      }

      $root.on('submit', '#feedback-form', function (e) {
        e.preventDefault();
        var fields = this.elements;
        var answer = { courseId: fields.course.value, well: fields.well.value.trim(), improve: fields.improve.value.trim(),
          scores: [1, 2, 3, 4, 5].map(function (q) { return Number(fields['q' + q].value); }) };
        UC.store.update(answersKey, function (list) { return list.concat(answer); }, []);
        UC.store.set(doneKey, rated().concat(answer.courseId));
        UC.ui.toast(t('academics.feedback.thanks'));
        form();
      });

      if (teaching) { results(); } else { form(); }
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
