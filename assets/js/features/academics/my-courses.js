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

    var key = 'academics:follow:' + UC.auth.current().id;

    UC.ui.state($root, 'loading');
    UC.api.collection('courses').list().then(function (courses) {
      var follow = UC.store.get(key, ['CS201', 'MAT101', 'CS204']);
      // professors see the courses they teach, everyone else the ones they follow
      var me = UC.auth.current().id;
      UC.auth.define('academicsTeaching', ['professor']);
      var mine = courses.filter(function (c) {
        return UC.auth.can('academicsTeaching') ? c.professorId === me : follow.indexOf(c.id) > -1;
      });
      var link = '<p><a class="btn btn--secondary" href="courses.html">' + esc(t('academics.mine.browse')) + '</a></p>';

      if (!mine.length) {
        UC.ui.state($root, 'empty', { title: t('academics.mine.empty') });
        return $root.append(link);
      }
      UC.ui.render($root, link + '<div class="academics-grid">' + mine.map(function (c) {
        var days = c.schedule.map(function (s) { return dayName(s.day) + ' ' + s.from; }).join(' · ');
        return '<article class="card academics-color-' + (courses.indexOf(c) % 4) + '"><span class="academics-badge">' + esc(c.code) + '</span>' +
          '<h2><a href="course.html?id=' + esc(c.id) + '">' + esc(c.name) + '</a></h2>' +
          '<div class="academics-facts"><div><small>' + esc(t('academics.course.schedule')) + '</small><br>' + esc(days) + '</div>' +
          '<div><small>ECTS</small><br>' + esc(c.ects) + '</div></div>' +
          '<div class="academics-form">' + ['materials', 'deadlines'].map(function (tab) {
            return '<a class="btn btn--secondary" href="course.html?id=' + esc(c.id) + '&amp;tab=' + tab + '">' + esc(t('academics.course.' + tab)) + '</a>';
          }).join('') + '</div></article>';
      }).join('') + '</div>');
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
