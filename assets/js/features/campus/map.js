(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $page = $('#page-content'), $map = $('#campus-map'), $list = $('#map-place-list'), $detail = $('#map-place-detail');
    var t = UC.i18n.t, esc = UC.util.esc, qs = UC.util.qs;
    var categories = ['all', 'Food', 'Study', 'Services', 'Labs', 'Transport'], category = 'all', q = '', places = [], selected = '';
    function categoryLabel(value) { var key = { Food: 'food', Study: 'study', Services: 'services', Labs: 'labs', Transport: 'transport' }[value] || 'all'; return t('campusMap.category.' + key); }
    function readUrl() {
      var c = qs.get('category', 'all'); category = categories.indexOf(c) > -1 ? c : 'all';
      q = qs.get('q', ''); selected = qs.get('place', '');
    }
    function openNow(place) {
      var d = new Date(), clock = d.getHours() * 60 + d.getMinutes(), parts = String(place.hours.open).split(':');
      var start = Number(parts[0]) * 60 + Number(parts[1]); parts = String(place.hours.close).split(':');
      var end = Number(parts[0]) * 60 + Number(parts[1]);
      return end < start ? clock >= start || clock < end : clock >= start && clock < end;
    }
    function filtered() {
      return places.filter(function (p) { return (category === 'all' || p.category === category) && (!q || (p.name + ' ' + p.description + ' ' + p.category).toLowerCase().indexOf(q.toLowerCase()) > -1); });
    }
    function placePin(p) {
      var x = Math.max(5, Math.min(95, Number(p.x) || 50)), y = Math.max(5, Math.min(95, Number(p.y) || 50));
      return '<button type="button" class="cc-map-pin' + (selected === p.id ? ' is-selected' : '') + '" style="left:' + x + '%;top:' + y + '%" data-action="select" data-id="' + esc(p.id) + '" aria-label="' + esc(t('campusMap.openPlace', { name: p.name })) + '" aria-pressed="' + (selected === p.id) + '"><span data-icon="pin"></span><span class="cc-map-pin__label">' + esc(p.name) + '</span></button>';
    }
    function placeRow(p) {
      return '<button type="button" class="cc-place-row' + (selected === p.id ? ' is-active' : '') + '" data-action="select" data-id="' + esc(p.id) + '" aria-pressed="' + (selected === p.id) + '"><span class="cc-place-row__icon"><span data-icon="pin"></span></span><span class="cc-place-row__copy"><strong>' + esc(p.name) + '</strong><span>' + esc(categoryLabel(p.category)) + ' · ' + esc(openNow(p) ? t('campusMap.open') : t('campusMap.closed')) + '</span></span><span class="cc-place-row__time">' + esc(t('campusMap.bus', { n: p.busMinutes })) + '</span></button>';
    }
    function render() {
      readUrl();
      $('#map-search').val(q);
      $('#map-categories').html(categories.map(function (k) { var key = k === 'all' ? 'all' : k.toLowerCase(); return '<button type="button" class="cc-chip' + (category === k ? ' is-active' : '') + '" data-category="' + esc(k) + '" aria-pressed="' + (category === k) + '">' + esc(t('campusMap.category.' + key)) + '</button>'; }).join(''));
      var items = filtered();
      $map.attr('aria-label', t('campusMap.illustration') + ' · ' + items.length);
      $map.html('<div class="cc-map-park" aria-hidden="true"></div><div class="cc-map-building cc-map-building--a" aria-hidden="true">FIEK</div><div class="cc-map-building cc-map-building--b" aria-hidden="true">A</div><div class="cc-map-building cc-map-building--c" aria-hidden="true">B</div><div class="cc-map-road cc-map-road--one" aria-hidden="true"></div><div class="cc-map-road cc-map-road--two" aria-hidden="true"></div>' + items.map(placePin).join(''));
      if (!items.length) { UC.ui.state($list, 'empty', { title: t('campusCommunity.emptyTitle'), text: t('campusCommunity.noResults'), icon: 'map' }); $detail.empty(); return; }
      if (!items.some(function (p) { return p.id === selected; })) { selected = items[0].id; qs.set({ place: selected }); }
      UC.ui.render($list, items.slice().sort(function (a, b) { return a.busMinutes - b.busMinutes; }).map(placeRow).join(''));
      var place = items.filter(function (p) { return p.id === selected; })[0] || items[0], open = openNow(place);
      var menu = place.menu && place.menu.length ? '<section class="cc-menu"><h3>' + esc(t('campusMap.menu')) + '</h3><ul>' + place.menu.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></section>' : '';
      UC.ui.render($detail, '<div class="cc-card-meta"><span class="cc-status' + (open ? ' cc-status--open' : ' cc-status--closed') + '">' + esc(open ? t('campusMap.openNow') : t('campusMap.closedNow')) + '</span><span>' + esc(categoryLabel(place.category)) + '</span></div><h2>' + esc(place.name) + '</h2><p>' + esc(place.description) + '</p><p class="cc-place-hours"><span data-icon="clock"></span>' + esc(t('campusMap.hours', { open: place.hours.open, close: place.hours.close })) + '</p><p class="cc-place-hours"><span data-icon="map"></span>' + esc(t('campusMap.bus', { n: place.busMinutes })) + '</p>' + menu);
    }
    function load() {
      UC.ui.state($list, 'loading', { skeleton: 'list', count: 4 });
      UC.api.collection('places').list({ sort: 'name' }).then(function (list) { places = list; readUrl(); render(); }).catch(function () { UC.ui.state($list, 'error'); });
    }
    $page.on('input', '#map-search', UC.util.debounce(function () { q = $('#map-search').val().trim(); qs.set({ q: q, place: '' }); render(); }, 160))
      .on('click', '[data-category]', function () { category = this.getAttribute('data-category'); qs.set({ category: category === 'all' ? '' : category, place: '' }); render(); })
      .on('click', '[data-action]', function () {
        if (this.getAttribute('data-action') === 'retry') { load(); return; }
        selected = this.getAttribute('data-id'); qs.set({ place: selected }); render();
      });
    $(window).on('popstate', render);
    $(document).on('uc:lang', render);
    load();
  });
})(jQuery, window.UC);
