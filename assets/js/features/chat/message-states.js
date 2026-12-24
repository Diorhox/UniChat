/* ==========================================================================
   UniChat · Message states & overlays · OWNER: Dev 2 (internal reference board, like pages/system/components.html)
   Every sample below is drawn by the real components, so this page shows what the chat screens really use.
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, esc = UC.util.esc, t = UC.i18n.t, MB = 1048576;

  UC.ready(function () {
    var ui = Chat.ui, loaded = false;

    function sample(o) {
      return $.extend({ id: 'demo_' + Math.random().toString(36).slice(2, 8), conversationId: 'c_blerim', senderId: Chat.me.id, type: 'text', text: '', files: [], replyTo: null, reactions: {}, starredBy: [], createdAt: new Date(new Date().setHours(9, 36, 0, 0)).toISOString() }, o);
    }
    function put(id, html) { $('#state-' + id).html(html); }
    function dialog(title, text, actions) { return '<div class="modal modal--sm chat-board__dialog"><div class="modal__header"><h3 class="modal__title">' + esc(title) + '</h3></div><div class="modal__body"><p class="text-2">' + esc(text) + '</p></div><div class="modal__footer">' + actions + '</div></div>'; }
    function picture(hue) { return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="92" height="92"><rect width="92" height="92" fill="hsl(' + hue + ' 60% 82%)"/><circle cx="30" cy="30" r="10" fill="white"/><path d="M0 92l34-40 20 22 14-14 24 32z" fill="hsl(' + hue + ' 45% 58%)"/></svg>'); }

    function render() {
      var incoming = sample({ senderId: 'u_blerim', text: t('chat.states.incoming'), reactions: { like: [Chat.me.id] } }), can = { reply: true, forward: true, pin: true, edit: true, remove: true };
      put('menu', Chat.menuHtml(ui.contextItems(incoming, can)));
      put('reactions', ui.reactionPicker(incoming) + ui.message(incoming, { ticks: false }));
      put('delete', dialog(t('chat.delete.title'), t('chat.delete.text'), UC.ui.button(t('common.cancel'), { variant: 'secondary' }) + UC.ui.button(t('common.delete'), { variant: 'danger' })));
      put('reply', '<div class="chat-composer"><div class="chat-composer__top">' + ui.replyBar(incoming) + '</div>' + ui.composerRow({ placeholder: t('chat.composer.replyPh') }) + '</div>');
      put('edit', '<div class="chat-composer chat-composer--editing"><div class="chat-composer__top">' + ui.editBar() + '</div>' + ui.composerRow() + '</div>');
      $('#state-edit .chat-composer__input').val(t('chat.states.editing'));
      put('send', ui.message(sample({ text: t('chat.states.sending'), _status: 'sending' }), {}) + ui.message(sample({ text: t('chat.states.sent'), createdAt: new Date(Date.now() + 60000).toISOString() }), {}) + ui.message(sample({ text: t('chat.states.read'), createdAt: Chat.state('c_blerim', 'u_blerim').readAt || UC.util.isoNow() }), {}) + ui.message(sample({ text: t('chat.states.failed'), _status: 'failed' }), {}) + ui.typing(Chat.person('u_blerim')));
      put('empty', ui.emptyThread({ type: 'direct', memberIds: [Chat.me.id, 'u_era'] }));
      put('loading', UC.ui.skeleton('list', 4));
      put('tray', ui.tray([{ id: 'd1', name: 'Breadboard_1.jpg', size: 2.4 * MB, thumb: picture(220) }, { id: 'd2', name: 'Breadboard_2.jpg', size: 3.2 * MB, thumb: picture(170) }, { id: 'd3', name: 'DE_Lab3_notes.pdf', size: 1.2 * MB }]));
    }

    // the samples are not wired to a chat: buttons only answer with a toast
    $('#page-content').on('click', '.chat-board button', function (e) { e.preventDefault(); if (this.getAttribute('data-action') === 'retry') { start(); return; } UC.ui.toast(t('chat.states.demo'), { type: 'info' }); }).on('submit', 'form', function (e) { e.preventDefault(); });
    $(document).on('uc:lang', function () { if (loaded) { render(); } });
    function start() {
      Chat.load().then(function () { Chat.me = Chat.me || Chat.find('users', UC.auth.DEMO.student); loaded = true; render(); }, function () { UC.ui.state('#state-menu', 'error'); });
    }
    start();
  });
})(jQuery, window.UC);
