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
      // students see the courses they follow, professors the ones they teach
      var me = UC.auth.current().id;
      UC.auth.define('academicsTeaching', ['professor']);
      var follow = UC.store.get('academics:follow:' + me, ['CS201', 'MAT101', 'CS204']);
      courses = courses.filter(function (c) {
        return UC.auth.can('academicsTeaching') ? c.professorId === me : follow.indexOf(c.id) > -1;
      });
      var bookings = UC.store.get('academics:bookings:' + me, []);
      function pad(n) { return n < 10 ? '0' + n : String(n); }
      function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
      function plus15(time) {
        var total = Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + 15;
        return pad(Math.floor(total / 60)) + ':' + pad(total % 60);
      }

      var columns = days.map(function (day, i) {
        var rows = [];
        courses.forEach(function (c) {
          c.schedule.forEach(function (s) {
            if (s.day === day) { rows.push({ name: c.name, from: s.from, to: s.to, room: s.room, color: courses.indexOf(c) % 4 }); }
          });
        });
        // booked office hours of this week
        var date = isoDate(dateFor(i, '00:00'));
        bookings.forEach(function (k) {
          var time = k.slot.slice(11);
          if (k.slot.slice(0, 10) === date) {
            rows.push({ name: t('academics.booking.title') + ' · ' + k.name, from: time, to: plus15(time), room: 'B-214', color: 3 });
          }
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
