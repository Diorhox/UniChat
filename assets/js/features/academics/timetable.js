(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    var events = [];

    // Monday of this week; on weekends, of next week
    function dateFor(index, time) {
      var d = new Date();
      var day = d.getDay();
      var shift = day === 0 ? 1 : day === 6 ? 2 : 1 - day;
      var parts = time.split(':');
      d.setDate(d.getDate() + shift + index);
      d.setHours(+parts[0], +parts[1], 0, 0);
      return d;
    }

    UC.ui.state($root, 'loading');
    UC.api.collection('courses').list().then(function (courses) {
      // a professor sees only the courses they teach
      var me = UC.auth.current().id;
      UC.auth.define('academicsTeaching', ['professor']);
      if (UC.auth.can('academicsTeaching')) {
        courses = courses.filter(function (c) { return c.professorId === me; });
      }

      var columns = days.map(function (day, i) {
        var rows = [];
        courses.forEach(function (c) {
          c.schedule.forEach(function (s) {
            if (s.day === day) { rows.push({ name: c.name, from: s.from, to: s.to, room: s.room, color: courses.indexOf(c) % 4 }); }
          });
        });
        rows.sort(function (a, b) { return a.from.localeCompare(b.from); });
        rows.forEach(function (r) {
          events.push({ title: r.name, start: dateFor(i, r.from), end: dateFor(i, r.to), location: r.room });
        });
        return '<section><h2>' + esc(t('academics.timetable.' + day.toLowerCase())) + '</h2>' + rows.map(function (r) {
          return '<div class="card academics-slot academics-color-' + r.color + '"><strong>' + esc(r.name) + '</strong><p>' + esc(r.from + ' – ' + r.to + ' · ' + r.room) + '</p></div>';
        }).join('') + '</section>';
      }).join('');

      UC.ui.render($root, '<button type="button" class="btn btn--secondary" data-action="export">' + esc(t('academics.timetable.export')) + '</button><div class="academics-week">' + columns + '</div>');
    }).catch(function () { UC.ui.state($root, 'error'); });

    $('#page-content').on('click', '[data-action="export"]', function () {
      UC.ics.download(events, 'timetable.ics');
    });
  });
})(jQuery, window.UC);
