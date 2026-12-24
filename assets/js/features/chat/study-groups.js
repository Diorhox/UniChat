/* ==========================================================================
   UniChat · Study groups · OWNER: Dev 2
   Figma: Study group discovery. Every filter lives in the URL, so a filtered view can be shared:
   ?tab=discover|mine|requests&q=&course=CS201&faculty=FIEK&year=2&open=1&group=<id> (invite link: opens that group)
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, qs = UC.util.qs, TABS = ['discover', 'mine', 'requests'];

  UC.ready(function () {
    var ui = Chat.ui, $page = $('#page-content'), $list = $('#groups'), $q = $('#group-search'), url = {}, loaded = false, invite = null;

    function readUrl() {
      var o = qs.all();
      url = { tab: TABS.indexOf(o.tab) > -1 ? o.tab : 'discover', q: o.q || '', course: o.course || '', faculty: o.faculty || '', year: o.year || '', open: o.open === '1' };
      $q.val(url.q);
    }
    function setUrl(patch) {
      Object.assign(url, patch);
      qs.set({ tab: url.tab === 'discover' ? '' : url.tab, q: url.q, course: url.course, faculty: url.faculty, year: url.year, open: url.open ? '1' : '' });
      render();
    }

    /* ---------- data ---------- */
    function study() { return Chat.data.groups.filter(function (g) { return g.kind === 'study'; }); }
    function listed() { return study().filter(function (g) { return g.privacy !== 'invite'; }); }
    function mine() { return study().filter(function (g) { return Chat.member(g); }); }
    function shared(g) { return Chat.coursesOf(Chat.person(Chat.me.id)).indexOf(g.courseCode) > -1 ? 0 : 1; }
    function filtered(list) {
      var q = $.trim(url.q).toLowerCase();
      return list.filter(function (g) {
        var course = Chat.course(g.courseCode) || {};
        return (!q || [g.name, g.description, course.name, g.courseCode, g.topic].join(' ').toLowerCase().indexOf(q) > -1) && (!url.course || g.courseCode === url.course) &&
          (!url.faculty || g.faculty === url.faculty) && (!url.year || String(g.year) === url.year) && (!url.open || !Chat.isFull(g));
      }).map(function (g, i) { return { g: g, i: i }; }).sort(function (a, b) { return shared(a.g) - shared(b.g) || a.i - b.i; }).map(function (x) { return x.g; });
    }
    function filtering() { return !!($.trim(url.q) || url.course || url.faculty || url.year || url.open); }
    function requests() {
      return {
        invitations: study().filter(Chat.isInvited),
        sent: study().filter(function (g) { return Chat.myJoinRequest(g) || (g.waitlist || []).indexOf(Chat.me.id) > -1; }),
        review: study().filter(function (g) { return Chat.isGroupAdmin(g) && Chat.pendingFor(g).length; })
      };
    }

    /* ---------- render ---------- */
    function chip(key, label, on) {
      return '<span class="chat-facet' + (on ? ' is-on' : '') + '"><button type="button" class="chat-facet__btn" data-facet="' + key + '" aria-haspopup="menu" aria-expanded="false">' + UC.icon('chevd') + esc(label) + '</button></span>';
    }
    function render() {
      var focus = document.activeElement && $page[0].contains(document.activeElement) ? document.activeElement : null, facet = focus && focus.getAttribute('data-facet'), seg = focus && focus.getAttribute('data-seg');
      var r = requests(), waiting = r.invitations.length + r.review.length, course = Chat.course(url.course);
      $('#group-tabs').html(UC.ui.segmented(TABS.map(function (k) { return { key: k, label: t('chat.groups.tab.' + k) + (k === 'requests' && waiting ? ' (' + waiting + ')' : '') }; }), url.tab));
      $('#group-filters').html(chip('course', course ? course.name : t('chat.groups.course'), !!url.course) + chip('faculty', url.faculty || t('chat.groups.faculty'), !!url.faculty) + chip('year', url.year ? t('chat.person.year', { n: url.year }) : t('chat.groups.year'), !!url.year) +
        '<span class="chat-facet' + (url.open ? ' is-on' : '') + '"><button type="button" class="chat-facet__btn" data-facet="open" aria-pressed="' + url.open + '">' + (url.open ? UC.icon('check') : '') + esc(t('chat.groups.openOnly')) + '</button></span>');
      $('#group-filters,#group-search-wrap').prop('hidden', url.tab === 'requests');
      if (url.tab === 'requests') { renderRequests(r); } else { renderCards(filtered(url.tab === 'mine' ? mine() : listed())); }
      if (facet) { $page.find('[data-facet="' + facet + '"]').trigger('focus'); }
      if (seg) { $page.find('[data-seg="' + seg + '"]').trigger('focus'); }
      if (invite) { renderInvite(); }
    }
    function cards(list) { return '<div class="chat-groups">' + list.map(function (g) { return Chat.groupCard(g, { manage: url.tab !== 'discover' }); }).join('') + '</div>'; }
    function renderCards(list) {
      if (list.length) { $list.html(cards(list)); return; }
      if (filtering()) { UC.ui.state($list, 'empty', { icon: 'search', title: t('chat.groups.noneTitle'), text: t('chat.groups.noneText'), action: { label: t('chat.groups.clear'), variant: 'secondary', attrs: { 'data-action': 'clear' } } }); return; }
      UC.ui.state($list, 'empty', { icon: 'users', title: t('chat.groups.mineTitle'), text: t('chat.groups.mineText'), action: { label: t('chat.groups.create'), icon: 'plus', attrs: { 'data-action': 'create' } } });
    }
    function section(key, html) { return html ? '<section class="chat-groups-section"><h2>' + esc(t('chat.groups.' + key)) + '</h2>' + html + '</section>' : ''; }
    function renderRequests(r) {
      var review = r.review.map(function (g) {
        return '<a class="card card--interactive chat-review" href="' + esc(Chat.link.settings(g.id, 'requests')) + '">' + ui.groupAvatar(g.name, 44) + '<span class="chat-review__body"><strong>' + esc(g.name) + '</strong><span>' + esc(Chat.tn('chat.settings.pending', Chat.pendingFor(g).length)) + '</span></span>' + UC.icon('chev') + '</a>';
      }).join('');
      var html = section('review', review) + section('invitations', r.invitations.length ? cards(r.invitations) : '') + section('sent', r.sent.length ? cards(r.sent) : '');
      if (html) { $list.html(html); } else { UC.ui.state($list, 'empty', { icon: 'mail', title: t('chat.groups.requestsTitle'), text: t('chat.groups.requestsText'), action: { label: t('chat.groups.tab.discover'), variant: 'secondary', attrs: { 'data-action': 'discover' } } }); }
    }
    /** ?group=<id>: the invite link opens the group in a dialog, whatever the filters are */
    function openInvite(id) {
      var g = Chat.group(id);
      if (!g || g.kind === 'club' || g.kind === 'council') { UC.ui.toast(t('chat.err.noGroup'), { type: 'error' }); return; }
      invite = { id: id, ctrl: UC.ui.modal.open({ title: t('chat.groups.inviteTitle'), size: 'sm', html: '<div class="chat-invite"></div>' }) };
      Chat.bindGroupCards($(invite.ctrl.el)); renderInvite();
      invite.ctrl.closed.then(function () { invite = null; });
    }
    function renderInvite() { $(invite.ctrl.el).find('.chat-invite').html(Chat.groupCard(Chat.group(invite.id))); }

    /* ---------- events ---------- */
    function unique(list) { return list.filter(function (x, i) { return x && list.indexOf(x) === i; }); }
    function facetMenu(el, key) {
      var values = unique(study().map(function (g) { return key === 'course' ? g.courseCode : String(g[key] || ''); })).sort();
      var label = { course: function (v) { return Chat.course(v).name + ' (' + v + ')'; }, faculty: function (v) { return v; }, year: function (v) { return t('chat.person.year', { n: v }); } }[key];
      Chat.menu(el, [{ key: 'all', label: t('chat.groups.any.' + key), checked: !url[key] }].concat(values.map(function (v) { return { key: v, label: label(v), checked: url[key] === v }; })), function (v) {
        var patch = {}; patch[key] = v === 'all' ? '' : v; setUrl(patch);
      });
    }
    var actions = {
      retry: start, clear: function () { $q.val(''); setUrl({ q: '', course: '', faculty: '', year: '', open: false }); $q.trigger('focus'); },
      create: function () { location.href = 'create-group.html'; }, discover: function () { setUrl({ tab: 'discover' }); }
    };
    $page.on('click', '[data-action]', function () { var fn = actions[this.getAttribute('data-action')]; if (fn) { fn(); } })
      .on('click', '[data-seg]', function () { setUrl({ tab: this.getAttribute('data-seg') }); })
      .on('click', '[data-facet]', function () { var key = this.getAttribute('data-facet'); if (key === 'open') { setUrl({ open: !url.open }); } else { facetMenu(this, key); } });
    $q.on('input', UC.util.debounce(function () { setUrl({ q: $q.val() }); }, 200));
    Chat.bindGroupCards($list);
    $(document).on('uc:lang uc:chat', function () { if (loaded) { render(); } });
    $(window).on('popstate', function () { if (loaded) { readUrl(); render(); } });

    function start() {
      var id = qs.get('group');
      loaded = false; readUrl(); $list.html('<div class="chat-groups" aria-busy="true">' + new Array(7).join('<div class="skeleton chat-groups__skeleton"></div>') + '</div>');
      Chat.load().then(function () { loaded = true; Chat.updateBadge(); render(); if (id) { qs.set({ group: '' }); openInvite(id); } }, function () { UC.ui.state($list, 'error'); });
    }
    start();
  });
})(jQuery, window.UC);
