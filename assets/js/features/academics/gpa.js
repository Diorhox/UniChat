(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var key = 'academics:gpa:' + UC.auth.current().id;

    UC.ui.state($root, 'loading');
    UC.api.collection('courses').list().then(function (courses) {
      var rows = UC.store.get(key, courses.map(function (c) { return { name: c.name, ects: c.ects, grade: '' }; }));

      // ECTS must stay a whole number from 1 to 30
      function validEcts(value) { return Math.min(30, Math.max(1, Math.round(Number(value)) || 6)); }
      rows.forEach(function (r) { r.ects = validEcts(r.ects); });

      function result() {
        var passed = rows.filter(function (r) { return r.grade > 5; });
        var ects = passed.reduce(function (sum, r) { return sum + Number(r.ects); }, 0);
        var points = passed.reduce(function (sum, r) { return sum + r.grade * r.ects; }, 0);
        $('#gpa-result').html('<small>' + esc(t('academics.gpa.average')) + '</small>' +
          '<strong class="academics-average">' + (ects ? (points / ects).toFixed(2) : '—') + '</strong><small>ECTS: ' + ects + '</small>');
      }

      function draw() {
        var list = rows.map(function (r, i) {
          var options = ['', 5, 6, 7, 8, 9, 10].map(function (g) {
            return '<option value="' + g + '"' + (String(g) === String(r.grade) ? ' selected' : '') + '>' + (g || '—') + '</option>';
          }).join('');
          return '<div class="academics-gpa" data-index="' + i + '">' +
            '<input class="input" data-field="name" aria-label="' + esc(t('academics.gpa.course')) + '" value="' + esc(r.name) + '">' +
            '<input class="input" type="number" min="1" max="30" data-field="ects" aria-label="ECTS" value="' + esc(r.ects) + '">' +
            '<select class="input" data-field="grade" aria-label="' + esc(t('academics.gpa.grade')) + '">' + options + '</select>' +
            '<button type="button" class="btn btn--secondary" data-action="remove" aria-label="' + esc(t('academics.gpa.remove')) + '">✕</button></div>';
        }).join('');

        UC.ui.render($root, '<div class="card"><p id="gpa-result" aria-live="polite"></p></div>' + list +
          '<p><button type="button" class="btn btn--tonal" data-action="add">' + esc(t('academics.gpa.add')) + '</button></p>');
        result();
      }

      $('#page-content').on('change', '[data-field]', function () {
        var i = $(this).closest('[data-index]').data('index');
        var field = $(this).data('field');
        if (field === 'ects') { this.value = validEcts(this.value); }
        rows[i][field] = this.value;
        UC.store.set(key, rows);
        result();
      });

      $('#page-content').on('click', '[data-action="add"]', function () {
        rows.push({ name: '', ects: 6, grade: '' });
        UC.store.set(key, rows);
        draw();
      });

      $('#page-content').on('click', '[data-action="remove"]', function () {
        rows.splice($(this).closest('[data-index]').data('index'), 1);
        UC.store.set(key, rows);
        draw();
      });

      draw();
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
