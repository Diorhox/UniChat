/* UniChat feature · notifications center · Dev 5 */
(function ($, w) {
  'use strict';
  var UC = w.UC, esc = UC.util.esc, t = UC.i18n.t, user;
  var TYPE_ICONS = { official: 'shield', message: 'chat', group: 'users', deadline: 'clock', event: 'cal', moderation: 'flag', system: 'bell' };
  var TYPES = ['official', 'message', 'group', 'deadline', 'event', 'moderation', 'system'];

  function state() {
    return { tab: UC.util.qs.get('tab', 'all'), type: UC.util.qs.get('type', 'all') };
  }

  function notificationText(row, field) {
    var lang = UC.i18n.lang === 'sq' ? 'Sq' : 'En';
    return row[field + lang] || row[field] || '';
  }

  function typeText(type) {
    return t('notifications.type.' + type);
  }

  function bucket(date) {
    var today = new Date(), value = new Date(date);
    if (isNaN(value.getTime())) { return 'earlier'; }
    if (value.toDateString() === today.toDateString()) { return 'today'; }
    var yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (value.toDateString() === yesterday.toDateString()) { return 'yesterday'; }
    return (today.getTime() - value.getTime()) < 7 * 86400000 ? 'week' : 'earlier';
  }

  function time(date) {
    var value = new Date(date);
    return isNaN(value.getTime()) ? '' : UC.util.formatDate(value, { time: true });
  }

  function iconClass(type) {
    return 'notifications__icon' + (type === 'official' || type === 'moderation' ? ' notifications__icon--official' :
      type === 'event' || type === 'group' ? ' notifications__icon--event' : type === 'message' ? ' notifications__icon--message' : '');
  }

  function renderFilters() {
    var current = state();
    $('#notification-tabs').html(
      '<button type="button" class="notifications__tab' + (current.tab === 'all' ? ' is-active' : '') + '" data-tab="all" aria-pressed="' + (current.tab === 'all') + '">' + esc(t('notifications.all')) + '</button>' +
      '<button type="button" class="notifications__tab' + (current.tab === 'unread' ? ' is-active' : '') + '" data-tab="unread" aria-pressed="' + (current.tab === 'unread') + '">' + esc(t('notifications.unread')) + '</button>'
    );
    $('#notification-type').html('<option value="all">' + esc(t('notifications.type.all')) + '</option>' +
      TYPES.map(function (type) { return '<option value="' + type + '">' + esc(typeText(type)) + '</option>'; }).join('')).val(current.type);
  }

  function render(rows) {
    var current = state(), groups = { today: [], yesterday: [], week: [], earlier: [] };
    renderFilters();
    rows.filter(function (row) {
      return (current.tab !== 'unread' || !row.read) && (current.type === 'all' || row.type === current.type);
    }).forEach(function (row) {
      groups[bucket(row.createdAt)].push(row);
    });
    var order = ['today', 'yesterday', 'week', 'earlier'];
    var html = order.filter(function (key) { return groups[key].length; }).map(function (key) {
      return '<section class="notifications__day" aria-labelledby="notifications-' + key + '">' +
        '<h3 class="notifications__day-title" id="notifications-' + key + '">' + esc(t('notifications.day.' + key)) + '</h3>' +
        groups[key].map(function (row) {
          var href = UC.util.safeNext(row.target) ? UC.url(row.target) : '';
          var title = notificationText(row, 'title'), body = notificationText(row, 'body'), unread = !row.read;
          var content = '<span class="' + iconClass(row.type) + '">' + UC.icon(TYPE_ICONS[row.type] || 'bell') + '</span>' +
            '<span class="notifications__content"><span class="notifications__title">' + (unread ? '<span class="notifications__dot" aria-label="' + esc(t('notifications.unread')) + '"></span>' : '') + esc(title) + '</span>' +
            (body ? '<span class="notifications__body">' + esc(body) + '</span>' : '') + '</span>' +
            '<time class="notifications__time" datetime="' + esc(row.createdAt) + '">' + esc(time(row.createdAt)) + '</time>';
          return href ?
            '<a class="notifications__item' + (unread ? ' is-unread' : '') + '" href="' + esc(href) + '" data-notification-id="' + esc(row.id) + '">' + content + '</a>' :
            '<article class="notifications__item' + (unread ? ' is-unread' : '') + '" data-notification-id="' + esc(row.id) + '">' + content + '</article>';
        }).join('') + '</section>';
    }).join('');
    $('#notification-list').html(html || '<div class="notifications__empty">' + UC.ui.empty({
      icon: current.tab === 'unread' ? 'checkcircle' : 'bell',
      title: t(current.tab === 'unread' ? 'notifications.emptyUnreadTitle' : 'notifications.emptyTitle'),
      text: t(current.tab === 'unread' ? 'notifications.emptyUnreadText' : 'notifications.emptyText')
    }).replace(/^<div class="state"/, '<div class="state notifications__empty-state"'));
  }

  function load() {
    UC.ui.state('#notification-list', 'loading', { count: 3 });
    UC.api.collection('notifications').list({ where: { userId: user.id }, sort: '-createdAt' })
      .then(render)
      .catch(function (error) {
        console.error('[UniChat notifications] could not load notifications', error);
        UC.ui.state('#notification-list', 'error', { text: t('notifications.loadError') });
      });
  }

  function prefs() {
    var all = UC.store.get('notificationPrefs', {}) || {};
    return all[user.id] || { quietHours: false, events: true, community: true };
  }

  function renderPrefs() {
    var current = prefs();
    $('[data-pref]').each(function () { $(this).prop('checked', current[this.getAttribute('data-pref')] !== false); });
  }

  function seedInitialNotifications() {
    if (UC.store.get('notificationSeedV1', false)) { return; }
    if (!UC.api._all('notifications').length) {
      UC.api._set('notifications', UC.util.clone(UC.seed.get('notifications')));
    }
    UC.store.set('notificationSeedV1', true);
    UC.shell.setBadge('notifications', UC.notify.count());
  }

  UC.ready(function () {
    user = UC.auth.current();
    seedInitialNotifications();
    renderFilters();
    renderPrefs();
    load();
    $('#page-content').on('click', '[data-tab]', function () {
      UC.util.qs.set({ tab: this.getAttribute('data-tab'), page: null });
      renderFilters(); load();
    }).on('change', '#notification-type', function () {
      UC.util.qs.set({ type: this.value === 'all' ? null : this.value });
      renderFilters(); load();
    }).on('click', '[data-action="mark-all-read"]', function () {
      UC.notify.markAll();
      UC.ui.toast(t('notifications.markedAll'), { type: 'success' });
    }).on('click', '[data-notification-id]', function () {
      UC.notify.markRead(this.getAttribute('data-notification-id'));
    }).on('click', '[data-action="retry"]', load)
      .on('change', '[data-pref]', function () {
        var key = this.getAttribute('data-pref'), value = this.checked;
        UC.store.update('notificationPrefs', function (all) {
          all = all || {};
          all[user.id] = $.extend({}, all[user.id] || prefs(), { [key]: value });
          return all;
        }, {});
        UC.ui.toast(t('notifications.preferenceSaved'), { type: 'success' });
      });
    $(document).on('uc:notify', load).on('uc:lang', function () { renderPrefs(); load(); });
  });
})(jQuery, window);
