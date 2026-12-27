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

    var view = UC.util.qs.get('view', 'month');
    var remindersKey = 'academics:reminders:' + UC.auth.current().id;

    function button(attrs, label, on) {
      return '<button type="button" class="btn ' + (on ? 'btn--tonal' : 'btn--secondary') + '" ' + attrs + '>' + esc(label) + '</button> ';
    }

    UC.ui.state($root, 'loading');
    UC.api.collection('exams').list().then(function (exams) {
      function draw() {
        var events = exams.concat(UC.store.get(remindersKey, []));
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
          var found = events.filter(function (x) { return x.date === date; });
          cells += '<div class="card academics-day"><strong>' + i + '</strong>' + found.map(function (x) {
            return '<p class="academics-event">' + esc(x.title) + '</p>';
          }).join('') + '</div>';
        }
        var label = months[m] + ' ' + year;
        var prefix = year + '-' + pad(m + 1);
        var agenda = events.filter(function (x) { return x.date.indexOf(prefix) === 0; })
          .sort(function (a, b) { return a.date.localeCompare(b.date); })
          .map(function (x) {
            // only own reminders can be deleted
            var remove = x.id.indexOf('rem_') === 0 ? button('data-remove="' + esc(x.id) + '" aria-label="' + esc(t('academics.calendar.remove') + ': ' + x.title) + '"', '✕') : '';
            return '<div class="academics-row"><strong>' + esc(x.date.slice(8) + '.' + x.date.slice(5, 7)) + '</strong><span>' + esc(x.title) + '</span>' + remove + '</div>';
          }).join('') || '<p>' + esc(t('academics.calendar.none')) + '</p>';
        UC.ui.render($root,
          '<p><button type="button" class="btn btn--secondary" data-step="-1" aria-label="' + esc(t('academics.calendar.previous')) + '">‹</button> <strong>' + esc(label) + '</strong> ' +
          '<button type="button" class="btn btn--secondary" data-step="1" aria-label="' + esc(t('academics.calendar.next')) + '">›</button></p>' +
          '<p>' + button('data-view="month"', t('academics.calendar.month'), view === 'month') +
          button('data-view="agenda"', t('academics.calendar.agenda'), view === 'agenda') + '</p>' +
          '<form class="academics-form"><input class="input" name="title" required aria-label="' + esc(t('academics.calendar.reminder')) + '" placeholder="' + esc(t('academics.calendar.reminder')) + '">' +
          '<input class="input" type="date" name="date" required aria-label="' + esc(t('academics.calendar.date')) + '">' +
          '<button type="submit" class="btn btn--secondary">' + esc(t('academics.calendar.add')) + '</button></form>' +
          (view === 'agenda' ? '<div class="card academics-term">' + agenda + '</div>'
            : '<div class="academics-scroll"><div class="academics-month">' + cells + '</div></div>'));
      }

      $root.on('click', '[data-step]', function () {
        month = new Date(month.getFullYear(), month.getMonth() + Number($(this).attr('data-step')), 1);
        UC.util.qs.set({ month: month.getFullYear() + '-' + pad(month.getMonth() + 1) });
        draw();
      });

      $root.on('click', '[data-view]', function () {
        view = $(this).attr('data-view');
        UC.util.qs.set({ view: view });
        draw();
      });

      $root.on('click', '[data-remove]', function () {
        var id = $(this).attr('data-remove');
        UC.store.update(remindersKey, function (list) { return list.filter(function (x) { return x.id !== id; }); }, []);
        draw();
      });

      $root.on('submit', 'form', function (e) {
        e.preventDefault();
        var item = { id: 'rem_' + Date.now(), title: this.elements.title.value.trim(), date: this.elements.date.value };
        if (!item.title || !item.date) { return; }
        UC.store.update(remindersKey, function (list) { return list.concat(item); }, []);
        // show the month of the new reminder
        month = new Date(Number(item.date.slice(0, 4)), Number(item.date.slice(5, 7)) - 1, 1);
        UC.util.qs.set({ month: item.date.slice(0, 7) });
        draw();
      });

      draw();
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
