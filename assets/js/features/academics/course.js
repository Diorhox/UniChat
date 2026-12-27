(function ($, UC) {
  'use strict';
  UC.ready(function () {
        $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var id = UC.util.qs.get('id', 'CS201');

    UC.ui.state($root, 'loading');
    $.when(UC.api.collection('courses').list(), UC.api.collection('users').list()).then(function (courses, users) {
      var c = courses.filter(function (x) { return x.id === id; })[0];
      if (!c) { return UC.ui.state($root, 'empty', { title: t('academics.course.missing') }); }
      var prof = users.filter(function (u) { return u.id === c.professorId; })[0];
      var times = c.schedule.map(function (s) {
        return '<li>' + esc(s.day + ' ' + s.from + ' – ' + s.to + ' · ' + s.room) + '</li>';
      }).join('');

      UC.ui.render($root,
        '<div class="academics-banner">' + esc(c.code) + '</div>' +
        '<div class="card"><h2>' + esc(c.name) + '</h2><p>' + esc((prof ? prof.name : '—') + ' · ' + c.ects + ' ECTS') + '</p></div>' +
        '<div class="academics-grid">' +
        '<div class="card"><h2>' + esc(t('academics.course.professor')) + '</h2><p>' + esc(prof ? prof.name : '—') + '</p>' +
        (prof ? '<a class="btn btn--tonal" href="booking.html?prof=' + esc(prof.id) + '">' + esc(t('academics.people.book')) + '</a>' : '') + '</div>' +
        '<div class="card"><h2>' + esc(t('academics.course.schedule')) + '</h2><ul>' + times + '</ul></div>' +
        '</div>');
    }, function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
