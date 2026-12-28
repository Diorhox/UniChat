(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var me = UC.auth.current();
    // one shared list, so the student and the professor see the same booking
    var key = 'academics:bookings';
    var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var selected = '';

    UC.auth.define('academicsTeaching', ['professor']);
    var teaching = UC.auth.can('academicsTeaching');

    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function minutes(time) { return Number(time.split(':')[0]) * 60 + Number(time.split(':')[1]); }

    // 15-minute slots for the next 7 days, from the professor's weekly hours
    function slots(hours) {
      var list = [];
      var offset, date, m;
      function add(h) {
        if (h.day !== days[date.getDay()]) { return; }
        for (m = minutes(h.from); m < minutes(h.to); m += 15) {
          list.push({ room: h.room, value: date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(Math.floor(m / 60)) + ':' + pad(m % 60) });
        }
      }
      for (offset = 1; offset <= 7; offset += 1) {
        date = new Date();
        date.setDate(date.getDate() + offset);
        hours.forEach(add);
      }
      return list;
    }

    function notify(userId, title, booking) {
      UC.notify.add({ type: 'event', userId: userId, title: t(title),
        body: booking.studentName + ' · ' + booking.profName + ' · ' + booking.slot, target: 'pages/academics/booking.html' });
    }

    function mineList(booked, title) {
      var rows = booked.filter(function (b) { return teaching ? b.prof === me.id : b.student === me.id; }).map(function (b) {
        return '<div class="academics-row"><span>' + esc((teaching ? b.studentName : b.profName) + ' · ' + b.slot + ' · ' + b.room) + '</span>' +
          '<button type="button" class="btn btn--secondary" data-cancel="' + esc(b.id) + '">' + esc(t('academics.booking.cancel')) + '</button></div>';
      }).join('');
      return '<div class="card academics-term"><h2>' + esc(t(title)) + '</h2>' + (rows || '<p>' + esc(t('academics.booking.empty')) + '</p>') + '</div>';
    }

    UC.ui.state($root, 'loading');
    UC.api.collection('users').list().then(function (users) {
      var professors = users.filter(function (u) { return u.officeHours && u.officeHours.length; });
      var id = UC.util.qs.get('prof', '');
      var prof = professors.filter(function (u) { return u.id === id; })[0] || professors[0];

      function draw() {
        var booked = UC.store.get(key, []);
        if (teaching) { return UC.ui.render($root, mineList(booked, 'academics.booking.incoming')); }
        if (!prof) { return UC.ui.state($root, 'empty', { title: t('academics.booking.none') }); }

        var buttons = slots(prof.officeHours).map(function (slot) {
          var taken = booked.some(function (b) { return b.prof === prof.id && b.slot === slot.value; });
          var on = slot.value === selected;
          return '<button type="button" class="btn ' + (on ? 'btn--tonal' : 'btn--secondary') + '" data-slot="' + slot.value + '" data-room="' + esc(slot.room) + '" aria-pressed="' + on + '"' +
            (taken ? ' disabled' : '') + '>' + slot.value.slice(5) + (taken ? ' · ' + esc(t('academics.booking.taken')) : '') + '</button>';
        }).join('');

        UC.ui.render($root, '<div class="card"><h2>' + esc(prof.name) + '</h2><div class="academics-form">' + buttons + '</div>' +
          '<p class="academics-form"><button type="button" class="btn btn--secondary" data-action="book"' + (selected ? '' : ' disabled') + '>' + esc(t('academics.booking.confirm')) + '</button></p></div>' +
          mineList(booked, 'academics.booking.mine'));
      }

      $root.on('click', '[data-slot]', function () {
        selected = $(this).attr('data-slot');
        draw();
      });

      $root.on('click', '[data-action="book"]', function () {
        var room = $root.find('[data-slot="' + selected + '"]').attr('data-room');
        var booking = { id: 'bk_' + Date.now(), student: me.id, studentName: me.name, prof: prof.id, profName: prof.name, slot: selected, room: room };
        UC.store.update(key, function (list) { return list.concat(booking); }, []);
        notify(me.id, 'academics.booking.newTitle', booking);
        notify(prof.id, 'academics.booking.newTitle', booking);
        selected = '';
        draw();
      });

      $root.on('click', '[data-cancel]', function () {
        var bookingId = $(this).attr('data-cancel');
        var booking = UC.store.get(key, []).filter(function (b) { return b.id === bookingId; })[0];
        UC.store.update(key, function (list) { return list.filter(function (b) { return b.id !== bookingId; }); }, []);
        notify(teaching ? booking.student : booking.prof, 'academics.booking.cancelTitle', booking);
        draw();
      });

      draw();
    }).catch(function () { UC.ui.state($root, 'error'); });
  });
})(jQuery, window.UC);
