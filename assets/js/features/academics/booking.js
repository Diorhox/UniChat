(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var key = 'academics:bookings:' + UC.auth.current().id;
    var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var selected = '';

    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function minutes(time) { return Number(time.split(':')[0]) * 60 + Number(time.split(':')[1]); }

    // 15-minute slots for the next 7 days, from the professor's weekly hours
    function slots(hours) {
      var list = [];
      var offset, date, m;
      function add(h) {
        if (h.day !== days[date.getDay()]) { return; }
        for (m = minutes(h.from); m < minutes(h.to); m += 15) {
          list.push(date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(Math.floor(m / 60)) + ':' + pad(m % 60));
        }
      }
      for (offset = 1; offset <= 7; offset += 1) {
        date = new Date();
        date.setDate(date.getDate() + offset);
        hours.forEach(add);
      }
      return list;
    }

    UC.ui.state($root, 'loading');
    UC.api.collection('users').list().then(function (users) {
      var professors = users.filter(function (u) { return u.role === 'professor'; });
      var id = UC.util.qs.get('prof', '');
      var prof = professors.filter(function (u) { return u.id === id; })[0] || professors[0];
      if (!prof) { return UC.ui.state($root, 'empty', { title: t('academics.booking.none') }); }

      function draw() {
        var booked = UC.store.get(key, []);
        var buttons = slots(prof.officeHours || []).map(function (slot) {
          var taken = booked.some(function (b) { return b.prof === prof.id && b.slot === slot; });
          return '<button type="button" class="btn ' + (slot === selected ? 'btn--tonal' : 'btn--secondary') + '" data-slot="' + slot + '" aria-pressed="' + (slot === selected) + '"' +
            (taken ? ' disabled' : '') + '>' + slot.slice(5) + (taken ? ' · ' + esc(t('academics.booking.taken')) : '') + '</button>';
        }).join('') || '<p>' + esc(t('academics.booking.none')) + '</p>';

        var mine = booked.map(function (b, i) {
          return '<div class="academics-row"><span>' + esc(b.name + ' · ' + b.slot) + '</span>' +
            '<button type="button" class="btn btn--secondary" data-cancel="' + i + '">' + esc(t('academics.booking.cancel')) + '</button></div>';
        }).join('');

        UC.ui.render($root, '<div class="card"><h2>' + esc(prof.name) + '</h2><div class="academics-form">' + buttons + '</div>' +
          '<p class="academics-form"><button type="button" class="btn btn--secondary" data-action="book"' + (selected ? '' : ' disabled') + '>' + esc(t('academics.booking.confirm')) + '</button></p></div>' +
          (mine ? '<div class="card academics-term"><h2>' + esc(t('academics.booking.mine')) + '</h2>' + mine + '</div>' : ''));
      }

      $root.on('click', '[data-slot]', function () {
        selected = $(this).attr('data-slot');
        draw();
      });

      $root.on('click', '[data-cancel]', function () {
        var index = Number($(this).attr('data-cancel'));
        UC.store.update(key, function (list) { return list.filter(function (b, i) { return i !== index; }); }, []);
        draw();
      });

      $root.on('click', '[data-action="book"]', function () {
        UC.store.update(key, function (list) { return list.concat({ prof: prof.id, name: prof.name, slot: selected }); }, []);
        selected = '';
        draw();
      });

      draw();
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
