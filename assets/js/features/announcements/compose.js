(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var user = UC.auth.current();
    if (['staff', 'professor', 'council'].indexOf(user.role) < 0) {
      return UC.ui.state('#ann-compose', 'empty', { title: t('announcements.compose.denied') });
    }
    var k = function (key) { return esc(t('announcements.compose.' + key)); };
    var draft = UC.store.get('announcements:draft', {})[user.id] || {};
    var audiences = user.role === 'professor' ? user.courses || [] :
      ['FIEK'].concat([1, 2, 3].map(function (y) { return 'FIEK · ' + t('announcements.compose.year') + ' ' + y; }));

    function options(values, selected, label) {
      return values.map(function (v) {
        return '<option value="' + esc(v) + '"' + (v === selected ? ' selected' : '') + '>' + esc(label ? label(v) : v) + '</option>';
      }).join('');
    }
    function field(key, control) { return '<div class="field"><label for="c-' + key + '">' + k(key) + '</label>' + control + '</div>'; }
    function check(key) {
      return '<label><input type="checkbox" id="c-' + key + '"' + (draft[key] ? ' checked' : '') + '> ' + k(key) + '</label>';
    }
    UC.ui.render('#ann-compose', '<section class="card ann-detail"><h1 class="ann__title">' + k('heading') + '</h1>' +
      field('title', '<input id="c-title" class="input" maxlength="120">') +
      field('category', '<select id="c-category" class="select">' + options(['general', 'exams', 'enrollment', 'scholarships', 'events', 'course'].filter(function (c) { return UC.store.get('admin:hiddenCategories', []).indexOf(c) < 0; }), draft.category,
        function (v) { return t('feed.category.' + v); }) + '</select>') +
      field('audience', '<select id="c-audience" class="select">' + options(audiences, draft.audience) + '</select>') +
      field('body', '<textarea id="c-body" class="textarea" rows="8"></textarea>') +
      check('pin') + check('urgent') + check('ack') +
      '<div>' + UC.ui.button(t('announcements.compose.' + (user.role === 'council' ? 'submit' : 'publish')), { attrs: { 'data-action': 'publish' } }) + '</div></section>');
    $('#c-title').val(draft.title || '');
    $('#c-body').val(draft.body || '');

    function values() {
      return { title: $('#c-title').val().trim(), category: $('#c-category').val(), audience: $('#c-audience').val(), body: $('#c-body').val().trim(),
        pin: $('#c-pin').prop('checked'), urgent: $('#c-urgent').prop('checked'), ack: $('#c-ack').prop('checked') };
    }
    function keep(value) {
      UC.store.update('announcements:draft', function (o) { o[user.id] = value; return o; }, {});
    }
    $('#page-content')
      .on('input change', '#ann-compose', function () { keep(values()); })
      .on('click', '[data-action="publish"]', function () {
        var v = values(), $button = $(this);
        if (!v.title || !v.body || !v.audience) { return UC.ui.toast(t('announcements.compose.required'), { type: 'error' }); }
        var status = user.role === 'council' ? 'pending' : 'published';
        $button.prop('disabled', true);
        UC.api.collection('announcements').create({ authorId: user.id, title: v.title, category: v.category, audience: [v.audience], body: v.body,
          pinned: v.pin, urgent: v.urgent, requireAck: v.ack, status: status, createdAt: UC.util.isoNow() }).then(function () {
          keep({});
          window.location.href = 'index.html';
        }).catch(function () { $button.prop('disabled', false); UC.ui.toast(t('state.error.title'), { type: 'error' }); });
      });
  });
})(jQuery, window.UC);
