/* ==========================================================================
   UniChat core · devtools.js · OWNER: Dev 1
   Floating developer panel (bottom-left): "View as" role, language, theme, API latency,
   force error / offline, reset data. Hide it for the final demo with UC.config.devtools = false (app.js).
   ========================================================================== */
(function ($, w) {
  'use strict';
  var UC = w.UC;
  if (!UC.config.devtools || /[?&]nodev\b/.test(location.search)) { return; }

  $(function () {
    var user = UC.auth.current(), flags = UC.store.get('dev', {});
    var roles = Object.keys(UC.auth.DEMO);
    var opts = roles.map(function (r) { return '<option value="' + r + '"' + (user && user.role === r ? ' selected' : '') + '>' + r + '</option>'; }).join('');
    var html =
      '<button class="dev-fab" data-dev="toggle" aria-label="Developer tools" title="Developer tools">' + UC.icon('sliders') + '</button>' +
      '<div class="dev-panel" id="dev-panel" hidden>' +
        '<h3>Developer tools</h3>' +
        '<p id="dev-code" hidden></p>' +
        (user ? '<label>View as role<select class="select" data-dev="role">' + opts + '</select></label>' : '<p class="text-xs text-2">Log in to switch roles.</p>') +
        '<label>Language<select class="select" data-dev="lang"><option value="en">English</option><option value="sq">Shqip</option></select></label>' +
        '<label>Theme<select class="select" data-dev="theme"><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label>' +
        '<label>API latency: <span id="dev-lat">' + (flags.latency != null ? flags.latency + ' ms' : 'random 200–400 ms') + '</span><input type="range" min="0" max="2000" step="100" value="' + (flags.latency != null ? flags.latency : 300) + '" data-dev="latency"></label>' +
        '<label class="check"><input type="checkbox" data-dev="forceError"' + (flags.forceError ? ' checked' : '') + '> Force API errors</label>' +
        '<label class="check"><input type="checkbox" data-dev="offline"' + (flags.offline ? ' checked' : '') + '> Simulate offline</label>' +
        '<button class="btn btn--outline-danger btn--sm" data-dev="reset">Reset mock data</button>' +
      '</div>';
    $('body').append(html);
    function showCode(p) {
      $('#dev-code').prop('hidden', !(p && p.code)).html(p && p.code ? 'Email code: <strong>' + UC.util.esc(p.code) + '</strong>' : '');
    }
    showCode(UC.store.get('pendingUser'));
    UC.store.on('pendingUser', showCode);
    $('[data-dev="lang"]').val(UC.i18n.lang); $('[data-dev="theme"]').val(UC.theme.get());

    function setFlag(k, v) { UC.store.update('dev', function (f) { if (v === null) { delete f[k]; } else { f[k] = v; } return f; }, {}); }
    $(document).on('click', '[data-dev="toggle"]', function () { $('#dev-panel').prop('hidden', function (i, h) { return !h; }); });
    $(document).on('change', '[data-dev="role"]', function () { UC.auth.setRole(this.value); location.reload(); });
    $(document).on('change', '[data-dev="lang"]', function () { UC.i18n.setLang(this.value); });
    $(document).on('change', '[data-dev="theme"]', function () { UC.theme.set(this.value); });
    $(document).on('input', '[data-dev="latency"]', function () { setFlag('latency', +this.value); $('#dev-lat').text(this.value + ' ms'); });
    $(document).on('change', '[data-dev="forceError"]', function () { setFlag('forceError', this.checked); });
    $(document).on('change', '[data-dev="offline"]', function () { setFlag('offline', this.checked); UC.shell && UC.shell.setOffline(this.checked); });
    $(document).on('click', '[data-dev="reset"]', function () { UC.ui.confirm({ title: 'Reset mock data?', text: 'All posts, messages and settings you created will be removed.', danger: true, confirmLabel: 'Reset' }).then(function (ok) { if (ok) { UC.api.reset(); } }); });
  });
})(jQuery, window);
