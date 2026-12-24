/* UniChat · Component gallery · OWNER: Dev 1. Renders every UC.ui helper so you can copy its usage. */
(function ($, UC) {
  'use strict';
  var UI = UC.ui;
  UC.ready(function () {
    $('#g-buttons').html(
      ['primary', 'secondary', 'tonal', 'danger', 'outline-danger', 'ghost'].map(function (v) { return UI.button(v, { variant: v }); }).join('') +
      UI.button('With icon', { icon: 'plus' }) + UI.button('Small', { size: 'sm', variant: 'secondary' }) + UI.button('Large', { size: 'lg' }) +
      '<button class="btn btn--primary is-loading" disabled><span>Loading</span></button>');
    $('#g-chips').html(
      ['student', 'professor', 'staff', 'council', 'admin'].map(UI.roleChip).join('') + UI.officialBadge() + UI.communityBadge() + UI.verifiedBadge() +
      UI.chip('Urgent', { tone: 'danger' }) + UI.chip('Pending', { tone: 'warning' }) + UI.chip('Exams', { tone: 'gold' }) + UI.chip('Neutral', { tone: 'neutral', icon: 'clock' }));
    var users = UC.api._all('users');
    function byId(id) { return users.filter(function (u) { return u.id === id; })[0]; }
    $('#g-avatars').html([28, 36, 48, 64].map(function (s) { return UI.avatar(users[0], { size: s }); }).join('') +
      ['u_valdrin', 'u_secretariat', 'u_council', 'u_mod'].map(function (id) { return UI.avatar(byId(id), { size: 48 }); }).join('') +
      users.slice(1, 5).map(function (u) { return UI.avatar(u, { size: 40 }); }).join(''));
    $('#g-official').html(UI.officialBadge() + UI.chip('Exams', { tone: 'gold' }));
    $('#g-community').html(UI.communityBadge() + UI.chip('Question', { tone: 'warning' }));
    $('#g-seg').html(UI.segmented([{ key: 'official', label: 'Official' }, { key: 'community', label: 'Community' }, { key: 'courses', label: 'My courses' }], 'official'));
    $('#g-tabs').html(UI.tabs([{ key: 'o', label: 'Overview' }, { key: 'a', label: 'Announcements', count: 3 }, { key: 'm', label: 'Materials' }], 'o'));
    $('#g-callouts').html(UI.callout('Information message.') + UI.callout('Warning: registration closes soon.', { tone: 'warning', icon: 'alert' }) +
      UI.callout('Something went wrong.', { tone: 'danger', icon: 'alert' }) + UI.callout('Saved successfully.', { tone: 'success', icon: 'checkcircle' }) + UI.progress(62) + UI.progress(85, { tone: 'success' }));
    $('#g-state-buttons').html(['loading', 'empty', 'error'].map(function (k) { return UI.button(k, { variant: 'secondary', size: 'sm', attrs: { 'data-state': k } }); }).join(''));
    UI.state('#g-state-box', 'loading');
    $('#g-overlays').html(UI.button('Success toast', { variant: 'secondary', attrs: { 'data-o': 'toast-ok' } }) + UI.button('Error toast', { variant: 'secondary', attrs: { 'data-o': 'toast-err' } }) +
      UI.button('Open modal', { variant: 'secondary', attrs: { 'data-o': 'modal' } }) + UI.button('Confirm dialog', { variant: 'outline-danger', attrs: { 'data-o': 'confirm' } }));
    $('#g-icons').html(UC.icon.names.map(function (n) { return '<div class="flex items-center gap-2 text-2">' + UC.icon(n, { cls: 'icon--lg' }) + '<code class="text-xs">' + n + '</code></div>'; }).join(''));

    $('#gallery').on('click', '[data-state]', function () {
      UI.state('#g-state-box', this.getAttribute('data-state'), { icon: 'search', title: 'No results', text: 'Try different keywords.', action: { label: 'Clear filters', variant: 'secondary' } });
    }).on('click', '[data-action="retry"]', function () {
      UI.state('#g-state-box', 'loading'); setTimeout(function () { UI.state('#g-state-box', 'empty', { title: 'Loaded after retry' }); }, 700);
    }).on('click', '[data-o]', function () {
      var k = this.getAttribute('data-o');
      if (k === 'toast-ok') { UI.toast('Saved successfully', { type: 'success' }); }
      if (k === 'toast-err') { UI.toast('Could not save. Try again.', { type: 'error' }); }
      if (k === 'modal') { UI.modal.open({ title: 'Create post', html: '<div class="field"><label class="field__label" for="m-t">Title</label><input class="input" id="m-t" autofocus></div>', actions: [{ label: 'Cancel', variant: 'secondary' }, { label: 'Post', variant: 'primary', value: 'ok' }] }); }
      if (k === 'confirm') { UI.confirm({ title: 'Delete message?', text: 'This removes the message for everyone in the chat.', danger: true, confirmLabel: 'Delete' }).then(function (ok) { UI.toast(ok ? 'Deleted' : 'Cancelled', { type: ok ? 'success' : 'info' }); }); }
    });
  });
})(jQuery, window.UC);
