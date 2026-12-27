(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $page = $('#page-content'), detail = $page.attr('data-screen') === 'listing-detail';
    var t = UC.i18n.t, esc = UC.util.esc, qs = UC.util.qs, CC = UC.campusCommunity;
    var categories = ['all', 'electronics', 'books', 'gear', 'accessories'];
    var categoryValues = { electronics: 'Electronics', books: 'Books', gear: 'Study gear', accessories: 'Accessories' };
    var rows = [], category = 'all', q = '', condition = '', price = '', sort = 'newest';
    function categoryKey(value) { return { Electronics: 'electronics', Books: 'books', 'Study gear': 'gear', Accessories: 'accessories' }[value] || 'all'; }
    function conditionText(value) { var key = { 'Like new': 'conditionLikeNew', Good: 'conditionGood', Used: 'conditionUsed' }[value]; return key ? t('campusMarketplace.' + key) : value; }
    function readUrl() {
      var c = qs.get('category', 'all'); category = categories.indexOf(c) > -1 ? c : 'all';
      q = qs.get('q', ''); condition = qs.get('condition', ''); price = qs.get('max', ''); sort = qs.get('sort', 'newest');
    }
    function art(row, large) {
      var img = /^[a-z-]+$/.test(row.image || '') ? row.image : 'item';
      return '<div class="cc-product-art cc-product-art--' + esc(img) + (large ? ' cc-product-art--large' : '') + '" role="img" aria-label="' + esc(row.title) + '"><span data-icon="bag" aria-hidden="true"></span></div>';
    }
    function card(row) {
      return '<article class="cc-product"><a class="cc-product__link" href="listing-detail.html?id=' + encodeURIComponent(row.id) + '">' + art(row) + '<div class="cc-product__body"><span class="cc-product__category">' + esc(t('campusMarketplace.category.' + categoryKey(row.category))) + '</span><h2>' + esc(row.title) + '</h2><p class="cc-product__price">' + esc(t('campusMarketplace.price', { price: row.price })) + '</p><p class="cc-product__meta">' + esc(conditionText(row.condition)) + ' · ' + esc(UC.util.formatDate(row.createdAt)) + '</p></div></a><button type="button" class="cc-product__save icon-btn" data-action="save" data-id="' + esc(row.id) + '" aria-label="' + esc(t(UC.bookmarks.has({ type: 'listing', id: row.id }) ? 'campusCommunity.saved' : 'campusCommunity.unsaved')) + '" aria-pressed="' + UC.bookmarks.has({ type: 'listing', id: row.id }) + '">' + UC.icon('bookmark') + '</button></article>';
    }
    function renderCategories() {
      var $c = $('#market-categories');
      $c.html(categories.map(function (k) { return '<button type="button" class="cc-chip' + (category === k ? ' is-active' : '') + '" aria-pressed="' + (category === k) + '" data-category="' + k + '">' + esc(t('campusMarketplace.category.' + k)) + '</button>'; }).join(''));
    }
    function renderMarket() {
      if (detail) { return renderDetail(); }
      renderCategories();
      var found = rows.filter(function (r) {
        var text = (r.title + ' ' + r.description + ' ' + r.category).toLowerCase();
        return r.status !== 'removed' && (!q || text.indexOf(q.toLowerCase()) > -1) &&
          (category === 'all' || r.category === categoryValues[category]) &&
          (!condition || r.condition === condition) && (!price || Number(r.price) <= Number(price));
      });
      found.sort(function (a, b) { return sort === 'cheapest' ? Number(a.price) - Number(b.price) : String(b.createdAt).localeCompare(String(a.createdAt)); });
      if (!found.length) { UC.ui.state('#market-results', 'empty', { title: t('campusCommunity.emptyTitle'), text: t('campusCommunity.noResults') }); return; }
      UC.ui.render('#market-results', found.map(card).join(''));
    }
    function report(row) {
      var html = '<p>' + esc(t('campusMarketplace.reportReason')) + '</p><label class="cc-label" for="listing-report-reason">' + esc(t('campusMarketplace.reportReason')) + '</label><textarea class="cc-input" id="listing-report-reason" rows="4" maxlength="500"></textarea>';
      var modal = UC.ui.modal.open({ title: t('campusMarketplace.reportTitle'), html: html, actions: [{ label: t('campusCommunity.cancel'), value: false }, { label: t('campusMarketplace.sendReport'), variant: 'primary', onClick: function (ctrl) {
        var reason = ctrl.el.querySelector('#listing-report-reason').value.trim();
        CC.report({ type: 'listing', targetId: row.id, title: row.title, reason: reason }).then(function () { UC.ui.toast(t('campusMarketplace.listingReported'), { type: 'success' }); ctrl.close(true); }).catch(function () { UC.ui.toast(t('campusCommunity.submitError'), { type: 'error' }); });
        return false;
      } }] });
      return modal;
    }
    function renderDetail() {
      var id = qs.get('id'), row = rows.filter(function (r) { return r.id === id && r.status !== 'removed'; })[0];
      if (!row) { UC.ui.state('#listing-detail-root', 'empty', { title: t('campusMarketplace.listingUnavailable'), text: t('campusCommunity.emptyText'), icon: 'search' }); return; }
      var seller = UC.api._all('users').filter(function (u) { return u.id === row.sellerId; })[0] || { name: t('campusMarketplace.noSeller') };
      var similar = rows.filter(function (r) { return r.id !== row.id && r.category === row.category && r.status !== 'removed'; }).slice(0, 3);
      var saved = UC.bookmarks.has({ type: 'listing', id: row.id });
      UC.ui.render('#listing-detail-root', '<div class="cc-detail-grid"><section class="cc-card cc-detail-gallery">' + art(row, true) + '<div class="cc-gallery-thumbs">' + art(row) + art(row) + art(row) + '</div></section><section class="cc-card cc-detail-copy"><div class="cc-card-meta"><span>' + esc(t('campusMarketplace.category.' + categoryKey(row.category))) + '</span><span>' + esc(conditionText(row.condition)) + '</span></div><h2>' + esc(row.title) + '</h2><p class="cc-product__price cc-product__price--large">' + esc(t('campusMarketplace.price', { price: row.price })) + '</p><h3>' + esc(t('campusMarketplace.details')) + '</h3><p>' + esc(row.description) + '</p><p class="cc-hint">' + esc(t('campusMarketplace.meetAt', { place: row.location })) + '</p><div class="cc-detail-actions"><button class="btn btn--primary" type="button" data-action="message" data-id="' + esc(row.id) + '">' + esc(t('campusMarketplace.messageSeller')) + '</button><button class="btn btn--secondary" type="button" data-action="save" data-id="' + esc(row.id) + '" aria-pressed="' + saved + '">' + esc(t(saved ? 'campusCommunity.saved' : 'campusCommunity.unsaved')) + '</button><button class="btn btn--ghost" type="button" data-action="report" data-id="' + esc(row.id) + '">' + esc(t('campusMarketplace.reportListing')) + '</button></div><article class="cc-seller"><span class="cc-avatar" aria-hidden="true">' + esc(UC.util.initials(seller.name)) + '</span><div><h3>' + esc(t('campusMarketplace.seller')) + '</h3><p>' + esc(seller.name) + '</p></div></article></section></div><section class="cc-related"><h2>' + esc(t('campusMarketplace.similar')) + '</h2><div class="cc-products">' + (similar.map(card).join('') || '<p>' + esc(t('campusCommunity.emptyText')) + '</p>') + '</div></section>');
    }
    function load() {
      var target = detail ? '#listing-detail-root' : '#market-results';
      UC.ui.state(target, 'loading', { skeleton: 'cards', count: detail ? 1 : 4 });
      return UC.api.collection('listings').list({ sort: '-createdAt' }).then(function (list) { rows = list; readUrl(); if (!detail) { $('#market-search').val(q); $('#market-condition').val(condition); $('#market-price').val(price); $('#market-sort').val(sort); } renderMarket(); })
        .catch(function () { UC.ui.state(target, 'error'); });
    }
    function saveListing(id, button) {
      var on = UC.bookmarks.toggle({ type: 'listing', id: id });
      if (button) { $(button).attr('aria-pressed', on).attr('aria-label', t(on ? 'campusCommunity.saved' : 'campusCommunity.unsaved')); }
      renderMarket();
    }
    function sellDialog() {
      var html = '<form id="market-create"><label class="cc-label">' + esc(t('campusMarketplace.newListing')) + '<input class="cc-input" name="title" maxlength="100" required></label><label class="cc-label">' + esc(t('campusMarketplace.priceLabel')) + '<input class="cc-input" name="price" type="number" min="0" step="0.5" required></label><label class="cc-label">' + esc(t('campusMarketplace.categoryLabel')) + '<select class="cc-input" name="category">' + ['electronics', 'books', 'gear', 'accessories'].map(function (k) { return '<option value="' + esc(categoryValues[k]) + '">' + esc(t('campusMarketplace.category.' + k)) + '</option>'; }).join('') + '</select></label><label class="cc-label">' + esc(t('campusMarketplace.condition')) + '<select class="cc-input" name="condition"><option value="Like new">' + esc(t('campusMarketplace.conditionLikeNew')) + '</option><option value="Good">' + esc(t('campusMarketplace.conditionGood')) + '</option><option value="Used">' + esc(t('campusMarketplace.conditionUsed')) + '</option></select></label><label class="cc-label">' + esc(t('campusMarketplace.details')) + '<textarea class="cc-input" name="description" rows="3" maxlength="500"></textarea></label></form>';
      UC.ui.modal.open({ title: t('campusMarketplace.sell'), html: html, actions: [{ label: t('campusCommunity.cancel') }, { label: t('campusMarketplace.sell'), variant: 'primary', onClick: function (ctrl) {
        var form = ctrl.el.querySelector('#market-create'); if (!form.reportValidity()) { return false; }
        var data = new FormData(form);
        UC.api.collection('listings').create({ title: data.get('title'), category: data.get('category'), price: Number(data.get('price')), currency: '€', condition: data.get('condition'), description: data.get('description'), sellerId: CC.currentUser().id, location: 'FIEK campus', image: 'item', status: 'active' }).then(function () { ctrl.close(); load(); });
        return false;
      } }] });
    }
    $page.on('input change', '#market-search, #market-condition, #market-price, #market-sort', UC.util.debounce(function () {
      q = $('#market-search').val().trim(); condition = $('#market-condition').val(); price = $('#market-price').val(); sort = $('#market-sort').val();
      qs.set({ q: q, condition: condition, max: price, sort: sort === 'newest' ? '' : sort }); renderMarket();
    }, 180)).on('click', '[data-category]', function () { category = this.getAttribute('data-category'); qs.set({ category: category === 'all' ? '' : category }); renderMarket(); })
      .on('click', '[data-action]', function () {
        var action = this.getAttribute('data-action'), id = this.getAttribute('data-id'), row = rows.filter(function (r) { return r.id === id; })[0];
        if (action === 'retry') { load(); }
        if (action === 'sell') { sellDialog(); }
        if (action === 'save') { saveListing(id, this); }
        if (action === 'report' && row) { report(row); }
        if (action === 'message' && row) {
          var me = CC.currentUser();
          if (row.sellerId === me.id) { UC.ui.toast(t('campusCommunity.emptyText')); return; }
          CC.notify(row.sellerId, { type: 'message', title: t('campusMarketplace.messageTitle'), body: me.name + ' is interested in “' + row.title + '”.', target: 'pages/campus/listing-detail.html?id=' + encodeURIComponent(row.id) });
          UC.ui.toast(t('campusMarketplace.contactMock'), { type: 'success' });
        }
      });
    $(window).on('popstate', function () { readUrl(); renderMarket(); });
    $(document).on('uc:lang', renderMarket).on('uc:bookmarks', renderMarket);
    load();
  });
})(jQuery, window.UC);
