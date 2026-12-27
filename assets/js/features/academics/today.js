(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    var esc = UC.util.esc;

    var pages = { courses: 'courses', 'my-courses': 'mine', timetable: 'timetable', calendar: 'calendar', 'academic-calendar': 'terms',
      assignments: 'assignments', planner: 'planner', gpa: 'gpa', professors: 'people', resources: 'resources', forms: 'forms', feedback: 'feedback' };

    // these pages have data-roles="student", so other roles must not see the links
    UC.auth.define('academicsStudentTools', ['student']);
    if (!UC.auth.can('academicsStudentTools')) {
      ['assignments', 'planner', 'gpa', 'feedback'].forEach(function (file) { delete pages[file]; });
    }

    $root.before('<nav class="academics-form" aria-label="Academics">' + Object.keys(pages).map(function (file) {
      return '<a class="btn btn--secondary" href="' + file + '.html">' + esc(UC.i18n.t('academics.' + pages[file] + '.title')) + '</a>';
    }).join('') + '</nav>');

    function card(title, body) {
      return '<div class="card"><h2>' + esc(UC.i18n.t(title)) + '</h2>' + body + '</div>';
    }

    function row(left, main, sub) {
      return '<div class="academics-row"><strong>' + esc(left) + '</strong><span>' + esc(main) + '<br><small>' + esc(sub) + '</small></span></div>';
    }

    UC.ui.state($root, 'loading');
    $.when(UC.api.collection('courses').list(), UC.api.collection('assignments').list()).then(function (courses, assignments) {
      // a professor sees only the courses they teach and their assignments
      var me = UC.auth.current().id;
      UC.auth.define('academicsTeaching', ['professor']);
      if (UC.auth.can('academicsTeaching')) {
        courses = courses.filter(function (c) { return c.professorId === me; });
        var ids = courses.map(function (c) { return c.id; });
        assignments = assignments.filter(function (a) { return ids.indexOf(a.courseId) > -1; });
      }

      var rows = [];
      courses.forEach(function (c) {
        c.schedule.forEach(function (s) {
          if (s.day === day) { rows.push({ name: c.name, from: s.from, to: s.to, room: s.room }); }
        });
      });
      rows.sort(function (a, b) { return a.from.localeCompare(b.from); });

      var now = new Date().toTimeString().slice(0, 5);
      var next = rows.filter(function (r) { return r.to > now; })[0];
      var hero = next ? '<div class="academics-hero"><h2>' + esc(next.name) + '</h2><p>' + esc(next.from + ' – ' + next.to + ' · ' + next.room) + '</p></div>' : '';

      var classes = rows.map(function (r) { return row(r.from, r.name, r.room); }).join('') ||
        '<p>' + esc(UC.i18n.t('academics.today.empty')) + '</p>';

      var due = assignments.slice().sort(function (a, b) { return a.dueAt.localeCompare(b.dueAt); }).map(function (a) {
        return row(a.dueAt.slice(8, 10) + '.' + a.dueAt.slice(5, 7), a.title, a.courseId);
      }).join('');

      UC.ui.render($root, hero + '<div class="academics-grid">' +
        card('academics.timetable.title', classes) + card('academics.assignments.title', due) + '</div>');
    }, function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
