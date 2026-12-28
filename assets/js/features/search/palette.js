/* UniChat feature · global search palette · Dev 5 */
(function ($, w) {
  'use strict';
  var UC = w.UC, esc = UC.util.esc, t = UC.i18n.t;
  var SOURCES = [
    { collection: 'courses', type: 'course', icon: 'book', fields: ['title', 'name', 'code', 'courseCode', 'description', 'faculty'] },
    { collection: 'users', type: 'person', icon: 'user', fields: ['name', 'faculty', 'program', 'bio'] },
    { collection: 'groups', type: 'group', icon: 'users', fields: ['name', 'description', 'faculty', 'courseCode'] },
    { collection: 'posts', type: 'post', icon: 'chat', fields: ['title', 'body', 'text', 'content', 'authorName'] },
    { collection: 'announcements', type: 'announcement', icon: 'megaphone', fields: ['title', 'body', 'text', 'content', 'faculty'] },
    { collection: 'resources', type: 'file', icon: 'file', fields: ['title', 'name', 'filename', 'description', 'courseCode'] },
    { collection: 'events', type: 'event', icon: 'cal', fields: ['title', 'name', 'description', 'location', 'place', 'category'] },
    { collection: 'clubs', type: 'club', icon: 'users', fields: ['name', 'title', 'description', 'faculty'] },
    { collection: 'opportunities', type: 'opportunity', icon: 'brief', fields: ['title', 'company', 'organization', 'description', 'category'] },
    { collection: 'listings', type: 'listing', icon: 'bag', fields: ['title', 'description', 'category', 'condition'] }
  ];
  var current = [], active = -1, returnFocus = null, inputTimer;

  function loaded(name) {
    return UC.seed.names().indexOf(name) > -1 || UC.store.get('db:' + name, null) !== null;
  }

  function isVisible(source, row) {
    var me = UC.auth.current();
    if (!row || row.status === 'pending' || row.status === 'draft' || row.status === 'removed' ||
        row.status === 'archived' || row.hidden === true || row.deleted === true) { return false; }
    if (source.type === 'person') {
      return row.id !== (me && me.id) && (!row.privacy || row.privacy.appearInSearch !== false) &&
        (!row.privacy || row.privacy.profileVisibility !== 'private');
    }
    if (source.type === 'group' && (row.privacy === 'invite' || row.privacy === 'private')) {
      return !!me && ((row.members || []).some(function (m) { return (typeof m === 'string' ? m : m.id) === me.id; }) ||
        (row.invited || []).indexOf(me.id) > -1);
    }
    if ((row.visibility === 'private' || row.privacy === 'private') && row.authorId !== (me && me.id) && row.userId !== (me && me.id)) { return false; }
    return true;
  }

  function describe(source, row) {
    if (source.type === 'person') { return [row.role, row.faculty, row.program].filter(Boolean).join(' · '); }
    if (source.type === 'course') { return [row.code || row.courseCode, row.faculty].filter(Boolean).join(' · '); }
    return row.description || row.body || row.content || row.location || row.place || row.category || row.faculty || '';
  }

  function destination(source, row, term) {
    if (source.type === 'event') { return 'pages/campus/event-detail.html?id=' + encodeURIComponent(row.id); }
    if (source.type === 'club') { return 'pages/campus/club.html?id=' + encodeURIComponent(row.id); }
    if (source.type === 'listing') { return 'pages/campus/listing-detail.html?id=' + encodeURIComponent(row.id); }
    return 'pages/search/results.html?q=' + encodeURIComponent(term || row.title || row.name || '') + '&type=' + encodeURIComponent(source.type);
  }

  function all(term) {
    var query = String(term || '').trim().toLocaleLowerCase(), rows = [];
    SOURCES.forEach(function (source) {
      if (!loaded(source.collection)) { return; }
      UC.api._all(source.collection).forEach(function (row) {
        if (!isVisible(source, row)) { return; }
        var title = row.title || row.name || row.filename || row.code || row.courseCode || '';
        if (!title) { return; }
        var text = source.fields.map(function (field) { return row[field] || ''; }).join(' ').toLocaleLowerCase();
        if (query && text.indexOf(query) < 0) { return; }
        var rank = query && String(title).toLocaleLowerCase().indexOf(query) === 0 ? 2 : 1;
        rows.push({
          id: row.id, type: source.type, icon: source.icon, title: title,
          description: describe(source, row), faculty: row.faculty || '',
          date: row.createdAt || row.startAt || row.date || '',
          official: row.lane === 'official' || row.official === true || row.type === 'official',
          rank: rank, href: destination(source, row, term)
        });
      });
    });
    return rows;
  }

  function ranked(term, options) {
    options = options || {};
    var q = String(term || '').trim().toLocaleLowerCase();
    return all(q).filter(function (row) {
      return (!options.type || options.type === 'all' || row.type === options.type) &&
        (!options.faculty || row.faculty === options.faculty) &&
        (!options.date || !row.date || String(row.date).slice(0, 10) >= options.date);
    }).sort(function (a, b) {
      return (Number(b.official) - Number(a.official)) || (b.rank - a.rank) || String(b.date).localeCompare(String(a.date));
    });
  }

  function storeRecent(value) {
    var user = UC.auth.current(), key = user ? user.id : 'anon';
    UC.store.update('searchRecents', function (allRecent) {
      allRecent = allRecent || {};
      var list = allRecent[key] || [];
      allRecent[key] = [value].concat(list.filter(function (item) { return item.toLowerCase() !== value.toLowerCase(); })).slice(0, 6);
      return allRecent;
    }, {});
  }

  function recent() {
    var user = UC.auth.current(), allRecent = UC.store.get('searchRecents', {}) || {};
    return allRecent[user ? user.id : 'anon'] || [];
  }

  function makePalette() {
    if ($('#uc-search-palette').length) { return; }
    $('body').append(
      '<div class="search-palette" id="uc-search-palette" hidden>' +
        '<section class="search-palette__dialog" role="dialog" aria-modal="true" aria-labelledby="search-palette-title">' +
          '<h2 id="search-palette-title" class="sr-only">' + esc(t('search.palette.title')) + '</h2>' +
          '<div class="search-palette__search">' + UC.icon('search') +
            '<input class="search-palette__input" type="search" role="combobox" aria-autocomplete="list" aria-controls="search-palette-items" aria-expanded="true" autocomplete="off" placeholder="' + esc(t('search.palette.placeholder')) + '">' +
            '<button type="button" class="search-palette__close" data-action="search-close" aria-label="' + esc(t('search.palette.close')) + '">Esc</button>' +
          '</div>' +
          '<p class="search-palette__hint" id="search-palette-hint"></p>' +
          '<div class="search-palette__items" id="search-palette-items" role="listbox"></div>' +
          '<footer class="search-palette__footer"><span><kbd>Up</kbd><kbd>Down</kbd> ' + esc(t('search.palette.navigate')) + '</span><span><kbd>Enter</kbd> ' + esc(t('search.palette.open')) + '</span></footer>' +
        '</section>' +
      '</div>'
    );
  }

  function renderPalette(query) {
    var $items = $('#search-palette-items'), q = String(query || '').trim();
    active = -1;
    if (!q) {
      var recents = recent();
      $('#search-palette-hint').text(recents.length ? t('search.palette.recent') : t('search.palette.hint'));
      current = recents.map(function (value) {
        return { type: 'recent', icon: 'clock', title: value, description: t('search.palette.recentSearch'), href: 'pages/search/results.html?q=' + encodeURIComponent(value) };
      });
    } else {
      $('#search-palette-hint').text(t('search.palette.results'));
      current = ranked(q).slice(0, 7);
      if (current.length < 7) {
        current.push({ type: 'all', icon: 'search', title: t('search.palette.allResults', { query: q }), description: t('search.palette.allResultsHint'), href: 'pages/search/results.html?q=' + encodeURIComponent(q) });
      }
    }
    if (!current.length) { $items.html('<p class="search-palette__empty">' + esc(t('search.palette.noRecent')) + '</p>'); return; }
    $items.html(current.map(function (item, index) {
      return '<button type="button" role="option" aria-selected="false" class="search-palette__item" data-search-index="' + index + '">' +
        '<span class="search-palette__item-icon">' + UC.icon(item.icon) + '</span>' +
        '<span class="search-palette__item-copy"><span class="search-palette__item-title">' + esc(item.title) + '</span>' +
        '<span class="search-palette__item-subtitle">' + esc(item.description || t('search.palette.noDescription')) + '</span></span>' +
        '<span class="search-palette__item-type">' + esc(t('search.type.' + item.type)) + '</span></button>';
    }).join(''));
  }

  function select(index) {
    var item = current[index];
    if (!item) { return; }
    var searched = $('#uc-search-palette .search-palette__input').val().trim();
    if (searched) { storeRecent(searched); }
    close();
    w.location.href = UC.url(item.href);
  }

  function open() {
    makePalette();
    var $palette = $('#uc-search-palette');
    if (!$palette.prop('hidden')) { return; }
    returnFocus = document.activeElement;
    $palette.prop('hidden', false);
    $('#uc-search-palette .search-palette__input').val('').trigger('input').focus();
  }

  function close() {
    var $palette = $('#uc-search-palette');
    if (!$palette.length || $palette.prop('hidden')) { return; }
    $palette.prop('hidden', true);
    if (returnFocus && document.contains(returnFocus) && returnFocus.focus) { returnFocus.focus(); }
  }

  UC.search = {
    handled: true,
    results: function (query, options) { return ranked(query, options); },
    close: close
  };

  UC.ready(function () {
    makePalette();
    $(document).on('uc:lang', function () { $('#uc-search-palette').remove(); }); // rebuilt in the new language on next open
    $(document).on('uc:search:open', open)
      .on('click', '[data-action="search-close"]', close)
      .on('click', '#uc-search-palette', function (e) { if (e.target === this) { close(); } })
      .on('click', '#search-palette-items [data-search-index]', function () { select(+this.getAttribute('data-search-index')); })
      .on('keydown', '#uc-search-palette', function (e) {
        if (e.key === 'Tab') {
          var $focusables = $(this).find('input,button').filter(':visible:enabled');
          var index = $focusables.index(document.activeElement);
          if (e.shiftKey && index <= 0) { e.preventDefault(); $focusables.last().trigger('focus'); }
          else if (!e.shiftKey && index === $focusables.length - 1) { e.preventDefault(); $focusables.first().trigger('focus'); }
        }
      })
      .on('keydown', '#uc-search-palette .search-palette__input', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!current.length) { return; }
          active = (active + (e.key === 'ArrowDown' ? 1 : -1) + current.length) % current.length;
          $('#search-palette-items [data-search-index]').removeClass('is-active').attr('aria-selected', 'false').eq(active).addClass('is-active').attr('aria-selected', 'true');
        } else if (e.key === 'Enter') {
          e.preventDefault(); select(active < 0 ? 0 : active);
        } else if (e.key === 'Escape') {
          e.preventDefault(); close();
        }
      });
    $(document).on('input', '#uc-search-palette .search-palette__input', function () {
      var value = this.value;
      clearTimeout(inputTimer);
      inputTimer = setTimeout(function () { renderPalette(value); }, 150);
    });
  });
})(jQuery, window);
