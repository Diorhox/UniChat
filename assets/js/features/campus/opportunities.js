(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $page = $('#page-content'), $result = $('#opportunity-results'), $tabs = $('#opportunity-tabs');
    var t = UC.i18n.t, esc = UC.util.esc, qs = UC.util.qs;
    var categories = ['all', 'Internships', 'Jobs', 'Scholarships', 'Exchange', 'Competitions'];
    var tab = 'all', q = '', filters = { paid: false, remote: false, official: false, year: '' }, rows = [];
    function readUrl() {
      var v = qs.get('tab', 'all'); tab = v === 'saved' || categories.indexOf(v) > -1 ? v : 'all';
      q = qs.get('q', '');
      filters.paid = qs.get('paid') === '1'; filters.remote = qs.get('remote') === '1'; filters.official = qs.get('official') === '1'; filters.year = qs.get('year', '');
    }
    function labelCategory(c) { return t('campusOpportunities.category.' + c); }
    function yearLabel(value) { return value === 'All years' ? t('campusOpportunities.allYears') : value; }
    function renderTabs() {
      $tabs.html(categories.map(function (k) { return '<button type="button" class="cc-chip' + (tab === k ? ' is-active' : '') + '" data-tab="' + esc(k) + '" aria-pressed="' + (tab === k) + '">' + esc(labelCategory(k)) + '</button>'; }).join(''));
    }
    function savedIds() { return UC.bookmarks.list('opportunity').map(function (b) { return b.id; }); }
    function render() {
      renderTabs();
      $('#opportunity-search').val(q);
      $('[data-filter]').each(function () { $(this).prop('checked', !!filters[this.getAttribute('data-filter')]); });
      $('#opportunity-year').val(filters.year);
      var saved = savedIds(), list = rows.filter(function (o) {
        var search = (o.title + ' ' + o.organization + ' ' + o.description + ' ' + o.location).toLowerCase();
        return (tab === 'saved' ? saved.indexOf(o.id) > -1 : tab === 'all' || o.category === tab) &&
          (!q || search.indexOf(q.toLowerCase()) > -1) && (!filters.paid || o.paid) && (!filters.remote || o.remote) &&
          (!filters.official || o.official) && (!filters.year || o.year === 'All years' || Number(o.year.replace('+', '')) <= Number(filters.year));
      });
      list.sort(function (a, b) { return String(a.deadline).localeCompare(String(b.deadline)); });
      if (!list.length) { UC.ui.state($result, 'empty', { title: t('campusCommunity.emptyTitle'), text: t('campusCommunity.noResults'), icon: 'brief' }); return; }
      UC.ui.render($result, list.map(function (o) {
        var isSaved = saved.indexOf(o.id) > -1, overdue = new Date(o.deadline).getTime() < new Date().setHours(0, 0, 0, 0);
        return '<article class="cc-card cc-opportunity"><div class="cc-opportunity__icon"><span data-icon="brief"></span></div><div class="cc-opportunity__content"><div class="cc-card-meta"><span class="cc-status">' + esc(labelCategory(o.category)) + '</span>' + (o.official ? '<span class="cc-official">' + esc(t('campusOpportunities.official')) + '</span>' : '') + '</div><h2>' + esc(o.title) + '</h2><p class="cc-opportunity__org">' + esc(o.organization) + ' · ' + esc(o.location) + '</p><p>' + esc(o.description) + '</p><div class="cc-opportunity__tags">' + (o.paid ? '<span>' + esc(t('campusOpportunities.paid')) + '</span>' : '') + (o.remote ? '<span>' + esc(t('campusOpportunities.remote')) + '</span>' : '') + '<span>' + esc(t('campusOpportunities.yearLabel', { year: yearLabel(o.year) })) + '</span></div><p class="cc-deadline' + (overdue ? ' cc-deadline--past' : '') + '"><span data-icon="cal"></span>' + esc(t(overdue ? 'campusOpportunities.closed' : 'campusOpportunities.deadline', { date: UC.util.formatDate(o.deadline, { year: true }) })) + '</p><div class="cc-detail-actions"><button class="btn btn--secondary btn--sm" type="button" data-action="details" data-id="' + esc(o.id) + '">' + esc(t('campusOpportunities.details')) + '</button><button class="btn btn--ghost btn--sm" type="button" data-action="save" data-id="' + esc(o.id) + '" aria-pressed="' + isSaved + '">' + esc(t(isSaved ? 'campusCommunity.saved' : 'campusCommunity.unsaved')) + '</button></div></div></article>';
      }).join(''));
    }
    function load() {
      UC.ui.state($result, 'loading', { skeleton: 'cards', count: 4 });
      UC.api.collection('opportunities').list({ sort: 'deadline' }).then(function (list) { rows = list; readUrl(); render(); }).catch(function () { UC.ui.state($result, 'error'); });
    }
    function details(row) {
      if (!row) { return; }
      var url = UC.campusCommunity.safeExternalUrl(row.applyUrl);
      var action = url ? '<a class="btn btn--primary" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(t('campusOpportunities.apply')) + '</a>' : '<button class="btn btn--primary" type="button" data-modal-close>' + esc(t('campusCommunity.close')) + '</button>';
      UC.ui.modal.open({ title: row.title, html: '<p class="cc-opportunity__org">' + esc(row.organization) + ' · ' + esc(row.location) + '</p><p>' + esc(row.description) + '</p><p class="cc-deadline">' + esc(t('campusOpportunities.deadline', { date: UC.util.formatDate(row.deadline, { year: true }) })) + '</p>' + action });
    }
    $page.on('click', '[data-tab]', function () {
      tab = this.getAttribute('data-tab'); qs.set({ tab: tab === 'all' ? '' : tab }); render();
    }).on('input change', '#opportunity-search, [data-filter], #opportunity-year', UC.util.debounce(function () {
      q = $('#opportunity-search').val().trim();
      $('[data-filter]').each(function () { filters[this.getAttribute('data-filter')] = this.checked; });
      filters.year = $('#opportunity-year').val();
      qs.set({ q: q, paid: filters.paid ? '1' : '', remote: filters.remote ? '1' : '', official: filters.official ? '1' : '', year: filters.year });
      render();
    }, 120)).on('click', '[data-action]', function () {
      var action = this.getAttribute('data-action'), id = this.getAttribute('data-id'), row = rows.filter(function (o) { return o.id === id; })[0];
      if (action === 'retry') { load(); }
      if (action === 'saved') { tab = tab === 'saved' ? 'all' : 'saved'; qs.set({ tab: tab === 'all' ? '' : tab }); render(); }
      if (action === 'save' && row) { UC.bookmarks.toggle({ type: 'opportunity', id: id }); render(); }
      if (action === 'details' && row) { details(row); }
    });
    $(window).on('popstate', load);
    $(document).on('uc:lang uc:bookmarks', render);
    load();
  });
})(jQuery, window.UC);
