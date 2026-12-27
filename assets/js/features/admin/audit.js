(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var query = '';
    if (UC.auth.current().role !== 'admin') {
      $('#a-search, [data-action="export"]').remove();
      return UC.ui.state('#a-list', 'empty', { title: t('admin.dashboard.denied') });
    }
    function rows() {
      return UC.audit.list().filter(function (r) {
        return [r.actorName, r.type, r.target, r.details].join(' ').toLowerCase().indexOf(query) > -1;
      });
    }
    function draw() {
      var list = rows();
      if (!list.length) { return UC.ui.state('#a-list', 'empty', { title: t('admin.audit.empty') }); }
      UC.ui.render('#a-list', list.map(function (r) {
        return '<article class="card saved-user"><span class="text-2">' + esc(new Date(r.at).toLocaleString(document.documentElement.lang)) + '</span>' +
          '<strong>' + esc(r.actorName) + '</strong>' + UC.ui.chip(String(r.type).replace(/_/g, ' ')) +
          '<span class="saved-user__who">' + esc([r.target, r.details].filter(Boolean).join(' · ')) + '</span></article>';
      }).join(''));
    }
    function cell(value) {
      var text = String(value || '');
      // Stop spreadsheet programs from running a cell as a formula.
      if (/^[=+\-@]/.test(text)) { text = "'" + text; }
      return '"' + text.replace(/"/g, '""') + '"';
    }
    $('#a-search').attr('placeholder', t('admin.audit.search'));
    $('#page-content')
      .on('input', '#a-search', function () { query = this.value.trim().toLowerCase(); draw(); })
      .on('click', '[data-action="export"]', function () {
        var csv = [['time', 'actor', 'action', 'target', 'details']].concat(rows().map(function (r) {
          return [r.at, r.actorName, r.type, r.target, r.details];
        })).map(function (line) { return line.map(cell).join(','); }).join('\r\n');
        var link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
        link.download = 'audit-log.csv';
        link.click();
        URL.revokeObjectURL(link.href);
      });
    draw();
  });
})(jQuery, window.UC);
