(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var key = 'academics:follow:' + UC.auth.current().id;

    UC.ui.state($root, 'loading');
    UC.api.collection('courses').list().then(function (courses) {
      var follow = UC.store.get(key, []);
      var mine = courses.filter(function (c) { return follow.indexOf(c.id) > -1; });
      var link = '<p><a class="btn btn--secondary" href="courses.html">' + esc(t('academics.mine.browse')) + '</a></p>';

      if (!mine.length) {
        UC.ui.state($root, 'empty', { title: t('academics.mine.empty') });
        return $root.append(link);
      }
      UC.ui.render($root, link + '<div class="academics-grid">' + mine.map(function (c) {
        var times = c.schedule.map(function (s) { return '<li>' + esc(s.day + ' ' + s.from + ' · ' + s.room) + '</li>'; }).join('');
        return '<div class="card"><p>' + esc(c.code) + '</p>'<h2><a href="course.html?id=' + esc(c.id) + '">' + esc(c.name) + '</a></h2><ul>'<ul>' + times + '</ul></div>';
      }).join('') + '</div>');
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
