(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;

    // only students have the Assignments page
    UC.auth.define('academicsStudentTools', ['student', 'council']);
    var canAdd = UC.auth.can('academicsStudentTools');
    var tasksKey = 'academics:tasks:' + UC.auth.current().id;
    var all = [];

    UC.ui.state($root, 'loading');
    UC.api.collection('procedures').list().then(function (procedures) {
      all = procedures;
      UC.ui.render($root, procedures.map(function (p) {
        return '<details class="card academics-term"><summary><strong>' + esc(p.title) + '</strong></summary>' +
          '<div class="academics-facts"><div><small>' + esc(t('academics.forms.fee')) + '</small><br>' + esc(p.fee) + '</div>' +
          '<div><small>' + esc(t('academics.forms.ready')) + '</small><br>' + esc(p.ready) + '</div></div>' +
          '<ol class="academics-steps">' + p.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
          (canAdd ? '<button type="button" class="btn btn--secondary" data-todo="' + esc(p.id) + '">' + esc(t('academics.forms.todo')) + '</button>' : '') + '</details>';
      }).join(''));
    }).catch(function () { UC.ui.state($root, 'error'); });

    $root.on('click', '[data-todo]', function () {
      var id = $(this).attr('data-todo');
      var p = all.filter(function (x) { return x.id === id; })[0];
      var due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16);
      UC.store.update(tasksKey, function (list) {
        return list.concat({ id: 'task_' + Date.now(), title: p.title, dueAt: due });
      }, []);
      UC.ui.toast(t('academics.forms.added'));
    });
  });
})(jQuery, window.UC);
