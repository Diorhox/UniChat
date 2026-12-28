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

    var all = [];
    var profs = {};
    var key = 'academics:follow:' + UC.auth.current().id;
    var viewKey = 'academics:view';

    function draw() {
      var view = UC.store.get(viewKey, 'grid');
      $('#course-list').attr('class', view === 'list' ? 'academics-list' : 'academics-grid');
      $('[data-view]').each(function () { $(this).attr('aria-pressed', $(this).attr('data-view') === view); });
      var q = UC.util.qs.get('q', '').toLowerCase();
      var follow = UC.store.get(key, ['CS201', 'MAT101', 'CS204']);
      var list = all.filter(function (c) { return (c.code + ' ' + c.name).toLowerCase().indexOf(q) > -1; });

      $('#course-list').html(list.map(function (c) {
        var on = follow.indexOf(c.id) > -1;
        var prof = profs[c.professorId] || '';
        var days = c.schedule.map(function (x) { return dayName(x.day); }).join(' · ');
        return '<article class="card academics-course"><p class="academics-course__top"><span class="academics-badge">' + esc(c.code) + '</span>' +
          '<button type="button" class="btn ' + (on ? 'btn--tonal' : 'btn--secondary') + '" data-action="follow" data-id="' + esc(c.id) + '" aria-pressed="' + on + '">' +
          esc(t(on ? 'academics.courses.following' : 'academics.courses.follow')) + '</button></p>' +
          '<h2><a href="course.html?id=' + esc(c.id) + '">' + esc(c.name) + '</a></h2><p>' + esc(prof) + '</p>' +
          '<p><small>' + esc(days + ' · ' + c.schedule[0].room + ' · ' + c.ects + ' ECTS') + '</small></p></article>';
      }).join('') || '<p>' + esc(t('academics.courses.empty')) + '</p>');
    }

    UC.ui.state($root, 'loading');
    $.when(UC.api.collection('courses').list(), UC.api.collection('users').list()).then(function (courses, users) {
      all = courses;
      users.forEach(function (u) { profs[u.id] = u.name; });
      UC.ui.render($root, '<input type="search" class="input" id="course-search" aria-label="' + esc(t('academics.courses.search')) + '" placeholder="' + esc(t('academics.courses.search')) + '" value="' + esc(UC.util.qs.get('q', '')) + '"><div class="academics-form">' +
        '<button type="button" class="btn btn--secondary" data-view="grid">' + esc(t('academics.courses.grid')) + '</button>' +
        '<button type="button" class="btn btn--secondary" data-view="list">' + esc(t('academics.courses.list')) + '</button></div>' +
        '<div id="course-list"></div>');
      draw();
    }, function () { UC.ui.state($root, 'error'); });

    $('#page-content').on('input', '#course-search', function () {
      UC.util.qs.set({ q: this.value });
      draw();
    });

    $('#page-content').on('click', '[data-view]', function () {
      UC.store.set(viewKey, $(this).attr('data-view'));
      draw();
    });

    $('#page-content').on('click', '[data-action="follow"]', function () {
      var id = $(this).attr('data-id');
      UC.store.update(key, function (ids) {
        return ids.indexOf(id) > -1 ? ids.filter(function (x) { return x !== id; }) : ids.concat(id);
      }, ['CS201', 'MAT101', 'CS204']);
      draw();
      $('[data-action="follow"][data-id="' + id + '"]').trigger('focus');
    });
  });
})(jQuery, window.UC);
