(function ($, UC) {
  'use strict';
  var t = UC.i18n.t, esc = UC.util.esc;
  UC.ready(function () {
    var user = UC.auth.current(), dirty = false, avatar = user.avatar || '', tags = (user.interests || []).slice(), parts = user.name.split(' ');
    function label(i) { var k = 'auth.onb.int.' + i, v = UC.i18n.t(k); return v === k ? i : v; }
    function name() { return $.trim($.trim($('#first').val()) + ' ' + $.trim($('#last').val())); }
    function draw() {
      var u = { name: name() || user.name, role: user.role, avatar: avatar }, year = $('#year').val();
      $('#photo').html(UC.ui.avatar(u, { size: 72 }));
      $('#preview').html(UC.ui.avatar(u, { size: 64 }) + '<h2>' + esc(u.name) + '</h2><p class="text-2">' + esc([user.program, year && (Number(year) ? t('profile.p.yearN', { n: year }) : year)].filter(Boolean).join(' · ')) + '</p><p>' + esc($('#bio').val()) + '</p>');
      $('#tags').html(tags.map(function (i, n) { return '<button type="button" class="chip pf-tag" data-n="' + n + '">' + esc(label(i)) + ' ×</button>'; }).join(''));
    }
    function changed() { dirty = true; draw(); }
    $('#first').val(user.first || parts[0]); $('#last').val(user.last || parts.slice(1).join(' '));
    $('#bio').val(user.bio || ''); $('#link').val(user.link || ''); $('#faculty').val(user.faculty || '');
    function years(value) {
      $('#year').html((user.role === 'student' ? ['1', '2', '3', 'master', 'phd'] : ['']).map(function (y) { return '<option value="' + y + '">' + esc(Number(y) ? t('profile.p.yearN', { n: y }) : y || '—') + '</option>'; }).join('')).val(value);
    }
    years(String(user.year || ''));
    if (/^(professor|staff)$/.test(UC.auth.needsVerification(user) ? user.requestedRole : user.role)) { $('#f-year').prop('hidden', true); }
    $(document).on('uc:lang', function () { years($('#year').val()); draw(); });
    draw();
    $('#edit').on('input change', '#first, #last, #bio, #link, #year', changed);
    $('#tags').on('click', '[data-n]', function () { tags.splice($(this).data('n'), 1); changed(); });
    function addTag() { var v = $.trim($('#interest').val()); if (v && tags.indexOf(v) < 0) { tags.push(v); changed(); } $('#interest').val(''); }
    $('#add').on('click', addTag);
    $('#interest').on('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addTag(); } });
    $('#remove').on('click', function () { avatar = ''; changed(); });
    $('#file').on('change', function () {
      var file = this.files[0], reader = new FileReader(), img = new Image();
      if (!file) { return; }
      img.onload = function () { // shrink to 256px so it fits in localStorage
        var c = document.createElement('canvas'), s = Math.min(img.width, img.height);
        c.width = c.height = 256; c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
        avatar = c.toDataURL('image/jpeg', 0.85); changed();
      };
      img.onerror = function () { UC.ui.toast(t('profile.p.badImage'), { type: 'error' }); };
      reader.onload = function () { img.src = reader.result; };
      reader.readAsDataURL(file);
    });
    $(window).on('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.originalEvent.returnValue = ''; } });
    $('#edit').on('submit', function (e) {
      e.preventDefault();
      var $btn = $(this).find('[type="submit"]'), link = $.trim($('#link').val()).replace(/^https?:\/\//, ''), year = $('#year').val();
      UC.ui.clearFieldErrors(this);
      if (!$.trim($('#first').val())) { UC.ui.fieldError('#f-first', t('profile.p.first')); return; }
      if (link && !/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(link)) { UC.ui.fieldError('#f-link', t('profile.p.badLink')); return; }
      UC.ui.setLoading($btn, true);
      UC.api.collection('users').update(user.id, { name: name(), first: $.trim($('#first').val()), last: $.trim($('#last').val()), bio: $.trim($('#bio').val()),
        year: Number(year) || year, interests: tags, link: link, avatar: avatar })
        .then(function () { dirty = false; location.href = 'my-profile.html'; })
        .catch(function () { UC.ui.setLoading($btn, false); UC.ui.toast(t('state.error.text'), { type: 'error' }); });
    });
  });
})(jQuery, window.UC);
