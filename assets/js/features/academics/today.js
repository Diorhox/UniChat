(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $root = $('#screen-root');
    var day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    var esc = UC.util.esc;

    var pages = { courses: 'courses', 'my-courses': 'mine', timetable: 'timetable', calendar: 'calendar', 'academic-calendar': 'terms',
      assignments: 'assignments', planner: 'planner', gpa: 'gpa', professors: 'people', resources: 'resources', forms: 'forms', feedback: 'feedback' };

    $root.before('<nav class="academics-form" aria-label="Academics">' + Object.keys(pages).map(function (file) {
      return '<a class="btn btn--secondary" href="' + file + '.html">' + esc(UC.i18n.t('academics.' + pages[file] + '.title')) + '</a>';
    }).join('') + '</nav>');

    UC.ui.state($root, 'loading');
    UC.api.collection('courses').list().then(function (courses) {
      var rows = [];
      courses.forEach(function (c) {
        c.schedule.forEach(function (s) {
          if (s.day === day) { rows.push({ name: c.name, from: s.from, to: s.to, room: s.room }); }
        });
      });
      rows.sort(function (a, b) { return a.from.localeCompare(b.from); });
      if (!rows.length) {
        return UC.ui.state($root, 'empty', { title: UC.i18n.t('academics.today.empty') });
      }
      UC.ui.render($root, rows.map(function (r) {
        return '<div class="card"><h2>' + esc(r.name) + '</h2><p>' + esc(r.from + ' – ' + r.to + ' · ' + r.room) + '</p></div>';
      }).join(''));
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
