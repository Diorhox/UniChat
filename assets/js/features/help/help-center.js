(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, esc = UC.util.esc;
  var CATS = [['Start', 'bolt'], ['Chat', 'chat'], ['Ann', 'megaphone'], ['Academics', 'book'], ['Privacy', 'shield'], ['Account', 'user']];
  var FAQ = [[1, 'Start'], [2, 'Privacy'], [3, 'Privacy'], [4, 'Ann'], [5, 'Academics'], [5, 'Chat'], [6, 'Account']];
  UC.ready(function () {
    var cat = null, open = 1;
    function draw() {
      var q = $.trim($('#hc-search').val()).toLowerCase(), seen = {};
      $('#hc-cats').html(CATS.map(function (c) { return '<button type="button" class="card hc-card hc-cat" data-cat="' + c[0] + '" aria-pressed="' + (cat === c[0]) + '">' + UC.icon(c[1]) + '<strong>' + esc(t('help.c' + c[0])) + '</strong><small class="text-2">' + esc(t('help.c' + c[0] + 'D')) + '</small></button>'; }).join(''));
      var rows = FAQ.filter(function (f) {
        if ((cat && f[1] !== cat) || seen[f[0]] || (t('help.q' + f[0]) + ' ' + t('help.a' + f[0])).toLowerCase().indexOf(q) < 0) { return false; }
        seen[f[0]] = true; return true;
      });
      $('#hc-faq').html(rows.length ? rows.map(function (f) {
        var on = open === f[0];
        return '<div class="hc-item"><button type="button" class="hc-q" data-q="' + f[0] + '" aria-expanded="' + on + '" aria-controls="a' + f[0] + '">' + esc(t('help.q' + f[0])) + '<span aria-hidden="true">' + (on ? '−' : '+') + '</span></button><p class="text-2" id="a' + f[0] + '"' + (on ? '' : ' hidden') + '>' + esc(t('help.a' + f[0])) + '</p></div>';
      }).join('') : '<p class="text-2">' + esc(t('help.none')) + '</p>');
    }
    $('#hc-search').on('input', draw);
    $('#hc-cats').on('click', '[data-cat]', function () { var c = $(this).data('cat'); cat = cat === c ? null : c; draw(); });
    $('#hc-faq').on('click', '[data-q]', function () { var n = $(this).data('q'); open = open === n ? 0 : n; draw(); });
    $('#report').on('submit', function (e) {
      e.preventDefault();
      var form = this, $btn = $(this).find('[type="submit"]'), details = $.trim($('#details').val()), file = $('#shot')[0].files[0];
      UC.ui.clearFieldErrors(form);
      if (!details) { UC.ui.fieldError('#f-details', t('help.required')); return; }
      UC.ui.setLoading($btn, true);
      // targetId carries the text because Dev 3's queue prints "targetType · targetId"
      UC.api.collection('reports').create({ targetType: $('#type').val(), targetId: details, reason: 'Bug / feedback', screenshot: file ? file.name : '', reporterId: UC.auth.current().id, status: 'open', createdAt: UC.util.isoNow() })
        .then(function () { form.reset(); UC.ui.setLoading($btn, false); UC.ui.toast(t('help.sent'), { type: 'success' }); })
        .catch(function () { UC.ui.setLoading($btn, false); UC.ui.toast(t('state.error.text'), { type: 'error' }); });
    });
    $(document).on('uc:lang', draw);
    draw();
  });
})(jQuery, window.UC);
