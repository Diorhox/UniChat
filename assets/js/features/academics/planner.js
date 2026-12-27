(function ($, UC) {
  'use strict';
  UC.ready(function () {
        $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var key = 'academics:timer:' + UC.auth.current().id;
    // end = timestamp while running, so the timer continues after leaving the page
    var state = UC.store.get(key, { minutes: 25, left: 1500, end: 0, count: 0, day: '' });
    var today = new Date().toDateString();
    if (state.day !== today) { state.day = today; state.count = 0; }

    function save() { UC.store.set(key, state); }

    function tick() {
      var left = state.end ? Math.max(0, Math.round((state.end - Date.now()) / 1000)) : state.left;
      if (state.end && !left) {
        if (state.minutes === 25) { state.count += 1; }
        state.end = 0;
        state.left = left = state.minutes * 60;
        save();
        UC.ui.toast(t('academics.planner.finished'));
      }
      var seconds = left % 60;
      $('#timer').text(Math.floor(left / 60) + ':' + (seconds < 10 ? '0' : '') + seconds);
      $('[data-action="toggle"]').text(t(state.end ? 'academics.planner.pause' : 'academics.planner.start'));
      var done = 100 - Math.round(left / (state.minutes * 60) * 100);
      $('#timer').css('background', 'radial-gradient(closest-side, var(--color-surface) 86%, transparent 87%), conic-gradient(#2f5be7 ' + done + '%, var(--color-border) 0)');
      $('#count').text(t('academics.planner.done') + ': ' + state.count);
    }

    function button(attrs, label) {
      return '<button type="button" class="btn btn--secondary" ' + attrs + '>' + esc(label) + '</button> ';
    }

    UC.ui.render($root, '<div class="card academics-timer"><p>' +
      button('data-minutes="25"', t('academics.planner.focus') + ' 25') +
      button('data-minutes="5"', t('academics.planner.short') + ' 5') +
      button('data-minutes="15"', t('academics.planner.long') + ' 15') +
      '</p><p id="timer" class="academics-clock"></p><p>' +
      button('data-action="toggle"', '') + button('data-action="reset"', t('academics.planner.reset')) +
      '</p><p id="count"></p></div>');
    tick();
    setInterval(tick, 500);

    $root.on('click', '[data-minutes]', function () {
      state.minutes = Number($(this).attr('data-minutes'));
      state.left = state.minutes * 60;
      state.end = 0;
      save();
      tick();
    });

    $root.on('click', '[data-action="toggle"]', function () {
      if (state.end) {
        state.left = Math.max(0, Math.round((state.end - Date.now()) / 1000));
        state.end = 0;
      } else {
        state.end = Date.now() + state.left * 1000;
      }
      save();
      tick();
    });

    $root.on('click', '[data-action="reset"]', function () {
      state.left = state.minutes * 60;
      state.end = 0;
      save();
      tick();
    });
  });
})(jQuery, window.UC);
