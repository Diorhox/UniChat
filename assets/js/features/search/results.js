/* UniChat feature · search results page · Dev 5 */
(function ($, w) {
  'use strict';
  var UC = w.UC, esc = UC.util.esc, t = UC.i18n.t;
  var TYPES = ['course', 'person', 'group', 'post', 'announcement', 'file', 'event', 'club', 'opportunity', 'listing'];
  var PAGE_SIZE = 20;

  function queryState() {
    return {
      q: UC.util.qs.get('q', ''),
      type: UC.util.qs.get('type', 'all'),
      faculty: UC.util.qs.get('faculty', ''),
      date: UC.util.qs.get('date', ''),
      page: Math.max(1, parseInt(UC.util.qs.get('page', '1'), 10) || 1)
    };
  }

  function populateFilters(state, rows) {
    var faculties = [];
    rows.forEach(function (row) { if (row.faculty && faculties.indexOf(row.faculty) < 0) { faculties.push(row.faculty); } });
    faculties.sort();
    $('#search-type').html('<option value="all">' + esc(t('search.type.all')) + '</option>' +
      TYPES.map(function (type) { return '<option value="' + type + '">' + esc(t('search.type.' + type)) + '</option>'; }).join(''))
      .val(state.type);
    $('#search-faculty').html('<option value="">' + esc(t('search.results.allFaculties')) + '</option>' +
      faculties.map(function (faculty) { return '<option value="' + esc(faculty) + '">' + esc(faculty) + '</option>'; }).join(''))
      .val(state.faculty);
    $('#search-query').val(state.q);
    $('#search-date').val(state.date);
  }

  function render() {
    var state = queryState(), all = UC.search.results(state.q), rows = UC.search.results(state.q, {
      type: state.type, faculty: state.faculty, date: state.date
    });
    populateFilters(state, all);
    $('.search-results__body').attr('aria-busy', 'false');
    $('#search-summary').text(state.q ? t('search.results.summary', { query: state.q }) : t('search.results.prompt'));
    $('#search-result-count').text(t('search.results.count', { n: rows.length }));
    if (!state.q) {
      $('#search-result-list').html('<div class="card search-results__empty"><h2>' + esc(t('search.results.emptyTitle')) + '</h2><p class="text-2">' + esc(t('search.results.emptyText')) + '</p></div>');
      $('#search-pagination').empty();
      return;
    }
    if (!rows.length) {
      $('#search-result-list').html('<div class="card search-results__empty"><h2>' + esc(t('search.results.noMatchTitle')) + '</h2><p class="text-2">' + esc(t('search.results.noMatchText')) + '</p></div>');
      $('#search-pagination').empty();
      return;
    }
    var pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    if (state.page > pages) { state.page = pages; UC.util.qs.set({ page: state.page }); }
    var pageRows = rows.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
    $('#search-result-list').html('<div class="search-results__list">' + pageRows.map(function (row) {
      var href = UC.url(row.href);
      return '<a class="card search-results__item" href="' + esc(href) + '">' +
        '<span class="search-results__item-icon">' + UC.icon(row.icon) + '</span>' +
        '<span><span class="search-results__item-title">' + esc(row.title) + (row.official ? '<span class="chip chip--official">' + esc(t('search.results.official')) + '</span>' : '') + '</span>' +
        '<span class="search-results__item-description">' + esc(row.description || t('search.results.noDescription')) + '</span></span>' +
        '<span class="search-results__item-meta">' + esc(t('search.type.' + row.type)) + (row.faculty ? ' · ' + esc(row.faculty) : '') + '</span></a>';
    }).join('') + '</div>');
    $('#search-pagination').html(
      (state.page > 1 ? '<button class="btn btn--secondary" type="button" data-page="' + (state.page - 1) + '">' + esc(t('search.results.previous')) + '</button>' : '') +
      '<span class="search-results__page-number">' + esc(t('search.results.page', { current: state.page, total: pages })) + '</span>' +
      (state.page < pages ? '<button class="btn btn--secondary" type="button" data-page="' + (state.page + 1) + '">' + esc(t('search.results.next')) + '</button>' : '')
    );
  }

  UC.ready(function () {
    render();
    $('#search-filter-form').on('submit', function (e) {
      e.preventDefault();
      UC.util.qs.set({
        q: $('#search-query').val().trim(), type: $('#search-type').val(),
        faculty: $('#search-faculty').val(), date: $('#search-date').val(), page: 1
      });
      render();
    });
    $('#page-content').on('click', '[data-page]', function () {
      UC.util.qs.set({ page: this.getAttribute('data-page') });
      render();
    }).on('click', '[data-action="clear-search-filters"]', function () {
      UC.util.qs.set({ type: null, faculty: null, date: null, page: null });
      render();
    });
    $(document).on('uc:lang', render);
  });
})(jQuery, window);
