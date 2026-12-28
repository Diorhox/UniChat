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

    var tab = UC.util.qs.get('tab', 'professors');
    var professors = [];
    var offices = [];

    function card(x) {
      if (tab === 'offices') {
        return '<div class="card"><h2>' + esc(x.name) + '</h2><p>' + esc(x.room) + '</p><p>' + esc(x.hours) + '</p></div>';
      }
      // initials without the "Prof. Dr." prefix
      var initials = x.name.replace(/^(Prof\.|Dr\.|\s)+/g, '').split(' ').map(function (w) { return w.charAt(0); }).join('');
      var hours = (x.officeHours || []).map(function (h) { return dayName(h.day) + ' ' + h.from; }).join(' · ');
      return '<div class="card"><div class="academics-person"><span class="academics-avatar" aria-hidden="true">' + esc(initials) + '</span>' +
        '<div><h2>' + esc(x.name) + '</h2><small>' + esc(x.title + ' · ' + x.program) + '</small></div></div>' +
        '<p><span class="academics-badge">' + esc(hours) + '</span></p>' +
        '<a class="btn btn--secondary" href="booking.html?prof=' + esc(x.id) + '">' + esc(t('academics.people.book')) + '</a></div>';
    }

    function draw() {
      var q = String($('#people-search').val() || '').toLowerCase();
      var list = (tab === 'offices' ? offices : professors).filter(function (x) { return x.name.toLowerCase().indexOf(q) > -1; });
      $('#people-list').html(list.map(card).join(''));
      $('[data-tab]').each(function () { $(this).attr('aria-pressed', $(this).attr('data-tab') === tab); });
    }

    UC.ui.state($root, 'loading');
    $.when(UC.api.collection('users').list(), UC.api.collection('offices').list()).then(function (users, list) {
      professors = users.filter(function (u) { return u.role === 'professor'; });
      offices = list;
      UC.ui.render($root,
        '<p><button type="button" class="btn btn--secondary" data-tab="professors">' + esc(t('academics.people.professors')) + '</button> ' +
        '<button type="button" class="btn btn--secondary" data-tab="offices">' + esc(t('academics.people.offices')) + '</button></p>' +
        '<input type="search" class="input" id="people-search" aria-label="' + esc(t('academics.people.search')) + '" placeholder="' + esc(t('academics.people.search')) + '">' +
        '<div id="people-list" class="academics-grid"></div>');
      draw();
    }, function () { UC.ui.state($root, 'error'); });

    $root.on('input', '#people-search', draw);
    $root.on('click', '[data-tab]', function () {
      tab = $(this).attr('data-tab');
      UC.util.qs.set({ tab: tab });
      draw();
    });
  });
})(jQuery, window.UC);
