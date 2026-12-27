(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    // ?month=2027-01 keeps the month after a refresh; default is the current month
    var saved = /^(\d{4})-(\d{2})$/.exec(UC.util.qs.get('month', ''));
    var now = new Date();
    var month = saved ? new Date(Number(saved[1]), saved[2] - 1, 1) : new Date(now.getFullYear(), now.getMonth(), 1);

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    UC.ui.state($root, 'loading');
    UC.api.collection('exams').list().then(function (exams) {
      function draw() {
        var year = month.getFullYear();
        var m = month.getMonth();
        var total = new Date(year, m + 1, 0).getDate();
        var blanks = (month.getDay() + 6) % 7;
        // Chrome has no Albanian date names, so they come from the translations
        var weekdays = t('academics.calendar.weekdays').split(',');
        var months = t('academics.calendar.months').split(',');
        var cells = '';
        var i;
        for (i = 0; i < 7; i += 1) { cells += '<strong>' + weekdays[i] + '</strong>'; }
        for (i = 0; i < blanks; i += 1) { cells += '<div></div>'; }
        for (i = 1; i <= total; i += 1) {
          var date = year + '-' + pad(m + 1) + '-' + pad(i);
          var found = exams.filter(function (x) { return x.date === date; });
          cells += '<div class="card academics-day"><strong>' + i + '</strong>' + found.map(function (x) {
            return '<p class="academics-event">' + esc(x.title) + '</p>';
          }).join('') + '</div>';
        }
        var label = months[m] + ' ' + year;
        UC.ui.render($root,
          '<p><button type="button" class="btn btn--secondary" data-step="-1" aria-label="' + esc(t('academics.calendar.previous')) + '">‹</button> <strong>' + esc(label) + '</strong> ' +
          '<button type="button" class="btn btn--secondary" data-step="1" aria-label="' + esc(t('academics.calendar.next')) + '">›</button></p>' +
          '<div class="academics-scroll"><div class="academics-month">' + cells + '</div></div>');
      }

      $root.on('click', '[data-step]', function () {
        month = new Date(month.getFullYear(), month.getMonth() + Number($(this).attr('data-step')), 1);
        UC.util.qs.set({ month: month.getFullYear() + '-' + pad(month.getMonth() + 1) });
        draw();
      });

      draw();
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
