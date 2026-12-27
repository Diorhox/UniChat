(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var userKey = UC.auth.current().id;
    var tasksKey = 'academics:tasks:' + userKey;
    var doneKey = 'academics:done:' + userKey;

    UC.ui.state($root, 'loading');
    UC.api.collection('assignments').list().then(function (assignments) {
      // red: under 24 h or overdue, amber: under 3 days, blue: this week, gray: later
      function urgency(dueAt) {
        var days = (new Date(dueAt).getTime() - Date.now()) / 86400000;
        return days < 1 ? 'red' : days < 3 ? 'amber' : days < 7 ? 'blue' : 'gray';
      }

      var tab = UC.util.qs.get('tab', 'upcoming');
      var follow = UC.store.get('academics:follow:' + userKey, ['CS201', 'MAT101', 'CS204']);
      var followed = assignments.filter(function (a) { return follow.indexOf(a.courseId) > -1; });

      function groupOf(a, done) {
        if (done.indexOf(a.id) > -1) { return 'completed'; }
        return new Date(a.dueAt).getTime() < Date.now() ? 'overdue' : 'upcoming';
      }

      function draw() {
        var done = UC.store.get(doneKey, []);
        var all = followed.concat(UC.store.get(tasksKey, []));
        all.sort(function (a, b) { return a.dueAt.localeCompare(b.dueAt); });

        var tabs = ['upcoming', 'overdue', 'completed'].map(function (name) {
          var count = all.filter(function (a) { return groupOf(a, done) === name; }).length;
          return '<button type="button" class="btn ' + (name === tab ? 'btn--tonal' : 'btn--secondary') + '" data-tab="' + name + '" aria-pressed="' + (name === tab) + '">' +
            esc(t('academics.assignments.' + name)) + ' (' + count + ')</button>';
        }).join('');

        var list = all.filter(function (a) { return groupOf(a, done) === tab; }).map(function (a) {
          var checked = done.indexOf(a.id) > -1;
          // only the student's own tasks can be deleted, not course assignments
          var remove = a.id.indexOf('task_') === 0 ? '<button type="button" class="btn btn--secondary" data-action="remove" data-id="' + esc(a.id) + '" aria-label="' +
            esc(t('academics.assignments.remove') + ': ' + a.title) + '">✕</button>' : '';
          return '<div class="card academics-task"><label><input type="checkbox" data-id="' + esc(a.id) + '"' + (checked ? ' checked' : '') + '> ' +
            '<span' + (checked ? ' class="academics-done"' : '') + '>' + esc(a.title) + '</span></label>' +
            (a.courseId ? '<small>' + esc(a.courseId) + '</small>' : '') +
            '<small class="academics-due academics-due--' + urgency(a.dueAt) + '">' + esc(a.dueAt.replace('T', ' ')) + '</small>' + remove + '</div>';
        }).join('') || '<p>' + esc(t('academics.assignments.empty')) + '</p>';

        // share of finished assignments for each followed course
        var progress = follow.map(function (courseId) {
          var items = followed.filter(function (a) { return a.courseId === courseId; });
          if (!items.length) { return ''; }
          var finished = items.filter(function (a) { return done.indexOf(a.id) > -1; }).length;
          var percent = Math.round(finished / items.length * 100);
          return '<p><label>' + esc(courseId + ' · ' + percent + '%') + '<progress max="100" value="' + percent + '"></progress></label></p>';
        }).join('');

        UC.ui.render($root,
          '<form id="task-form" class="academics-form">' +
          '<input class="input" name="title" required aria-label="' + esc(t('academics.assignments.task')) + '" placeholder="' + esc(t('academics.assignments.task')) + '">' +
          '<input class="input" name="dueAt" type="datetime-local" required aria-label="' + esc(t('academics.assignments.due')) + '">' +
          '<button type="submit" class="btn btn--secondary">' + esc(t('academics.assignments.add')) + '</button></form>' +
          '<div class="academics-form">' + tabs + '</div>' + list +
          (progress ? '<div class="card academics-progress"><h2>' + esc(t('academics.assignments.progress')) + '</h2>' + progress + '</div>' : ''));
      }

      $('#page-content').on('change', '[type="checkbox"]', function () {
        var id = $(this).attr('data-id');
        var checked = this.checked;
        UC.store.update(doneKey, function (ids) {
          return checked ? ids.concat(id) : ids.filter(function (x) { return x !== id; });
        }, []);
        draw();
      });

      $('#page-content').on('click', '[data-tab]', function () {
        tab = $(this).attr('data-tab');
        UC.util.qs.set({ tab: tab });
        draw();
      });

      $('#page-content').on('click', '[data-action="remove"]', function () {
        var id = $(this).attr('data-id');
        UC.store.update(tasksKey, function (list) { return list.filter(function (x) { return x.id !== id; }); }, []);
        draw();
      });

      $('#page-content').on('submit', '#task-form', function (e) {
        e.preventDefault();
        var task = { id: 'task_' + Date.now(), title: this.elements.title.value.trim(), dueAt: this.elements.dueAt.value };
        if (!task.title) { return; }
        UC.store.update(tasksKey, function (list) { return list.concat(task); }, []);
        draw();
      });

      draw();
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
