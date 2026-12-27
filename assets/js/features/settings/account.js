(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, esc = UC.util.esc, TABS = ['account', 'privacy', 'notifications', 'appearance', 'blocked'];
  var TYPES = ['official', 'course', 'dm', 'group', 'deadline', 'event', 'market'], CHANNELS = ['inApp', 'mail', 'push'];
  function s(k) { return esc(t('settings.' + k)); }
  UC.ready(function () {
    var user = UC.auth.current(), users = UC.api.collection('users'), blocked = [], loaded = false;
    var tab = TABS.indexOf(UC.util.qs.get('tab')) > -1 ? UC.util.qs.get('tab') : 'account';
    var privacy = $.extend({ whoCanMessage: 'everyone', profileVisibility: 'university', allowGroupInvites: true, readReceipts: true, onlineStatus: false, appearInSearch: true, showCourses: true }, user.privacy);
    var prefs = $.extend(true, { matrix: {}, quiet: { on: true, from: '22:00', to: '07:00' } }, user.notificationPrefs);
    TYPES.forEach(function (k) { prefs.matrix[k] = $.extend({ inApp: true, mail: /official|course|deadline/.test(k), push: /official|course|dm|deadline/.test(k) }, prefs.matrix[k]); });
    var sessionsKey = 'sessions:' + user.id, sessions = UC.store.get(sessionsKey, ['UniChat on iPhone · Prishtina', 'Firefox on macOS · Prizren']);

    function fail() { UC.ui.toast(t('state.error.text'), { type: 'error' }); }
    function save(patch) { // optimistic: the control already shows the new value
      users.update(user.id, patch).then(function () { UC.ui.toast(t('settings.saved'), { type: 'success' }); }).catch(function () { fail(); setTimeout(function () { location.reload(); }, 1500); });
    }
    function card(title, body) { return '<section class="card st-card"><h2>' + s(title) + '</h2>' + body + '</section>'; }
    function line(title, control, sub) { return '<div class="st-line"><div><strong>' + s(title) + '</strong>' + (sub ? '<br><small class="text-2">' + s(sub) + '</small>' : '') + '</div>' + control + '</div>'; }
    function toggle(key, on, label) { return '<label class="toggle"><input type="checkbox" data-key="' + key + '" aria-label="' + s(label) + '"' + (on ? ' checked' : '') + '><span class="toggle__track"></span></label>'; }
    function seg(key, values, current) { return '<div class="segmented" role="group">' + values.map(function (v) { return '<button type="button" class="segmented__btn" data-set="' + key + '" data-value="' + v[0] + '" aria-pressed="' + (v[0] === current) + '">' + esc(v[1]) + '</button>'; }).join('') + '</div>'; }
    function opts(keys) { return keys.map(function (k) { return [k, t('settings.' + k)]; }); }
    function btn(attr, label) { return '<button type="button" class="btn btn--secondary" ' + attr + '>' + s(label) + '</button>'; }
    function blockedCard() {
      return card('blocked', blocked.length ? blocked.map(function (b) { return '<div class="st-line"><span class="st-row">' + UC.ui.avatar(b.user, { size: 32 }) + esc(b.user.name) + '</span>' + btn('data-unblock="' + esc(b.id) + '"', 'unblock') + '</div>'; }).join('') : '<p class="text-2">' + s('none') + '</p>');
    }
    var views = {
      account: function () {
        var pw = ['current', 'new', 'confirm'].map(function (k) { return '<div class="field" id="f-' + k + '"><label class="field__label" for="pw-' + k + '">' + s(k) + '</label><input class="input" type="password" id="pw-' + k + '"><span class="field__error" role="alert"></span></div>'; }).join('');
        var verify = user.role === 'student' ? '<section class="card st-card"><h2>' + s('roleTitle') + '</h2><p class="text-2">' + s('roleText') + '</p><div><a class="btn btn--secondary" href="../auth/role-verification.html">' + s('roleLink') + '</a></div></section>' : '';
        return verify + card('email', '<p>' + esc(user.email) + '<br><small class="text-2">' + s('emailSub') + '</small></p>') +
          card('password', '<form id="pw" class="st-card st-flush" novalidate><div class="st-three">' + pw + '</div><div class="st-row st-end"><button class="btn btn--primary" type="submit">' + s('update') + '</button></div></form>') +
          card('sessions', line('thisDevice', '') + sessions.map(function (x, i) { return '<div class="st-line"><span>' + esc(x) + '</span>' + btn('data-signout="' + i + '"', 'signOut') + '</div>'; }).join('')) +
          '<section class="card st-card st-danger"><h2>' + s('danger') + '</h2><p>' + s('dangerText') + '</p><div>' + btn('id="del-open"', 'del') + '</div></section>';
      },
      privacy: function () {
        return card('messaging', line('who', seg('whoCanMessage', opts(['everyone', 'courses', 'nobody']), privacy.whoCanMessage), 'whoSub') +
          line('invites', toggle('allowGroupInvites', privacy.allowGroupInvites, 'invites')) + line('receipts', toggle('readReceipts', privacy.readReceipts, 'receipts')) + line('online', toggle('onlineStatus', privacy.onlineStatus, 'online'))) +
          card('profile', line('visibility', seg('profileVisibility', opts(['university', 'faculty', 'private']), privacy.profileVisibility)) + line('search', toggle('appearInSearch', privacy.appearInSearch, 'search')) + line('showCourses', toggle('showCourses', privacy.showCourses, 'showCourses'))) + blockedCard();
      },
      notifications: function () {
        var rows = TYPES.map(function (k) { return '<tr><th scope="row">' + s(k) + '</th>' + CHANNELS.map(function (c) { return '<td><input type="checkbox" data-matrix="' + k + '.' + c + '" aria-label="' + s(k) + ' ' + s(c) + '"' + (prefs.matrix[k][c] ? ' checked' : '') + '></td>'; }).join('') + '</tr>'; }).join('');
        return card('notifications', '<div class="st-scroll"><table class="st-table"><thead><tr><th>' + s('notify') + '</th>' + CHANNELS.map(function (c) { return '<th>' + s(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>') +
          card('quiet', line('quiet', toggle('quiet', prefs.quiet.on, 'quiet'), 'quietSub') + '<div class="st-row">' + ['from', 'to'].map(function (k) { return '<label>' + s(k) + ' <input class="input st-time" type="time" data-time="' + k + '" value="' + esc(prefs.quiet[k]) + '"></label>'; }).join('') + '</div>');
      },
      appearance: function () {
        var themes = ['light', 'dark', 'system'].map(function (m) {
          return '<button type="button" class="st-theme" data-set="theme" data-value="' + m + '" aria-pressed="' + (UC.theme.get() === m) + '">' +
            '<span class="st-theme__preview st-theme__preview--' + m + '" aria-hidden="true"><i></i><i></i></span><strong>' + s(m) + '</strong></button>';
        }).join('');
        return card('appearance', '<div class="st-themes" role="group">' + themes + '</div>' + line('language', seg('lang', [['sq', 'Shqip'], ['en', 'English']], UC.i18n.lang)));
      },
      blocked: blockedCard
    };
    function draw() {
      $('#st-nav').html(TABS.map(function (x) { return '<a href="?tab=' + x + '"' + (x === tab ? ' aria-current="page"' : '') + '>' + s(x) + '</a>'; }).join('') + '<a href="../help/help-center.html">' + s('help') + '</a>');
      $('#st-body').html(views[tab]());
    }
    function load() {
      UC.ui.state('#st-body', 'loading');
      Promise.all([UC.api.collection('chatStates').list(), UC.api.collection('conversations').list(), users.list()]).then(function (r) {
        blocked = r[0].filter(function (x) { return x.userId === user.id && x.blocked; }).map(function (x) {
          var c = r[1].filter(function (v) { return v.id === x.scope; })[0] || {}, other = (c.memberIds || []).filter(function (m) { return m !== user.id; })[0];
          return { id: x.id, user: r[2].filter(function (u) { return u.id === other; })[0] || { name: '?' } };
        });
        loaded = true; draw();
      }).catch(function () { UC.ui.state('#st-body', 'error'); });
    }

    $('#st-body')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-set]', function () {
        var key = $(this).data('set'), value = $(this).data('value');
        if (key === 'theme') { UC.theme.set(value); } else if (key === 'lang') { UC.i18n.setLang(value); } else { privacy[key] = value; save({ privacy: privacy }); }
        draw();
      })
      .on('change', '[data-key]', function () {
        var key = $(this).data('key');
        if (key === 'quiet') { prefs.quiet.on = this.checked; save({ notificationPrefs: prefs }); } else { privacy[key] = this.checked; save({ privacy: privacy }); }
      })
      .on('change', '[data-matrix]', function () { var p = $(this).data('matrix').split('.'); prefs.matrix[p[0]][p[1]] = this.checked; save({ notificationPrefs: prefs }); })
      .on('change', '[data-time]', function () { prefs.quiet[$(this).data('time')] = this.value; save({ notificationPrefs: prefs }); })
      .on('click', '[data-signout]', function () { sessions.splice($(this).data('signout'), 1); UC.store.set(sessionsKey, sessions); draw(); })
      .on('click', '[data-unblock]', function () {
        var id = String($(this).data('unblock'));
        UC.api.collection('chatStates').update(id, { blocked: false }).then(load).catch(fail);
      })
      .on('click', '#del-open', function () { $('#del-email').val(''); $('#del-go').prop('disabled', true); $('#del')[0].showModal(); })
      .on('submit', '#pw', function (e) {
        e.preventDefault();
        var pw = $('#pw-new').val();
        UC.ui.clearFieldErrors(this);
        if ($('#pw-current').val() !== user.password) { UC.ui.fieldError('#f-current', t('settings.wrong')); return; }
        if (!/^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(pw)) { UC.ui.fieldError('#f-new', t('settings.rules')); return; }
        if (pw !== $('#pw-confirm').val()) { UC.ui.fieldError('#f-confirm', t('settings.match')); return; }
        users.update(user.id, { password: pw }).then(function () { user.password = pw; draw(); UC.ui.toast(t('settings.updated'), { type: 'success' }); }).catch(fail);
      });

    $('#del-email').on('input', function () { $('#del-go').prop('disabled', $.trim(this.value).toLowerCase() !== user.email.toLowerCase()); });
    $('#del-cancel').on('click', function () { $('#del')[0].close(); });
    $('#del-form').on('submit', function (e) {
      e.preventDefault();
      var posts = UC.api.collection('posts'), groups = UC.api.collection('groups');
      $('#del-go').prop('disabled', true);
      posts.list({ where: { authorId: user.id } }).then(function (rows) { return Promise.all(rows.map(function (p) { return posts.remove(p.id); })); })
        .then(function () { return groups.list(); })
        .then(function (rows) { return Promise.all(rows.filter(function (g) { return g.members.indexOf(user.id) > -1; }).map(function (g) { return groups.update(g.id, { members: g.members.filter(function (m) { return m !== user.id; }) }); })); })
        .then(function () { return users.remove(user.id); })
        .then(function () { UC.store.remove('session'); location.href = UC.url('pages/auth/login.html'); })
        .catch(function () { $('#del-go').prop('disabled', false); fail(); });
    });
    // every tab is drawn from translations, so redraw on a language change and keep what was typed
    $(document).on('uc:lang', function () {
      if (!loaded) { return; }
      var typed = $('#pw input').map(function () { return this.value; }).get();
      draw();
      $('#pw input').each(function (i) { this.value = typed[i] || ''; });
    });
    $(document).on('uc:theme', function () { if (loaded && tab === 'appearance') { draw(); } });
    load();
  });
})(jQuery, window.UC);
