(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    function dayName(day) {
      var order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      return t('academics.calendar.weekdays').split(',')[order.indexOf(day)];
    }

    var id = UC.util.qs.get('id', 'CS201');
    var tab = UC.util.qs.get('tab', 'overview');

    function card(title, body) {
      return '<div class="card"><h2>' + esc(title) + '</h2>' + body + '</div>';
    }

    function rows(list, text) {
      return list.map(function (x) { return '<div class="academics-row"><span>' + esc(text(x)) + '</span></div>'; }).join('') ||
        '<p>' + esc(t('academics.course.none')) + '</p>';
    }

    UC.ui.state($root, 'loading');
    $.when(UC.api.collection('courses').list(), UC.api.collection('users').list(),
      UC.api.collection('resources').list(), UC.api.collection('assignments').list()).then(function (courses, users, resources, assignments) {
      var c = courses.filter(function (x) { return x.id === id; })[0];
      if (!c) { return UC.ui.state($root, 'empty', { title: t('academics.course.missing') }); }
      var prof = users.filter(function (u) { return u.id === c.professorId; })[0];

      function content() {
        if (tab === 'materials') {
          var uploads = UC.store.get('academics:uploads:' + UC.auth.current().id, []);
          var files = uploads.concat(resources).filter(function (r) { return r.courseId === c.id; });
          return card(t('academics.course.materials'), rows(files, function (r) { return r.title + ' · ' + r.file; }));
        }
        if (tab === 'deadlines') {
          var due = assignments.filter(function (a) { return a.courseId === c.id; });
          return card(t('academics.course.deadlines'), rows(due, function (a) { return a.title + ' · ' + a.dueAt.replace('T', ' '); }));
        }
        var times = c.schedule.map(function (s) {
          return '<li>' + esc(dayName(s.day) + ' ' + s.from + ' – ' + s.to + ' · ' + s.room) + '</li>';
        }).join('');
        return '<div class="academics-grid">' +
          card(t('academics.course.professor'), '<p>' + esc(prof ? prof.name : '—') + '</p>' +
            (prof ? '<a class="btn btn--tonal" href="booking.html?prof=' + esc(prof.id) + '">' + esc(t('academics.people.book')) + '</a>' : '')) +
          card(t('academics.course.schedule'), '<ul>' + times + '</ul>') + '</div>';
      }

      function draw() {
        var tabs = ['overview', 'materials', 'deadlines'].map(function (name) {
          return '<button type="button" class="btn ' + (name === tab ? 'btn--tonal' : 'btn--secondary') + '" data-tab="' + name + '" aria-pressed="' + (name === tab) + '">' +
            esc(t('academics.course.' + name)) + '</button>';
        }).join('');
        UC.ui.render($root,
          '<div class="academics-banner">' + esc(c.code) + '</div>' +
          '<div class="card"><h2>' + esc(c.name) + '</h2><p>' + esc((prof ? prof.name : '—') + ' · ' + c.ects + ' ECTS') + '</p></div>' +
          '<div class="academics-form">' + tabs + '</div>' + content());
      }

      $root.on('click', '[data-tab]', function () {
        tab = $(this).attr('data-tab');
        UC.util.qs.set({ tab: tab });
        draw();
      });

      draw();
    }, function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
