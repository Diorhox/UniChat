/* ==========================================================================
   UniChat core · ui.js · OWNER: Dev 1
   Shared UI components. "String" components return HTML you insert yourself;
   "imperative" ones (toast, modal, confirm, state) act on the page.
   ALWAYS pass user/mock data through UC.util.esc() when building your own HTML; the helpers below escape for you.
   Live examples of everything: pages/system/components.html
   ========================================================================== */
(function ($, w) {
  'use strict';
  var UC = w.UC, esc = UC.util.esc;
  var t = function (k, v, f) { return UC.i18n.t(k, v, f); };
  var UI = (UC.ui = {});

  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); }
  /** {a:1,b:true,c:false} → ' a="1" b' */
  UI.attrs = function (o) {
    if (!o) { return ''; }
    return Object.keys(o).map(function (k) { var v = o[k]; return (v === false || v == null) ? '' : ' ' + k + (v === true ? '' : '="' + esc(v) + '"'); }).join('');
  };
  UI.icon = UC.icon;

  /* ---------- string components ---------- */
  /** avatar(user, {size: 40}) — students get a stable palette color, other roles their role color. */
  UI.avatar = function (user, o) {
    o = o || {}; var name = (user && user.name) || o.name || '?', role = (user && user.role) || 'student';
    var cls = role === 'student' ? 'avatar--c' + (hash(name) % 7) : 'avatar--' + role;
    if (user && /^data:image\//.test(user.avatar || '')) {
      return '<img class="avatar' + (o.cls ? ' ' + o.cls : '') + '" style="--s:' + (o.size || 40) + 'px;object-fit:cover" src="' + esc(user.avatar) + '" alt="' + esc(name) + '">';
    }
    return '<span class="avatar ' + cls + (o.cls ? ' ' + o.cls : '') + '" style="--s:' + (o.size || 40) + 'px" role="img" aria-label="' + esc(name) + '">' + esc(UC.util.initials(name)) + '</span>';
  };
  UI.roleChip = function (role) { return '<span class="chip chip--' + esc(role) + '">' + esc(t('role.' + role)) + '</span>'; };
  /** chip('Exams', {tone:'gold'|'success'|'warning'|'danger'|'pink'|'neutral', icon:'clock', size:'lg'}) */
  UI.chip = function (text, o) {
    o = o || {};
    return '<span class="chip' + (o.tone ? ' chip--' + o.tone : '') + (o.size ? ' chip--' + o.size : '') + '">' + (o.icon ? UC.icon(o.icon) : '') + esc(text) + '</span>';
  };
  UI.officialBadge = function () { return '<span class="chip chip--official">' + UC.icon('shield') + esc(t('badge.official')) + '</span>'; };
  UI.communityBadge = function () { return '<span class="chip chip--community">' + UC.icon('users') + esc(t('badge.community')) + '</span>'; };
  UI.verifiedBadge = function () { return '<span class="chip chip--success">' + UC.icon('check') + esc(t('badge.verified')) + '</span>'; };
  UI.count = function (n, o) { return n > 0 ? '<span class="badge-count' + (o && o.primary ? ' badge-count--primary' : '') + '">' + (n > 99 ? '99+' : n) + '</span>' : ''; };
  /** button('Save', {variant:'primary'|'secondary'|'tonal'|'danger'|'outline-danger'|'ghost', size:'sm'|'lg', icon:'plus', block:true, attrs:{'data-action':'save'}}) */
  UI.button = function (label, o) {
    o = o || {};
    var cls = 'btn btn--' + (o.variant || 'primary') + (o.size ? ' btn--' + o.size : '') + (o.block ? ' btn--block' : '');
    return '<button class="' + cls + '"' + UI.attrs($.extend({ type: 'button' }, o.attrs)) + '>' + (o.icon ? UC.icon(o.icon) : '') + '<span>' + esc(label) + '</span></button>';
  };
  /** tabs([{key:'all',label:'All',count:3}], 'all') — handle clicks on [data-tab] */
  UI.tabs = function (items, active) {
    return '<div class="tabs" role="tablist">' + items.map(function (i) {
      var on = i.key === active;
      return '<button class="tabs__tab' + (on ? ' is-active' : '') + '" role="tab" aria-selected="' + on + '" data-tab="' + esc(i.key) + '">' + esc(i.label) + (i.count != null ? ' (' + esc(i.count) + ')' : '') + '</button>';
    }).join('') + '</div>';
  };
  /** segmented([{key:'official',label:'Official'}], 'official') — handle clicks on [data-seg] */
  UI.segmented = function (items, active) {
    return '<div class="segmented" role="group">' + items.map(function (i) {
      return '<button class="segmented__btn' + (i.key === active ? ' is-active' : '') + '" aria-pressed="' + (i.key === active) + '" data-seg="' + esc(i.key) + '">' + esc(i.label) + '</button>';
    }).join('') + '</div>';
  };
  UI.callout = function (text, o) { o = o || {}; return '<div class="callout' + (o.tone ? ' callout--' + o.tone : '') + '" role="' + (o.tone === 'danger' ? 'alert' : 'status') + '">' + UC.icon(o.icon || 'info') + '<span>' + esc(text) + '</span></div>'; };
  UI.progress = function (pct, o) { return '<div class="progress' + (o && o.tone ? ' progress--' + o.tone : '') + '" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><div class="progress__bar" style="width:' + Math.max(0, Math.min(100, pct)) + '%"></div></div>'; };
  UI.spinner = function () { return '<span class="spinner" role="status" aria-label="' + esc(t('common.loading')) + '"></span>'; };

  /* ---------- the three screen states every page needs: loading / empty / error ---------- */
  /** skeleton('list', 4) | skeleton('cards', 3) | skeleton('text', 3) */
  UI.skeleton = function (kind, n) {
    n = n || 3; var out = '';
    for (var i = 0; i < n; i++) {
      if (kind === 'cards') { out += '<div class="skeleton skeleton--block"></div>'; }
      else if (kind === 'text') { out += '<span class="skeleton skeleton--text" style="width:' + (60 + (i * 13) % 40) + '%;margin-bottom:10px"></span>'; }
      else { out += '<div class="skeleton-row"><span class="skeleton skeleton--avatar"></span><div class="skeleton-row__lines"><span class="skeleton skeleton--text" style="width:' + (45 + (i * 17) % 35) + '%"></span><span class="skeleton skeleton--text" style="width:' + (60 + (i * 11) % 30) + '%"></span></div></div>'; }
    }
    return '<div aria-busy="true" aria-label="' + esc(t('common.loading')) + '">' + out + '</div>';
  };
  /** empty({icon:'search', title:'…', text:'…', action:{label:'Create', attrs:{'data-action':'create'}}}) */
  UI.empty = function (o) {
    o = o || {};
    return '<div class="state"><span class="state__icon">' + UC.icon(o.icon || 'search') + '</span><h2 class="state__title">' + esc(o.title || t('state.empty.title')) + '</h2>' +
      (o.text ? '<p class="state__text">' + esc(o.text) + '</p>' : '') +
      (o.action ? '<div class="state__actions">' + UI.button(o.action.label, { variant: o.action.variant || 'primary', attrs: o.action.attrs, icon: o.action.icon }) + '</div>' : '') + '</div>';
  };
  /** error() shows a Retry button with data-action="retry": listen for it and re-run your load function. */
  UI.error = function (o) {
    o = o || {};
    return '<div class="state state--error" role="alert"><span class="state__icon">' + UC.icon(o.icon || 'alert') + '</span><h2 class="state__title">' + esc(o.title || t('state.error.title')) + '</h2>' +
      '<p class="state__text">' + esc(o.text || t('state.error.text')) + '</p>' +
      '<div class="state__actions">' + UI.button(t('common.retry'), { variant: 'secondary', icon: 'refresh', attrs: { 'data-action': 'retry' } }) + '</div></div>';
  };
  /** state('#list', 'loading'|'empty'|'error', {…options of skeleton/empty/error}) */
  UI.state = function (target, kind, o) {
    o = o || {};
    var html = kind === 'loading' ? UI.skeleton(o.skeleton || 'list', o.count) : kind === 'empty' ? UI.empty(o) : UI.error(o);
    $(target).html(html); UC.icon.apply(target); return $(target);
  };
  UI.render = function (target, html) { $(target).html(html); UC.icon.apply(target); UC.i18n.apply(target); return $(target); };

  /* ---------- field validation helpers (forms use .field > .input + .field__error) ---------- */
  UI.fieldError = function ($field, msg) {
    $field = $($field); $field.toggleClass('has-error', !!msg);
    $field.find('.field__error').text(msg || '');
    $field.find('.input, .select, .textarea').attr('aria-invalid', msg ? 'true' : null);
  };
  UI.clearFieldErrors = function (form) { $(form).find('.field').each(function () { UI.fieldError(this, ''); }); };
  UI.setLoading = function (btn, on) { $(btn).toggleClass('is-loading', !!on).prop('disabled', !!on); };

  /* ---------- toast ---------- */
  function root(id, cls, live) {
    var $r = $('#' + id);
    if (!$r.length) { $r = $('<div id="' + id + '" class="' + cls + '"' + (live ? ' aria-live="polite"' : '') + '></div>').appendTo('body'); }
    return $r;
  }
  /** toast('Saved', {type:'success'|'error'|'info', timeout: 4000}) */
  UI.toast = function (msg, o) {
    o = o || {}; var type = o.type || 'info', icon = type === 'success' ? 'checkcircle' : type === 'error' ? 'alert' : 'info';
    var $t = $('<div class="toast toast--' + type + '" role="status">' + UC.icon(icon) + '<span>' + esc(msg) + '</span><button class="toast__close" aria-label="' + esc(t('common.close')) + '">' + UC.icon('x') + '</button></div>');
    root('toast-root', 'toast-root', true).append($t);
    function close() { $t.remove(); }
    $t.find('.toast__close').on('click', close);
    if (o.timeout !== 0) { setTimeout(close, o.timeout || 4000); }
    return { close: close };
  };

  /* ---------- modal & confirm (focus trap, Esc to close, returns focus) ---------- */
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  UI.modal = {
    /**
     * open({ title, html, size:'sm'|'md'|'lg', dismissible:true, actions:[{label, variant, value, onClick}] })
     * `html` is trusted markup (escape your data!). onClick returning false keeps the modal open.
     * Returns { el, close(value), closed: Promise<value> }.
     */
    open: function (o) {
      o = o || {}; var id = UC.util.uid('m'), prev = document.activeElement, done, closed = new Promise(function (r) { done = r; });
      var footer = (o.actions && o.actions.length) ? '<div class="modal__footer">' + o.actions.map(function (a, i) {
        return '<button type="button" class="btn btn--' + (a.variant || 'secondary') + '" data-modal-action="' + i + '">' + esc(a.label) + '</button>';
      }).join('') + '</div>' : '';
      var $b = $('<div class="modal-backdrop"><div class="modal modal--' + (o.size || 'md') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '"><div class="modal__header"><h2 class="modal__title" id="' + id + '">' + esc(o.title || '') + '</h2><button type="button" class="icon-btn" data-modal-close aria-label="' + esc(t('common.close')) + '">' + UC.icon('x') + '</button></div><div class="modal__body">' + (o.html || '') + '</div>' + footer + '</div></div>');
      var ctrl = { el: $b[0], closed: closed, close: function (val) { $b.remove(); $(document).off('keydown.' + id); $('body').css('overflow', ''); if (prev && prev.focus) { prev.focus(); } done(val); } };
      $b.on('click', '[data-modal-close]', function () { ctrl.close(undefined); });
      if (o.dismissible !== false) { $b.on('mousedown', function (e) { if (e.target === $b[0]) { ctrl.close(undefined); } }); }
      $b.on('click', '[data-modal-action]', function () {
        var a = o.actions[+this.getAttribute('data-modal-action')], r = a.onClick ? a.onClick(ctrl) : undefined;
        if (r !== false) { ctrl.close(a.value); }
      });
      $(document).on('keydown.' + id, function (e) {
        if (e.key === 'Escape' && o.dismissible !== false) { ctrl.close(undefined); }
        if (e.key === 'Tab') {
          var f = $b.find(FOCUSABLE).filter(':visible'); if (!f.length) { return; }
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
      $('body').append($b).css('overflow', 'hidden');
      UC.icon.apply($b);
      var f0 = $b.find('[autofocus]')[0] || $b.find('.modal__body ' + FOCUSABLE)[0] || $b.find('.modal__footer .btn:last')[0] || $b.find('[data-modal-close]')[0];
      if (f0) { f0.focus(); }
      return ctrl;
    }
  };
  /** confirm({title, text, confirmLabel, cancelLabel, danger:true}) → Promise<boolean> */
  UI.confirm = function (o) {
    o = o || {};
    return UI.modal.open({
      title: o.title || t('common.confirm'), size: 'sm', html: o.text ? '<p class="text-2">' + esc(o.text) + '</p>' : '',
      actions: [{ label: o.cancelLabel || t('common.cancel'), variant: 'secondary', value: false }, { label: o.confirmLabel || t('common.confirm'), variant: o.danger ? 'danger' : 'primary', value: true }]
    }).closed.then(function (v) { return v === true; });
  };

  /** Placeholder card used by unbuilt pages (see <main data-stub>). */
  UI.stubCard = function (o) {
    return '<div class="card stub"><span class="stub__owner">' + UI.chip(o.owner || 'Dev ?', { tone: 'gold' }) + '</span><h1>' + esc(o.title || 'Coming soon') + '</h1>' +
      '<p class="text-2" style="margin-top:8px">This screen is not built yet. Open the Figma frame <strong>' + esc(o.figma || o.title || '') + '</strong> and the yellow developer note under it.</p></div>';
  };
})(jQuery, window);
