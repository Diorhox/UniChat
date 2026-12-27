(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, esc = UC.util.esc;
  var INTERESTS = ['robotics', 'football', 'music', 'volunteering', 'photography', 'startups', 'chess', 'hiking', 'theatre', 'gaming'];
  var SUGGESTED = { 'Computer and Software Engineering|1': ['MAT101'], 'Computer and Software Engineering|2': ['CS201', 'MAT101', 'CS204'], 'Computer and Software Engineering|3': ['CS305', 'CS310'] };

  UC.ready(function () {
    var user = UC.auth.current(), home = UC.url('pages/feed/home.html');
    if (!user) { location.replace(UC.url('pages/auth/login.html')); return; }
    if (user.role !== 'student') { location.replace(UC.url(UC.auth.homeFor(user.role))); return; }

    var step = Math.min(3, Math.max(1, Number(UC.util.qs.get('step')) || 1)), key = 'onboarding:' + user.id;
    var faculties = UC.api._all('faculties'), courses = [];
    var draft = UC.store.get(key, { faculty: user.faculty, program: user.program, year: String(user.year || 1), courses: null, interests: [], notify: { official: true, messages: true, community: false } });
    function save() { UC.store.set(key, draft); }
    function options(list, value) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
    function studies() {
      var f = faculties.filter(function (x) { return x.short === draft.faculty; })[0] || faculties[0];
      draft.faculty = f.short;
      if (f.programs.indexOf(draft.program) < 0) { draft.program = f.programs[0]; }
      $('#faculty').html(options(faculties.map(function (x) { return [x.short, x.name]; }), f.short));
      $('#program').html(options(f.programs.map(function (p) { return [p, p]; }), draft.program));
      $('#level').html(options(['1', '2', '3', 'master', 'phd'].map(function (y) {
        return [y, Number(y) ? t('auth.onb.bachelor', { n: y }) : t('auth.onb.' + y)];
      }), draft.year));
    }
    function list() {
      var q = $('#search').val().toLowerCase();
      var rows = courses.filter(function (c) { return (c.name + ' ' + c.code).toLowerCase().indexOf(q) > -1; });
      $('#courses').html(rows.length ? rows.map(function (c) {
        return '<label class="onb__course check"><input type="checkbox" value="' + esc(c.code) + '"' + (draft.courses.indexOf(c.code) > -1 ? ' checked' : '') + '><span>' + esc(c.name) + '</span><span class="chip onb__code">' + esc(c.code) + '</span></label>';
      }).join('') : '<p class="text-2">' + esc(t('auth.onb.none')) + '</p>');
    }
    function loadCourses() {
      UC.ui.state('#courses', 'loading');
      UC.api.collection('courseSpaces').list({ sort: 'code' }).then(function (rows) {
        courses = rows;
        if (!draft.courses) { draft.courses = SUGGESTED[draft.program + '|' + draft.year] || []; save(); }
        list();
      }).catch(function () { UC.ui.state('#courses', 'error'); });
    }
    function extras() {
      $('#interests').html(INTERESTS.map(function (i) { return '<button type="button" class="chip onb__chip" data-interest="' + i + '" aria-pressed="' + (draft.interests.indexOf(i) > -1) + '">' + esc(t('auth.onb.int.' + i)) + '</button>'; }).join(''));
      $('#notify').html(Object.keys(draft.notify).map(function (k) {
        return '<div class="auth__row"><span>' + esc(t('auth.onb.n.' + k)) + '</span><label class="toggle"><input type="checkbox" data-notify="' + k + '" aria-label="' + esc(t('auth.onb.n.' + k)) + '"' + (draft.notify[k] ? ' checked' : '') + '><span class="toggle__track"></span></label></div>';
      }).join(''));
    }
    function finish($btn) {
      var users = UC.api.collection('users'), profiles = UC.api.collection('chatProfiles'), picked = draft.courses || [];
      UC.ui.setLoading($btn, true);
      users.update(user.id, { faculty: draft.faculty, program: draft.program, year: Number(draft.year) || draft.year, interests: draft.interests, notificationPrefs: draft.notify, onboarded: true })
        .then(function () { return profiles.list({ where: { id: user.id } }); })
        .then(function (rows) { return rows.length ? profiles.update(user.id, { courses: picked }) : profiles.create({ id: user.id, courses: picked }); })
        .then(function () { UC.store.remove(key); location.href = home; })
        .catch(function () { UC.ui.setLoading($btn, false); UC.ui.toast(t('state.error.text'), { type: 'error' }); });
    }

    $(document).on('uc:lang', function () { location.reload(); }); // choices are saved, so nothing is lost
    $('.onb').prop('hidden', false);
    $('[data-panel="' + step + '"]').prop('hidden', false);
    $('#onb-count').text(t('auth.onb.step', { n: step }));
    $('#onb-title').text(t('auth.onb.t' + step));
    $('#onb-sub').text(t('auth.onb.s' + step));
    $('.onb__dots i').eq(step - 1).addClass('is-on');
    $('#back').prop('hidden', step === 1);
    $('#next').text(t(step === 3 ? 'auth.onb.finish' : 'auth.onb.next'));
    $('#skip').attr('href', home);
    if (step === 1) { studies(); save(); } else if (step === 2) { loadCourses(); } else { extras(); }

    $('#faculty, #program, #level').on('change', function () {
      draft[this.id === 'level' ? 'year' : this.id] = this.value; draft.courses = null; studies(); save();
    });
    $('#search').on('input', function () { if (courses.length) { list(); } });
    $('#courses').on('change', 'input', function () {
      var code = this.value;
      draft.courses = draft.courses.filter(function (c) { return c !== code; }).concat(this.checked ? [code] : []); save();
    }).on('click', '[data-action="retry"]', loadCourses);
    $('#interests').on('click', '[data-interest]', function () {
      var i = $(this).data('interest'), on = draft.interests.indexOf(i) < 0;
      draft.interests = on ? draft.interests.concat(i) : draft.interests.filter(function (x) { return x !== i; });
      $(this).attr('aria-pressed', on); save();
    });
    $('#notify').on('change', 'input', function () { draft.notify[$(this).data('notify')] = this.checked; save(); });
    $('#back').on('click', function () { location.search = '?step=' + (step - 1); });
    $('#next').on('click', function () { if (step < 3) { location.search = '?step=' + (step + 1); } else { finish($(this)); } });
  });
})(jQuery, window.UC);
