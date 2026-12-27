(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var $page = $('#page-content'), $list = $('#lost-list'), $tabs = $('#lost-tabs');
    var t = UC.i18n.t, esc = UC.util.esc, qs = UC.util.qs, CC = UC.campusCommunity, current = UC.auth.current();
    var choices = ['all', 'lost', 'found', 'returned'], tab = 'all', rows = [];
    function readUrl() { var v = qs.get('tab', 'all'); tab = choices.indexOf(v) > -1 ? v : 'all'; }
    function cleanDetails(value) {
      return String(value || '').replace(/\b(?:id|personal|identification)\s*(?:card|number|no\.?)?\s*[:#-]?\s*[a-z0-9-]*\d[a-z0-9-]*\b/ig, '[private details removed]').replace(/\b\d{8,12}\b/g, '[private number removed]');
    }
    function filtered() {
      return rows.filter(function (r) {
        if (tab === 'lost') { return r.kind === 'lost' && r.status !== 'returned'; }
        if (tab === 'found') { return r.kind === 'found' && r.status !== 'returned'; }
        if (tab === 'returned') { return r.status === 'returned'; }
        return true;
      });
    }
    function render() {
      $tabs.html(choices.map(function (k) {
        return '<button type="button" class="cc-tab' + (tab === k ? ' is-active' : '') + '" role="tab" aria-selected="' + (tab === k) + '" tabindex="' + (tab === k ? '0' : '-1') + '" data-tab="' + k + '">' + esc(t('campusLostFound.tab.' + k)) + '</button>';
      }).join(''));
      var items = filtered();
      if (!items.length) { UC.ui.state($list, 'empty', { title: t('campusCommunity.emptyTitle'), text: t('campusCommunity.emptyText'), icon: 'search' }); return; }
      UC.ui.render($list, items.map(function (r) {
        var statusText = r.status === 'returned' ? t('campusLostFound.statusReturned') : t('campusLostFound.statusOpen');
        var kindLabel = t('campusLostFound.' + r.kind);
        var actions = r.status !== 'returned' ? '<button type="button" class="btn btn--secondary btn--sm" data-action="resolve" data-id="' + esc(r.id) + '">' + esc(t('campusLostFound.markReturned')) + '</button>' : '';
        var contact = r.contactAllowed && r.reporterId !== current.id ? '<button type="button" class="btn btn--ghost btn--sm" data-action="contact" data-id="' + esc(r.id) + '">' + esc(t('campusLostFound.contact')) + '</button>' : '';
        return '<article class="cc-card cc-lost-card"><div class="cc-lost-icon cc-lost-icon--' + esc(r.kind) + '"><span data-icon="' + (r.kind === 'lost' ? 'search' : 'checkcircle') + '"></span></div><div class="cc-lost-card__body"><div class="cc-card-meta"><span class="cc-status cc-status--' + esc(r.status) + '">' + esc(statusText) + '</span><span>' + esc(kindLabel) + '</span><span>' + esc(UC.util.formatDate(r.createdAt)) + '</span></div><h2>' + esc(r.title) + '</h2><p>' + esc(cleanDetails(r.description)) + '</p><p class="cc-lost-location"><span data-icon="pin"></span>' + esc(r.location) + '</p>' + (r.photoName ? '<p class="cc-hint">' + esc(t('campusLostFound.photoAttached')) + '</p>' : '') + '<div class="cc-detail-actions">' + actions + contact + '</div></div></article>';
      }).join(''));
    }
    function load() {
      UC.ui.state($list, 'loading', { skeleton: 'list', count: 4 });
      return UC.api.collection('lost-found').list({ sort: '-createdAt' }).then(function (list) {
        var cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000, updates = [];
        rows = list.filter(function (r) {
          var time = new Date(r.createdAt).getTime();
          if (Number.isFinite(time) && time < cutoff && r.status !== 'archived') {
            updates.push(UC.api.collection('lost-found').update(r.id, { status: 'archived' }));
            return false;
          }
          return r.status !== 'archived';
        });
        readUrl(); render();
        if (updates.length) { Promise.all(updates).catch(function () {}); }
      }).catch(function () { UC.ui.state($list, 'error'); });
    }
    $page.on('click', '[data-tab]', function () { tab = this.getAttribute('data-tab'); qs.set({ tab: tab === 'all' ? '' : tab }); render(); $tabs.find('[aria-selected="true"]').trigger('focus'); })
      .on('keydown', '[data-tab]', function (e) { var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (step) { e.preventDefault(); tab = choices[(choices.indexOf(tab) + step + choices.length) % choices.length]; qs.set({ tab: tab === 'all' ? '' : tab }); render(); $tabs.find('[aria-selected="true"]').trigger('focus'); } })
      .on('submit', '#lost-create', function (e) {
        e.preventDefault(); var form = this, data = new FormData(form), file = form.querySelector('#lost-photo').files[0];
        var title = cleanDetails(data.get('title')).trim(), description = cleanDetails(data.get('description')).trim();
        if (!title || !description) { return; }
        UC.api.collection('lost-found').create({ kind: data.get('kind'), title: title, description: description, location: cleanDetails(data.get('location')).trim(), photoName: file ? file.name : '', contactAllowed: data.has('contactAllowed'), reporterId: current.id, status: 'open' }).then(function (row) {
          UC.api._all('users').filter(function (u) { return u.role === 'staff' || u.role === 'council'; }).forEach(function (u) { CC.notify(u.id, { type: 'system', title: t('campusLostFound.title'), body: row.title, target: 'pages/campus/lost-found.html' }); });
          form.reset(); tab = 'all'; qs.set({ tab: '' }); UC.ui.toast(t('campusLostFound.created'), { type: 'success' }); load();
        }).catch(function () { UC.ui.toast(t('campusCommunity.submitError'), { type: 'error' }); });
      }).on('click', '[data-action]', function () {
        var action = this.getAttribute('data-action'), id = this.getAttribute('data-id'), row = rows.filter(function (r) { return r.id === id; })[0];
        if (action === 'retry') { load(); }
        if (action === 'resolve' && row) {
          UC.api.collection('lost-found').update(id, { status: 'returned' }).then(function () {
            if (row.reporterId !== current.id) { CC.notify(row.reporterId, { type: 'system', title: t('campusLostFound.statusReturned'), body: row.title, target: 'pages/campus/lost-found.html?tab=returned' }); }
            load();
          }).catch(function () { UC.ui.toast(t('campusCommunity.submitError'), { type: 'error' }); });
        }
        if (action === 'contact' && row && row.contactAllowed) {
          CC.notify(row.reporterId, { type: 'message', title: t('campusLostFound.contactRequest'), body: current.name + ' is asking about “' + row.title + '”. Reply through UniChat to share details privately.', target: 'pages/campus/lost-found.html' });
          UC.ui.toast(t('campusCommunity.messageSent'), { type: 'success' });
        }
      });
    $(window).on('popstate', load);
    $(document).on('uc:lang', render);
    load();
  });
})(jQuery, window.UC);
