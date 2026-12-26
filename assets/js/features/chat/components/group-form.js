/* ==========================================================================
   UniChat · study group form · OWNER: Dev 2 (used by Create a study group and by Group settings)
     UC.chat.groupForm.html(group, ['name', 'course'])   HTML of some fields, or of all of them
     UC.chat.groupForm.read($root)                       the values that are on screen, in the shape of a Group
     UC.chat.groupForm.validate($root, group)            shows the errors, focuses the first one, returns true or false
   Days and privacy are real checkboxes and radio buttons, so the keyboard works without extra code.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t;
  var SIZES = [4, 6, 8, 10, 12, 15, 20, 30, 50], TIME = /[\s·,]*\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*$/;
  var PRIVACY = [{ key: 'public', icon: 'globe' }, { key: 'approval', icon: 'shield' }, { key: 'invite', icon: 'lock' }];

  function select(id, items, value) {
    return '<select class="select" id="' + id + '">' + items.map(function (i) { return '<option value="' + esc(i.key) + '"' + (String(i.key) === String(value) ? ' selected' : '') + '>' + esc(i.label) + '</option>'; }).join('') + '</select>';
  }
  var FIELDS = {
    name: function (g) { return Chat.dialogs.field('gf-name', t('chat.form.name'), '<input class="input" id="gf-name" maxlength="60" autocomplete="off" value="' + esc(g.name) + '" placeholder="' + esc(t('chat.form.namePh')) + '">'); },
    course: function (g) {
      var list = Chat.myCourses(), own = Chat.course(g.courseCode);
      if (own && list.indexOf(own) < 0) { list = list.concat(own); }
      return Chat.dialogs.field('gf-course', t('chat.form.course'), select('gf-course', [{ key: '', label: t('chat.form.noCourse') }].concat(list.map(function (c) { return { key: c.code, label: c.name + ' (' + c.code + ')' }; })), g.courseCode || ''));
    },
    size: function (g) {
      var sizes = SIZES.indexOf(g.max) > -1 ? SIZES : SIZES.concat(g.max).sort(function (a, b) { return a - b; });
      return Chat.dialogs.field('gf-size', t('chat.form.size'), select('gf-size', sizes.map(function (n) { return { key: n, label: t('chat.form.max', { n: n }) }; }), g.max));
    },
    description: function (g) { return Chat.dialogs.field('gf-text', t('chat.form.description'), '<textarea class="textarea chat-form__text" id="gf-text" maxlength="240" placeholder="' + esc(t('chat.form.descriptionPh')) + '">' + esc(g.description) + '</textarea>'); },
    days: function (g) {
      return '<fieldset class="field chat-fieldset"><legend class="field__label">' + esc(t('chat.form.days')) + '</legend><div class="chat-days">' + Chat.DAYS.map(function (d) {
        return '<label class="chat-days__item" title="' + esc(Chat.dayLong(d)) + '"><input class="sr-only" type="checkbox" name="gf-day" value="' + d + '"' + (g.days.indexOf(d) > -1 ? ' checked' : '') + '><span>' + esc(Chat.dayShort(d)) + '</span></label>';
      }).join('') + '</div></fieldset>';
    },
    place: function (g) {
      return Chat.dialogs.field('gf-place', t('chat.form.place'), '<span class="input-wrap input-wrap--icon">' + UC.icon('pin') + '<input class="input" id="gf-place" maxlength="90" autocomplete="off" value="' + esc([g.place, g.time].filter(Boolean).join(' · ')) + '" placeholder="' + esc(t('chat.form.placePh')) + '"></span>');
    },
    privacy: function (g) {
      return '<fieldset class="field chat-fieldset" id="field-gf-privacy"><legend class="field__label">' + esc(t('chat.form.privacy')) + '</legend><div class="chat-privacy">' + PRIVACY.map(function (p) {
        return '<label class="chat-privacy__item"><input class="sr-only" type="radio" name="gf-privacy" value="' + p.key + '"' + (g.privacy === p.key ? ' checked' : '') + '><span class="chat-privacy__card">' + UC.icon(p.icon) + '<strong>' + esc(t('chat.privacy.' + p.key)) + '</strong><span>' + esc(t('chat.privacy.' + p.key + 'Text')) + '</span></span></label>';
      }).join('') + '</div></fieldset>';
    }
  };

  Chat.groupForm = {
    blank: function () {
      return { kind: 'study', name: '', courseCode: null, relatedCourses: [], faculty: Chat.me.faculty, year: Chat.me.year || null, description: '', max: 12, privacy: 'approval', days: [], time: '', place: '' };
    },
    html: function (g, keys) {
      if (keys) { return keys.map(function (k) { return FIELDS[k](g); }).join(''); }
      return FIELDS.name(g) + '<div class="form-row chat-form__row">' + FIELDS.course(g) + FIELDS.size(g) + '</div>' + FIELDS.description(g) + FIELDS.days(g) + FIELDS.place(g) + FIELDS.privacy(g);
    },
    read: function ($root) {
      var out = {};
      function has(id, fn) { var $el = $root.find('#' + id); if ($el.length) { fn($.trim($el.val())); } }
      has('gf-name', function (v) { out.name = v; });
      has('gf-course', function (v) { out.courseCode = v || null; });
      has('gf-size', function (v) { out.max = +v; });
      has('gf-text', function (v) { out.description = v; });
      has('gf-place', function (v) {                                // "FIEK library, Room 3 · 16:00" → place and time
        var m = v.match(TIME);
        out.time = m ? ('0' + m[1]).slice(-2) + ':' + m[2] : ''; out.place = m ? $.trim(v.slice(0, m.index)) : v;
      });
      if ($root.find('.chat-days').length) { out.days = $root.find('[name=gf-day]:checked').map(function () { return this.value; }).get(); }
      if ($root.find('.chat-privacy').length) { out.privacy = $root.find('[name=gf-privacy]:checked').val(); }
      return out;
    },
    validate: function ($root, g) {
      var v = Chat.groupForm.read($root), taken = v.name && Chat.data.groups.some(function (x) { return x.id !== g.id && x.kind === 'study' && x.name.toLowerCase() === v.name.toLowerCase(); });
      UC.ui.fieldError($root.find('#field-gf-name'), v.name === undefined ? '' : v.name.length < 3 ? t('chat.err.groupName') : taken ? t('chat.err.groupTaken') : '');
      UC.ui.fieldError($root.find('#field-gf-size'), g.members && v.max < Chat.memberCount(g) ? t('chat.err.groupSize', { n: Chat.memberCount(g) }) : '');
      $root.find('.has-error').find('input,select').first().trigger('focus');
      return !$root.find('.has-error').length;
    },
    /** "Tue & Thu", "FIEK library" (short forms for the preview and the summary) */
    daysText: function (g) { return Chat.DAYS.filter(function (d) { return g.days.indexOf(d) > -1; }).map(Chat.dayShort).join(' & '); },
    placeText: function (g) { return String(g.place).split(',')[0]; }
  };
})(jQuery, window.UC);
