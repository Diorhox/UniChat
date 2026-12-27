(function ($, UC) {
  'use strict';
  UC.auth.define('submitCampusEvent', ['student', 'professor', 'staff', 'council']);
  UC.ready(function () {
    var $root = $('#events-root');
    if (!$root.length) { return; }
    var eventApi = UC.api.collection('events');
    var user = UC.auth.current() || {};
    var t = UC.i18n.t;
    var categories = ['academic', 'social', 'workshop', 'career', 'culture'];
    var covers = ['lavender', 'peach', 'mint', 'sky', 'lilac'];

    function esc(value) { return UC.util.esc(value); }
    function i(key, values) { return t('campusEvents.' + key, values); }
    function paint(html) { $root.html(html); UC.icon.apply($root); }
    function canApprove() { return UC.auth.can('createEvent'); }
    function canSubmit() { return UC.auth.can('submitCampusEvent'); }
    function canView(event) {
      var owner = event.organizerId === user.id;
      var privileged = canApprove();
      return (event.status !== 'pending' || owner || privileged) &&
        (event.visibility !== 'private' || owner || privileged);
    }
    function formatRange(event) {
      return UC.util.formatDate(event.start, { weekday: true, year: true }) + ' · ' +
        UC.util.formatTime(event.start) + '–' + UC.util.formatTime(event.end);
    }
    function coverClass(value) { return covers.indexOf(value) > -1 ? value : 'lavender'; }
    function draftKey() { return 'eventDraft:' + (user.id || 'anon'); }
    function categoryOptions(selected) {
      return categories.map(function (category) {
        return '<option value="' + category + '"' + (category === selected ? ' selected' : '') + '>' +
          esc(i('categories.' + category)) + '</option>';
      }).join('');
    }
    function pageHeader(title, subtitle, action) {
      return '<header class="campus-events__page-head"><div><h1>' + esc(title) + '</h1><p>' + esc(subtitle) +
        '</p></div>' + (action || '') + '</header>';
    }
    function button(label, action, cls, data) {
      return '<button type="button" class="btn ' + (cls || 'btn--secondary') + '" data-action="' + action + '"' +
        (data || '') + '>' + esc(label) + '</button>';
    }
    function urlFor(path, id) {
      return path + (id ? '?id=' + encodeURIComponent(id) : '');
    }
    function currentPage() {
      if (location.pathname.indexOf('event-create.html') > -1) { return 'create'; }
      if (location.pathname.indexOf('event-detail.html') > -1) { return 'detail'; }
      return 'list';
    }
    function loading(title) {
      paint('<div class="campus-events__loading" role="status">' + esc(title) + '</div>');
    }
    function error(title, retryAction) {
      paint('<section class="campus-events__state"><h2>' + esc(title) + '</h2>' +
        button(i('errors.retry'), retryAction, 'btn--secondary') + '</section>');
    }
    function card(event) {
      var detail = urlFor('event-detail.html', event.id);
      var cat = i('categories.' + event.category);
      return '<article class="campus-events__event-card campus-events__event-card--' + coverClass(event.cover) + '">' +
        '<a class="campus-events__event-cover" href="' + detail + '" aria-label="' + esc(event.title) + '">' +
        '<span class="campus-events__date-tile"><strong>' + esc(new Date(event.start).toLocaleDateString(UC.util.locale(), { day: '2-digit' })) +
        '</strong><span>' + esc(new Date(event.start).toLocaleDateString(UC.util.locale(), { month: 'short' })) + '</span></span>' +
        '<span class="campus-events__category">' + esc(cat) + '</span>' +
        (event.status === 'pending' ? '<span class="campus-events__pending-badge">' + esc(i('list.pendingApproval')) + '</span>' : '') +
        '</a>' +
        '<div class="campus-events__event-copy"><h2><a href="' + detail + '">' + esc(event.title) + '</a></h2>' +
        '<p class="campus-events__event-date"><span data-icon="cal"></span>' + esc(formatRange(event)) + '</p>' +
        '<p class="campus-events__event-place"><span data-icon="pin"></span>' + esc(event.location || i('list.location')) + '</p>' +
        '<div class="campus-events__event-meta"><span>' + esc(event.organizer) + '</span><span>' +
        esc(i('list.attending', { n: event.going || 0 })) + '</span></div>' +
        '<a class="campus-events__event-link" href="' + detail + '">' + esc(i('list.viewEvent')) + ' <span aria-hidden="true">→</span></a>' +
        '</div></article>';
    }
    function eventState(rows) {
      var tab = UC.util.qs.get('tab', 'upcoming');
      var category = UC.util.qs.get('category', 'all');
      var q = UC.util.qs.get('q', '');
      var view = UC.util.qs.get('view', 'list');
      var now = Date.now();
      rows = rows.filter(function (event) {
        var past = new Date(event.end).getTime() < now;
        var mine = (event.rsvps || {})[user.id];
        var inTab = tab === 'past' ? past : tab === 'going' ? mine === 'going' :
          tab === 'interested' ? mine === 'interested' : !past;
        var inCategory = category === 'all' || event.category === category;
        var search = (event.title + ' ' + event.description + ' ' + event.location + ' ' + event.organizer).toLowerCase();
        return inTab && inCategory && search.indexOf(q.toLowerCase()) > -1;
      }).sort(function (a, b) {
        return (new Date(a.start) - new Date(b.start)) * (tab === 'past' ? -1 : 1);
      });
      return { rows: rows, tab: tab, category: category, q: q, view: view };
    }
    function eventList(rows) {
      if (!rows.length) {
        return '<section class="campus-events__state"><h2>' + esc(i('list.emptyTitle')) + '</h2><p>' +
          esc(i('list.emptyBody')) + '</p></section>';
      }
      return '<div class="campus-events__grid">' + rows.map(card).join('') + '</div>';
    }
    function calendar(rows) {
      var dateCells = [];
      var firstWeekday = new Date(2026, 11, 1).getDay();
      var offset = (firstWeekday + 6) % 7;
      var monthRows = rows.filter(function (event) {
        var date = new Date(event.start);
        return date.getFullYear() === 2026 && date.getMonth() === 11;
      });
      for (var blank = 0; blank < offset; blank += 1) {
        dateCells.push('<div class="campus-events__calendar-day is-blank" aria-hidden="true"></div>');
      }
      for (var day = 1; day <= 31; day += 1) {
        var dayEvents = monthRows.filter(function (event) {
          var date = new Date(event.start);
          return date.getDate() === day;
        });
        dateCells.push('<div class="campus-events__calendar-day' + (dayEvents.length ? ' has-events' : '') + '">' +
          '<span>' + day + '</span>' + dayEvents.map(function (event) {
            return '<a href="' + urlFor('event-detail.html', event.id) + '">' + esc(event.title) + '</a>';
          }).join('') + '</div>');
      }
      while (dateCells.length % 7) { dateCells.push('<div class="campus-events__calendar-day is-blank" aria-hidden="true"></div>'); }
      return '<section class="campus-events__calendar"><h2>' + esc(i('list.calendarTitle')) + '</h2>' +
        '<div class="campus-events__calendar-grid">' + ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(function (day) {
          return '<div class="campus-events__calendar-weekday">' + esc(i('list.weekdays.' + day)) + '</div>';
        }).join('') + dateCells.join('') + '</div></section>';
    }
    function mapView(rows) {
      return '<section class="campus-events__map-layout"><div class="campus-events__map-list">' +
        (rows.length ? rows.map(function (event) {
          return '<button type="button" class="campus-events__map-row" data-action="select-pin" data-event-id="' +
            esc(event.id) + '"><strong>' + esc(event.title) + '</strong><span>' + esc(formatRange(event)) + '</span></button>';
        }).join('') : '<p>' + esc(i('list.emptyBody')) + '</p>') + '</div><div class="campus-events__map">' +
        '<div class="campus-events__map-water"></div><div class="campus-events__map-road campus-events__map-road--one"></div>' +
        '<div class="campus-events__map-road campus-events__map-road--two"></div><div class="campus-events__map-label campus-events__map-label--one">FIEK</div>' +
        '<div class="campus-events__map-label campus-events__map-label--two">Prishtina</div>' +
        rows.map(function (event, index) {
          var pos = event.position || { x: 50 + index * 7, y: 45 + index * 6 };
          return '<button type="button" class="campus-events__pin" data-action="select-pin" data-event-id="' + esc(event.id) +
            '" style="left:' + Number(pos.x) + '%;top:' + Number(pos.y) + '%" aria-label="' + esc(event.title) + '">' + (index + 1) + '</button>';
        }).join('') + '<div class="campus-events__map-card" aria-live="polite"><strong>' + esc(i('list.mapTitle')) +
        '</strong><span>' + esc(i('list.mapHint')) + '</span></div></div></section>';
    }
    function renderList(rows) {
      var state = eventState(rows);
      var tabs = ['upcoming', 'going', 'interested', 'past'];
      var chips = ['all'].concat(categories);
      var action = canSubmit() ? '<a class="btn btn--primary" href="event-create.html"><span data-icon="plus"></span>' +
        esc(i('list.create')) + '</a>' : '';
      var body = state.view === 'map' ? mapView(state.rows) :
        state.view === 'calendar' ? calendar(state.rows) : eventList(state.rows);
      paint(pageHeader(i('list.title'), i('list.subtitle'), action) +
        '<div class="campus-events__toolbar"><label class="campus-events__search"><span data-icon="search"></span><span class="campus-events__sr-only">' +
        esc(i('list.search')) + '</span><input type="search" name="event-search" value="' + esc(state.q) + '" placeholder="' +
        esc(i('list.search')) + '" data-action="event-search"></label><div class="campus-events__view-toggle">' +
        ['list', 'calendar', 'map'].map(function (v) {
          return '<button type="button" data-action="event-view" data-view="' + v + '" class="' +
            (state.view === v ? 'is-active' : '') + '">' + esc(i('list.' + v)) + '</button>';
        }).join('') + '</div></div><div class="campus-events__chips" aria-label="' + esc(i('list.all')) + '">' +
        chips.map(function (c) {
          var label = c === 'all' ? i('list.all') : i('categories.' + c);
          return '<button type="button" data-action="event-category" data-category="' + c + '" class="campus-events__chip ' +
            (state.category === c ? 'is-active' : '') + '">' + esc(label) + '</button>';
        }).join('') + '</div><nav class="campus-events__tabs" aria-label="' + esc(i('list.title')) + '">' +
        tabs.map(function (tab) {
          return '<button type="button" data-action="event-tab" data-tab="' + tab + '" class="' +
            (state.tab === tab ? 'is-active' : '') + '" aria-current="' + (state.tab === tab ? 'page' : 'false') +
            '">' + esc(i('list.' + tab)) + '</button>';
        }).join('') + '</nav><div class="campus-events__results-count">' +
        esc(i('list.eventsCount', { n: state.rows.length })) + '</div><div id="events-results">' + body + '</div>');
    }
    function renderListFromApi() {
      loading(i('list.title'));
      eventApi.list({ sort: 'start' }).then(function (rows) {
        renderList(rows.filter(canView));
      }).catch(function () {
        error(i('list.errorTitle'), 'retry-events');
      });
    }
    function detail(event) {
      if (!event) { error(i('detail.errorTitle'), 'retry-events'); return; }
      var mine = (event.rsvps || {})[user.id] || '';
      var comments = event.comments || [];
      var people = UC.api._all('users');
      var isOwner = user.id === event.organizerId;
      var agenda = (event.agenda || []).map(function (entry) { return '<li>' + esc(entry) + '</li>'; }).join('');
      var commentHtml = comments.length ? comments.map(function (comment) {
        var person = people.filter(function (p) { return p.id === comment.userId; })[0] || {};
        return '<article class="campus-events__comment"><span class="campus-events__avatar">' +
          esc(UC.util.initials(person.name || '')) + '</span><div><strong>' + esc(person.name || '') +
          '</strong><p>' + esc(comment.text) + '</p><small>' + esc(UC.util.formatDate(comment.createdAt, { time: true })) +
          '</small></div></article>';
      }).join('') : '<p class="campus-events__muted">' + esc(i('detail.noComments')) + '</p>';
      var canJoin = !event.capacity || event.going < event.capacity || !!mine;
      var pending = event.status === 'pending';
      paint('<a class="campus-events__back" href="events.html">← ' + esc(i('detail.back')) + '</a>' +
        '<div class="campus-events__detail-layout"><div class="campus-events__detail-main">' +
        '<section class="campus-events__detail-hero campus-events__detail-hero--' + coverClass(event.cover) + '">' +
        '<span class="campus-events__category">' + esc(i('categories.' + event.category)) + '</span><h1>' + esc(event.title) +
        '</h1><p>' + esc(event.description) + '</p></section><div class="campus-events__detail-facts">' +
        '<article><span data-icon="cal"></span><div><small>' + esc(i('detail.date')) + '</small><strong>' +
        esc(formatRange(event)) + '</strong></div></article><article><span data-icon="pin"></span><div><small>' +
        esc(i('detail.location')) + '</small><strong>' + esc(event.location || i('list.location')) +
        '</strong></div></article></div><section class="campus-events__panel"><h2>' + esc(i('detail.about')) +
        '</h2><p>' + esc(event.description) + '</p></section>' +
        (agenda ? '<section class="campus-events__panel"><h2>' + esc(i('detail.agenda')) + '</h2><ol>' + agenda + '</ol></section>' : '') +
        '<section class="campus-events__panel"><h2>' + esc(i('detail.comments')) + '</h2>' +
        '<form class="campus-events__comment-form" data-form="comment"><label class="campus-events__sr-only" for="event-comment">' +
        esc(i('detail.commentPlaceholder')) + '</label><input id="event-comment" name="comment" required maxlength="500" placeholder="' +
        esc(i('detail.commentPlaceholder')) + '"><button class="btn btn--primary" type="submit">' + esc(i('detail.postComment')) +
        '</button></form><div class="campus-events__comments">' + commentHtml + '</div></section></div>' +
        '<aside class="campus-events__detail-side"><section class="campus-events__panel campus-events__rsvp">' +
        '<h2>' + esc(i('detail.goingCount', { n: event.going || 0 })) + '</h2><p>' +
        esc(i('detail.interestedCount', { n: event.interested || 0 })) + '</p>' +
        (pending ? '<p class="campus-events__pending-note">' + esc(i('detail.pendingApproval')) + '</p>' :
          (canJoin ? button(mine === 'going' ? i('detail.going') : i('detail.rsvpNone'), 'rsvp', 'btn--primary') : '<p>' + esc(i('detail.full')) + '</p>') +
          button(i('detail.interested'), 'rsvp-interested', 'btn--secondary', ' data-status="interested"')) +
        '<p class="campus-events__muted">' + esc(i('detail.organizer')) + '</p><strong>' + esc(event.organizer) + '</strong>' +
        (isOwner ? '<p class="campus-events__owner-note">' + esc(i('detail.owner')) + '</p>' : '') +
        (pending && canApprove() ? button(i('detail.approve'), 'approve-event', 'btn--primary', ' data-event-id="' + esc(event.id) + '"') : '') +
        button(i('detail.addCalendar'), 'add-calendar', 'btn--secondary', ' data-event-id="' + esc(event.id) + '"') +
        button(i('detail.share'), 'share-event', 'btn--secondary', ' data-event-id="' + esc(event.id) + '"') +
        '</section></aside></div>');
      $root.find('[data-action="rsvp"]').attr('data-status', mine === 'going' ? 'interested' : 'going');
      if (mine === 'interested') {
        $root.find('[data-action="rsvp"]').attr('data-status', 'none').text(i('detail.interested'));
      }
      $root.find('[data-action="rsvp-interested"]').attr('data-status', mine === 'interested' ? 'none' : 'interested');
    }
    function renderDetail() {
      var id = UC.util.qs.get('id');
      if (!id) { error(i('detail.errorTitle'), 'retry-events'); return; }
      loading(i('list.title'));
      eventApi.get(id).then(function (event) {
        if (!canView(event)) { error(i('errors.missing'), 'retry-events'); return; }
        detail(event);
      }).catch(function () { error(i('detail.errorTitle'), 'retry-events'); });
    }
    function formMarkup() {
      var draft = UC.store.get(draftKey(), {});
      var defaults = {
        title: '', category: 'academic', organizer: user.name || '', eventType: 'community', date: '', start: '10:00',
        end: '11:00', location: '', description: '', cover: 'lavender', capacity: '', visibility: 'public'
      };
      Object.keys(defaults).forEach(function (key) { if (draft[key] != null) { defaults[key] = draft[key]; } });
      function input(name, label, type, required, placeholder) {
        return '<label class="campus-events__field">' + esc(i('create.' + label)) +
          '<input name="' + name + '" type="' + type + '"' + (required ? ' required' : '') +
          (placeholder ? ' placeholder="' + esc(i('create.' + placeholder)) + '"' : '') +
          ' value="' + esc(defaults[name]) + '"></label>';
      }
      if (!canSubmit()) {
        paint(pageHeader(i('create.title'), i('create.subtitle')) + '<section class="campus-events__state">' +
          '<p>' + esc(i('create.permission')) + '</p></section>');
        return;
      }
      var colors = covers.map(function (c) {
        return '<label class="campus-events__cover-option campus-events__cover-option--' + c + '"><input type="radio" name="cover" value="' +
          c + '"' + (defaults.cover === c ? ' checked' : '') + '><span class="campus-events__sr-only">' +
          esc(i('create.coverColors.' + c)) + '</span></label>';
      }).join('');
      paint('<a class="campus-events__back" href="events.html">← ' + esc(i('detail.back')) + '</a>' +
        pageHeader(i('create.title'), i('create.subtitle')) + '<div class="campus-events__create-layout">' +
        '<form class="campus-events__form campus-events__panel" data-form="create-event" novalidate>' +
        input('title', 'eventTitle', 'text', true, 'titlePlaceholder') +
        '<label class="campus-events__field">' + esc(i('create.category')) + '<select name="category">' + categoryOptions(defaults.category) + '</select></label>' +
        input('organizer', 'organizer', 'text', true) +
        '<div class="campus-events__field-row">' + input('date', 'date', 'date', true) +
        input('start', 'start', 'time', true) + input('end', 'end', 'time', true) + '</div>' +
        input('location', 'place', 'text', true, 'placePlaceholder') +
        '<label class="campus-events__field">' + esc(i('create.description')) + '<textarea name="description" rows="4" placeholder="' +
        esc(i('create.descriptionPlaceholder')) + '">' + esc(defaults.description) + '</textarea></label>' +
        '<fieldset class="campus-events__visibility"><legend>' + esc(i('create.eventType')) +
        '</legend><label><input type="radio" name="eventType" value="community"' +
        (defaults.eventType === 'community' ? ' checked' : '') + '><span>' + esc(i('create.communityEvent')) +
        '</span></label><label><input type="radio" name="eventType" value="official"' +
        (defaults.eventType === 'official' ? ' checked' : '') + '><span>' + esc(i('create.officialEvent')) +
        '</span></label></fieldset>' +
        '<fieldset class="campus-events__cover-field"><legend>' + esc(i('create.cover')) + '</legend>' + colors + '</fieldset>' +
        '<div class="campus-events__field-row"><label class="campus-events__check"><input name="registration" type="checkbox"' +
        (draft.registration ? ' checked' : '') + '><span>' + esc(i('create.registration')) + '</span></label>' +
        '<label class="campus-events__field">' + esc(i('create.capacity')) + '<input name="capacity" type="number" min="1" value="' +
        esc(defaults.capacity) + '"></label></div><fieldset class="campus-events__visibility"><legend>' +
        esc(i('create.visibility')) + '</legend><label><input type="radio" name="visibility" value="public"' +
        (defaults.visibility === 'public' ? ' checked' : '') + '><span>' + esc(i('create.public')) +
        '</span></label><label><input type="radio" name="visibility" value="private"' +
        (defaults.visibility === 'private' ? ' checked' : '') + '><span>' + esc(i('create.private')) +
        '</span></label></fieldset><div class="campus-events__form-actions">' +
        button(i('create.cancel'), 'cancel-create', 'btn--secondary') + button(i('create.saveDraft'), 'save-draft', 'btn--secondary') +
        '<button type="submit" class="btn btn--primary">' + esc(i('create.publish')) + '</button></div>' +
        '<p class="campus-events__form-error" role="alert" hidden></p></form>' +
        '<aside class="campus-events__preview"><h2>' + esc(i('create.preview')) + '</h2><div id="event-preview"></div></aside></div>');
      updatePreview();
    }
    function updatePreview() {
      var $form = $root.find('[data-form="create-event"]');
      if (!$form.length) { return; }
      var data = {};
      $form.serializeArray().forEach(function (field) { data[field.name] = field.value; });
      var title = data.title || i('create.titlePlaceholder');
      var date = data.date ? UC.util.formatDate(data.date, { year: true }) + ' · ' + (data.start || '') : i('create.date');
      $('#event-preview').html('<article class="campus-events__event-card campus-events__event-card--' + coverClass(data.cover || 'lavender') +
        '"><div class="campus-events__event-cover"><span class="campus-events__category">' +
        esc(i('categories.' + (data.category || 'academic'))) + '</span></div><div class="campus-events__event-copy"><h2>' +
        esc(title) + '</h2><p>' + esc(date) + '</p><p>' + esc(data.location || i('create.placePlaceholder')) +
        '</p><span>' + esc(data.organizer || user.name || '') + '</span></div></article>');
    }
    function collectForm() {
      var data = {};
      $root.find('[data-form="create-event"]').serializeArray().forEach(function (field) { data[field.name] = field.value; });
      data.registration = $root.find('[name="registration"]').is(':checked');
      data.cover = $root.find('[name="cover"]:checked').val() || 'lavender';
      return data;
    }
    function publish(form) {
      var message = '';
      if (!form.title || !form.organizer || !form.date || !form.start || !form.end || !form.category) {
        message = i('create.required');
      } else {
        var start = new Date(form.date + 'T' + form.start);
        var end = new Date(form.date + 'T' + form.end);
        if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) { message = i('create.invalidDate'); }
        else if (!form.location || !form.location.trim()) { message = i('create.invalidPlace'); }
        else if (form.capacity && (!/^\d+$/.test(form.capacity) || parseInt(form.capacity, 10) < 1)) { message = i('create.invalidCapacity'); }
        else {
          var isPending = form.eventType === 'official' && !canApprove();
          var payload = {
            title: form.title.trim(), category: form.category, organizer: form.organizer.trim(),
            organizerId: user.id, authorId: user.id, start: start.toISOString(), end: end.toISOString(), location: form.location.trim(),
            description: form.description || '', cover: form.cover, visibility: form.visibility || 'public',
            eventType: form.eventType || 'community', status: isPending ? 'pending' : 'published',
            registration: !!form.registration, capacity: parseInt(form.capacity, 10) || 0,
            going: 0, interested: 0, rsvps: {}, agenda: [], comments: []
          };
          eventApi.create(payload).then(function (created) {
            UC.store.remove(draftKey());
            var notice = created.status === 'pending' ? i('create.pending') : i('create.created');
            UC.notify.add({ type: 'event', preferenceGroup: 'events', title: notice, body: created.title, target: urlFor('event-detail.html', created.id) });
            if (created.status === 'pending') {
              UC.api._all('users').filter(function (recipient) {
                return recipient.id !== user.id && UC.auth.can('createEvent', recipient);
              }).forEach(function (recipient) {
                UC.notify.add({ type: 'event', preferenceGroup: 'events', userId: recipient.id, title: i('create.pendingReview'), body: created.title,
                  target: urlFor('event-detail.html', created.id) });
              });
            }
            location.href = urlFor('event-detail.html', created.id);
          }).catch(function () {
            $root.find('.campus-events__form-error').text(i('create.errorTitle')).prop('hidden', false);
          });
          return;
        }
      }
      $root.find('.campus-events__form-error').text(message).prop('hidden', false);
    }

    function render() {
      var page = currentPage();
      if (page === 'create') { formMarkup(); return; }
      if (page === 'detail') { renderDetail(); return; }
      renderListFromApi();
    }
    function refreshResults() {
      var focusName = document.activeElement && document.activeElement.name;
      var cursor = document.activeElement && document.activeElement.selectionStart;
      var rows = UC.api._all('events').filter(canView);
      renderList(rows);
      if (focusName) {
        var $focus = $root.find('[name="' + focusName + '"]');
        $focus.trigger('focus');
        if (cursor != null && $focus[0].setSelectionRange) { $focus[0].setSelectionRange(cursor, cursor); }
      }
    }
    $('#page-content').on('click', '[data-action]', function (event) {
      var $target = $(this), action = $target.data('action');
      if (action === 'event-tab') {
        UC.util.qs.set({ tab: $target.data('tab') });
        refreshResults();
      } else if (action === 'event-category') {
        UC.util.qs.set({ category: $target.data('category') === 'all' ? '' : $target.data('category') });
        refreshResults();
      } else if (action === 'event-view') {
        UC.util.qs.set({ view: $target.data('view') });
        refreshResults();
      } else if (action === 'retry-events') {
        render();
      } else if (action === 'approve-event' && canApprove()) {
        eventApi.update($target.data('event-id'), { status: 'published' }).then(function (approved) {
          if (approved.organizerId && approved.organizerId !== user.id) {
            UC.notify.add({ type: 'event', preferenceGroup: 'events', userId: approved.organizerId,
              title: i('detail.approved'), body: approved.title, target: urlFor('event-detail.html', approved.id) });
          }
          detail(approved);
        }).catch(function () { error(i('detail.errorTitle'), 'retry-events'); });
      } else if (action === 'select-pin') {
        var id = $target.data('event-id');
        $root.find('.campus-events__map-row').removeClass('is-selected');
        $root.find('.campus-events__map-row[data-event-id="' + id + '"]').addClass('is-selected');
        $root.find('.campus-events__pin').removeClass('is-selected');
        $root.find('.campus-events__pin[data-event-id="' + id + '"]').addClass('is-selected');
        var selected = UC.api._all('events').filter(function (e) { return e.id === id; })[0];
        if (selected) {
          $root.find('.campus-events__map-card').html('<strong>' + esc(selected.title) + '</strong><span>' +
            esc(formatRange(selected)) + ' · ' + esc(selected.location) + '</span><a href="' +
            urlFor('event-detail.html', selected.id) + '">' + esc(i('list.viewEvent')) + '</a>');
        }
      } else if (action === 'rsvp' || action === 'rsvp-interested') {
        event.preventDefault();
        var id = UC.util.qs.get('id'), next = $target.attr('data-status');
        eventApi.get(id).then(function (row) {
          var rsvps = row.rsvps || {};
          var old = rsvps[user.id] || '';
          if (old === next) { next = 'none'; }
          if (old === 'going') { row.going = Math.max(0, (row.going || 0) - 1); }
          if (old === 'interested') { row.interested = Math.max(0, (row.interested || 0) - 1); }
          if (next === 'going') { row.going = (row.going || 0) + 1; }
          if (next === 'interested') { row.interested = (row.interested || 0) + 1; }
          if (next === 'none') { delete rsvps[user.id]; } else { rsvps[user.id] = next; }
          row.rsvps = rsvps;
          return eventApi.update(row.id, { going: row.going, interested: row.interested, rsvps: rsvps }).then(function (updated) {
            if (updated.organizerId && updated.organizerId !== user.id) {
              UC.notify.add({ type: 'event', preferenceGroup: 'events', userId: updated.organizerId, title: updated.title, body: user.name || '', target: urlFor('event-detail.html', updated.id) });
            }
            detail(updated);
          });
        }).catch(function () { error(i('detail.errorTitle'), 'retry-events'); });
      } else if (action === 'add-calendar') {
        eventApi.get($target.data('event-id')).then(function (row) {
          UC.ics.download([{ title: row.title, start: row.start, end: row.end, location: row.location, description: row.description }]);
        }).catch(function () { error(i('detail.errorTitle'), 'retry-events'); });
      } else if (action === 'share-event') {
        var shareUrl = location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(shareUrl); }
        UC.ui.toast(i('detail.shareDone'), { type: 'success' });
      } else if (action === 'save-draft') {
        event.preventDefault();
        UC.store.set(draftKey(), collectForm());
        UC.ui.toast(i('create.saved'), { type: 'success' });
      } else if (action === 'cancel-create') {
        location.href = 'events.html';
      }
    });
    $('#page-content').on('input', '[data-action="event-search"]', UC.util.debounce(function () {
      UC.util.qs.set({ q: this.value });
      refreshResults();
    }, 180));
    $('#page-content').on('input change', '[data-form="create-event"] input, [data-form="create-event"] textarea, [data-form="create-event"] select', function () {
      updatePreview();
      var form = collectForm();
      UC.store.set(draftKey(), form);
    });
    $('#page-content').on('submit', '[data-form="create-event"]', function (event) {
      event.preventDefault();
      publish(collectForm());
    });
    $('#page-content').on('submit', '[data-form="comment"]', function (event) {
      event.preventDefault();
      var id = UC.util.qs.get('id'), text = String($root.find('[name="comment"]').val() || '').trim();
      if (!text) { return; }
      eventApi.get(id).then(function (row) {
        var comments = row.comments || [];
        comments.push({ id: UC.util.uid('cm'), userId: user.id, text: text, createdAt: UC.util.isoNow() });
        return eventApi.update(id, { comments: comments });
      }).then(detail).catch(function () { error(i('detail.errorTitle'), 'retry-events'); });
    });
    $(document).on('uc:lang', render);
    render();
  });
})(jQuery, window.UC);
