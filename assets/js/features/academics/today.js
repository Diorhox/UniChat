(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    var esc = UC.util.esc;

    var pages = { courses: 'courses', 'my-courses': 'mine', timetable: 'timetable', calendar: 'calendar', 'academic-calendar': 'terms',
      assignments: 'assignments', planner: 'planner', gpa: 'gpa', professors: 'people', resources: 'resources', forms: 'forms', feedback: 'feedback' };

    // only show links the current role is allowed to open
    UC.auth.define('academicsStudentTools', ['student', 'council']);
    UC.auth.define('academicsSchedule', ['student', 'council', 'professor']);
    if (!UC.auth.can('academicsStudentTools')) {
      ['assignments', 'planner', 'gpa'].forEach(function (file) { delete pages[file]; });
    }
    if (!UC.auth.can('academicsSchedule')) {
      ['timetable', 'calendar', 'feedback'].forEach(function (file) { delete pages[file]; });
    }
    UC.auth.define('academicsTeaching', ['professor']);
    if (UC.auth.can('academicsTeaching')) { pages.booking = 'booking'; }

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
      // students see the courses they follow, professors the ones they teach
      var me = UC.auth.current().id;
      var follow = UC.store.get('academics:follow:' + me, ['CS201', 'MAT101', 'CS204']);
      courses = courses.filter(function (c) {
        return UC.auth.can('academicsTeaching') ? c.professorId === me : follow.indexOf(c.id) > -1;
      });
      var bookings = UC.store.get('academics:bookings', []).filter(function (k) { return k.student === me || k.prof === me; });
      function pad(n) { return n < 10 ? '0' + n : String(n); }
      function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
      function plus15(time) {
        var total = Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + 15;
        return pad(Math.floor(total / 60)) + ':' + pad(total % 60);
      }

      var done = UC.store.get('academics:done:' + me, []);
      var ids = courses.map(function (c) { return c.id; });
      assignments = assignments.filter(function (a) { return ids.indexOf(a.courseId) > -1; })
        .concat(UC.store.get('academics:tasks:' + me, []))
        .filter(function (a) { return done.indexOf(a.id) === -1; });

      var rows = [];
      courses.forEach(function (c) {
        c.schedule.forEach(function (s) {
          if (s.day === day) { rows.push({ name: c.name, from: s.from, to: s.to, room: s.room }); }
        });
      });
      var todayDate = isoDate(new Date());
      bookings.forEach(function (k) {
        var time = k.slot.slice(11);
        if (k.slot.slice(0, 10) === todayDate) {
          rows.push({ name: UC.i18n.t('academics.booking.title') + ' · ' + (k.prof === me ? k.studentName : k.profName), from: time, to: plus15(time), room: k.room });
        }
      });
      rows.sort(function (a, b) { return a.from.localeCompare(b.from); });

      var now = new Date().toTimeString().slice(0, 5);
      var next = rows.filter(function (r) { return r.to > now; })[0];
      var hero = next ? '<div class="academics-hero"><h2>' + esc(next.name) + '</h2><p>' + esc(next.from + ' – ' + next.to + ' · ' + next.room) + '</p></div>' : '';

      var classes = rows.map(function (r) { return row(r.from, r.name, r.room); }).join('') ||
        '<p>' + esc(UC.i18n.t('academics.today.empty')) + '</p>';

      var due = assignments.slice().sort(function (a, b) { return a.dueAt.localeCompare(b.dueAt); }).map(function (a) {
        return row(a.dueAt.slice(8, 10) + '.' + a.dueAt.slice(5, 7), a.title, a.courseId || '');
      }).join('');

      UC.ui.render($root, hero + '<div class="academics-grid">' +
        card('academics.timetable.title', classes) + card('academics.assignments.title', due) + '</div>');
    }, function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
