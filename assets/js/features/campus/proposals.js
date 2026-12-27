(function ($, UC) {
  'use strict';
  UC.auth.define('proposalManage', ['staff', 'council']);
  UC.ready(function () {
    var $page = $('#page-content'), $list = $('#proposal-list'), $tabs = $('#proposal-tabs');
    var qs = UC.util.qs, esc = UC.util.esc, t = UC.i18n.t, current = UC.auth.current(), tab = 'open', rows = [], people = {};
    var tabs = ['open', 'review', 'decided'];
    function proposalCategory(value) {
      var key = { 'Campus services': 'catServices', Facilities: 'catFacilities', Transport: 'catTransport', Teaching: 'catTeaching', Other: 'catOther' }[value];
      return key ? t('campusCommunity.proposals.' + key) : value;
    }
    function readUrl() { var v = qs.get('tab'); tab = tabs.indexOf(v) > -1 ? v : 'open'; }
    function statusName(s) { return t('campusCommunity.proposals.' + ({ open: 'openStatus', review: 'reviewStatus', decided: 'decidedStatus' }[s] || 'openStatus')); }
    function render() {
      var items = rows.filter(function (p) { return p.status === tab; });
      $tabs.html(tabs.map(function (k) {
        return '<button type="button" role="tab" class="cc-tab' + (k === tab ? ' is-active' : '') + '" aria-selected="' + (k === tab) + '" tabindex="' + (k === tab ? '0' : '-1') + '" data-tab="' + k + '">' + esc(t('campusCommunity.proposals.tab.' + k)) + '</button>';
      }).join(''));
      if (!items.length) { UC.ui.state($list, 'empty', { title: t('campusCommunity.proposals.tab.' + tab), text: t('campusCommunity.emptyText'), icon: 'megaphone' }); return; }
      UC.ui.render($list, items.map(function (p) {
        var anon = p.anonymous && !UC.auth.can('proposalManage'), author = anon ? t('campusCommunity.proposals.anonymousAuthor') : (people[p.authorId] || t('campusCommunity.member'));
        var mine = (p.supporters || []).indexOf(current.id) > -1, pct = Math.min(100, Math.round((p.supporters || []).length / 200 * 100));
        var manage = UC.auth.can('proposalManage') && p.status !== 'decided';
        return '<article class="cc-card cc-proposal"><div class="cc-card-meta"><span class="cc-status cc-status--' + esc(p.status) + '">' + esc(statusName(p.status)) + '</span><span>' + esc(proposalCategory(p.category || '')) + '</span><span>' + esc(UC.util.formatDate(p.createdAt)) + '</span></div><h2>' + esc(p.title) + '</h2><p>' + esc(p.body) + '</p><p class="cc-byline">' + esc(t('campusCommunity.proposals.by', { name: author })) + '</p><div class="cc-support"><div class="cc-support__copy"><strong>' + esc(t('campusCommunity.proposals.supporters', { n: (p.supporters || []).length })) + '</strong><span> / 200</span></div><div class="cc-meter" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct + '%"></span></div></div>' +
          (p.status === 'open' ? '<button type="button" class="btn ' + (mine ? 'btn--secondary' : 'btn--primary-soft') + '" data-action="support" data-id="' + esc(p.id) + '">' + esc(t('campusCommunity.proposals.' + (mine ? 'withdraw' : 'support'))) + '</button>' : '') +
          (p.response ? '<div class="cc-response"><strong>' + esc(t('campusCommunity.proposals.response')) + '</strong><p>' + esc(p.response) + '</p></div>' : '') +
          (manage ? '<div class="cc-actions"><span>' + esc(t('campusCommunity.proposals.manage')) + '</span><button class="btn btn--secondary btn--sm" type="button" data-action="forward" data-id="' + esc(p.id) + '">' + esc(t('campusCommunity.proposals.forward')) + '</button><button class="btn btn--secondary btn--sm" type="button" data-action="respond" data-id="' + esc(p.id) + '">' + esc(t('campusCommunity.proposals.writeResponse')) + '</button><button class="btn btn--primary-soft btn--sm" type="button" data-action="approve" data-id="' + esc(p.id) + '">' + esc(t('campusCommunity.proposals.approve')) + '</button><button class="btn btn--ghost btn--sm" type="button" data-action="reject" data-id="' + esc(p.id) + '">' + esc(t('campusCommunity.proposals.reject')) + '</button></div>' : '') + '</article>';
      }).join(''));
    }
    function load() {
      UC.ui.state($list, 'loading', { skeleton: 'cards', count: 3 });
      return UC.api.collection('proposals').list({ sort: '-createdAt' }).then(function (list) {
        rows = list; people = {}; UC.api._all('users').forEach(function (u) { people[u.id] = u.name; }); readUrl(); render();
      }).catch(function () { UC.ui.state($list, 'error'); });
    }
    function notifyRoles(data, roles) {
      UC.api._all('users').filter(function (u) { return roles.indexOf(u.role) > -1; }).forEach(function (u) { UC.notify.add($.extend({ userId: u.id, preferenceGroup: 'community' }, data)); });
    }
    function changeStatus(id, status, response, noticeKey, announce) {
      var row = rows.filter(function (p) { return p.id === id; })[0]; if (!row || !UC.auth.can('proposalManage')) { return; }
      UC.api.collection('proposals').update(id, { status: status, response: response }).then(function (updated) {
        if (announce) {
          return UC.api.collection('announcements').create({ title: updated.title, body: response + ' ' + updated.body, authorId: current.id, lane: 'official', target: 'campus' }).then(function () { return updated; });
        }
        return updated;
      }).then(function () {
        var key = noticeKey || 'forwarded';
        UC.notify.add({ userId: row.authorId, type: 'official', preferenceGroup: 'community', title: t('campusCommunity.proposals.' + key), body: row.title, target: 'pages/campus/proposals.html?tab=' + status });
        UC.ui.toast(t('campusCommunity.proposals.' + key), { type: 'success' }); load();
      }).catch(function () { UC.ui.toast(t('campusCommunity.submitError'), { type: 'error' }); });
    }
    $page.on('click', '[data-tab]', function () { tab = this.getAttribute('data-tab'); qs.set({ tab: tab === 'open' ? '' : tab }); render(); $tabs.find('[aria-selected="true"]').trigger('focus'); })
      .on('keydown', '[data-tab]', function (e) { var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (step) { e.preventDefault(); var next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length]; tab = next; qs.set({ tab: next === 'open' ? '' : next }); render(); $tabs.find('[aria-selected="true"]').trigger('focus'); } })
      .on('submit', '#proposal-create', function (e) {
        e.preventDefault(); var f = this, data = new FormData(f), title = String(data.get('title') || '').trim(), body = String(data.get('body') || '').trim();
        if (!title || !body) { return; }
        UC.api.collection('proposals').create({ title: title, body: body, category: data.get('category'), authorId: current.id, anonymous: data.has('anonymous'), supporters: [], status: 'open', response: '' }).then(function (row) {
          notifyRoles({ type: 'official', title: t('campusCommunity.proposals.categoryLabel'), body: row.title, target: 'pages/campus/proposals.html' }, ['council', 'staff']);
          f.reset(); tab = 'open'; qs.set({ tab: '' }); UC.ui.toast(t('campusCommunity.proposals.created'), { type: 'success' }); load();
        }).catch(function () { UC.ui.toast(t('campusCommunity.proposals.submitError'), { type: 'error' }); });
      }).on('click', '[data-action]', function () {
        var action = this.getAttribute('data-action'), id = this.getAttribute('data-id'), row = rows.filter(function (p) { return p.id === id; })[0];
        if (action === 'retry') { load(); }
        if (action === 'support' && row) {
          var support = (row.supporters || []).slice(), idx = support.indexOf(current.id); if (idx > -1) { support.splice(idx, 1); } else { support.push(current.id); }
          var patch = { supporters: support }; if (support.length >= 200 && row.status === 'open') { patch.status = 'review'; }
          UC.api.collection('proposals').update(id, patch).then(function () {
            if (patch.status === 'review') { notifyRoles({ type: 'official', title: t('campusCommunity.proposals.reviewStatus'), body: row.title, target: 'pages/campus/proposals.html?tab=review' }, ['council', 'staff']); }
            load();
          }).catch(function () { UC.ui.toast(t('campusCommunity.submitError'), { type: 'error' }); });
        }
        if (action === 'forward') { changeStatus(id, 'review', t('campusCommunity.proposals.forwarded'), 'forwarded'); }
        if (action === 'approve') { changeStatus(id, 'decided', t('campusCommunity.proposals.approved'), 'approved', true); }
        if (action === 'reject') { changeStatus(id, 'decided', t('campusCommunity.proposals.declined'), 'declined'); }
        if (action === 'respond' && row && UC.auth.can('proposalManage')) {
          var dialog = UC.ui.modal.open({ title: t('campusCommunity.proposals.writeResponse'), html: '<label class="cc-label" for="proposal-response">' + esc(t('campusCommunity.proposals.responseLabel')) + '</label><textarea class="cc-input" id="proposal-response" rows="5" maxlength="1000" required placeholder="' + esc(t('campusCommunity.proposals.responsePlaceholder')) + '"></textarea>', actions: [{ label: t('campusCommunity.cancel') }, { label: t('campusCommunity.proposals.sendResponse'), variant: 'primary', onClick: function (ctrl) {
            var response = ctrl.el.querySelector('#proposal-response').value.trim(); if (!response) { return false; }
            changeStatus(id, row.status === 'open' ? 'review' : row.status, response, 'responsePosted'); ctrl.close(true); return false;
          } }] });
          return dialog;
        }
      });
    $(window).on('popstate', load);
    $(document).on('uc:lang', render);
    load();
  });
})(jQuery, window.UC);
