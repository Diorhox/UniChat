(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, esc = UC.util.esc;
  var DOCS = { guidelines: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'], terms: ['t1', 't2'], privacy: ['p1', 'p2'] };
  UC.ready(function () {
    var doc = DOCS[UC.util.qs.get('doc')] ? UC.util.qs.get('doc') : 'guidelines', observer;
    function draw() {
      var keys = DOCS[doc];
      var back = UC.auth.current() ? '' : '<a href="../auth/login.html" id="doc-back">← ' + esc(t('help.back')) + '</a>';
      $('#toc').html(back + Object.keys(DOCS).map(function (d) { return '<a href="?doc=' + d + '"' + (d === doc ? ' aria-current="page"' : '') + '><strong>' + esc(t('help.' + d)) + '</strong></a>'; }).join('') +
        '<small class="text-2">' + esc(t('help.toc')) + '</small>' + keys.map(function (k, i) { return '<a href="#' + k + '">' + (i + 1) + '. ' + esc(t('help.' + k + 't')) + '</a>'; }).join(''));
      $('#doc').html('<h1>' + esc(t('help.' + doc)) + '</h1><div class="doc-meta"><span class="chip">' + esc(t('help.updated')) + '</span><span class="chip">' + esc(t('help.version')) + '</span></div>' +
        keys.map(function (k, i) { return '<section id="' + k + '"><h2>' + (i + 1) + '. ' + esc(t('help.' + k + 't')) + '</h2><p class="text-2">' + esc(t('help.' + k)) + '</p></section>'; }).join('') +
        '<div class="doc-actions"><button type="button" class="btn btn--secondary" id="pdf">' + esc(t('help.pdf')) + '</button><button type="button" class="btn btn--primary" id="ok">' + esc(t('help.understand')) + '</button></div>');
      if (observer) { observer.disconnect(); }
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { $('#toc a[href^="#"]').removeAttr('aria-current'); $('#toc a[href="#' + e.target.id + '"]').attr('aria-current', 'true'); }
        });
      }, { rootMargin: '0px 0px -60% 0px' });
      $('#doc section').each(function () { observer.observe(this); });
    }
    $('#doc').on('click', '#pdf', function () { window.print(); }).on('click', '#ok', function () {
      var u = UC.auth.current();
      if (u) { UC.store.set('guidelines:' + u.id, '1.2'); }
      UC.ui.toast(t('help.noted'), { type: 'success' });
    });
    // guests have no menu: go back where they came from (welcome, login or sign-up)
    $('#toc').on('click', '#doc-back', function (e) { if (document.referrer && history.length > 1) { e.preventDefault(); history.back(); } });
    $(document).on('uc:lang', draw);
    draw();
  });
})(jQuery, window.UC);
