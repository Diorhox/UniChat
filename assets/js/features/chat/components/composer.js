/* ==========================================================================
   UniChat · chat composer · OWNER: Dev 2
     var composer = UC.chat.composer('#chat-composer', { onSend: fn({text, files, replyTo}), onEdit: fn(message, text), onTyping: fn, menu: fn → items, onMenu: fn(key) });
     composer.reply(message) · composer.edit(message) · composer.draft() · composer.reset(draft) · composer.focus()
   Enter sends, Shift+Enter adds a line, Esc cancels a reply or an edit. Files are checked in the browser only (type, 25 MB in total).
   ========================================================================== */
(function ($, UC) {
  'use strict';
  var Chat = UC.chat, t = UC.i18n.t, ui = Chat.ui;
  var ALLOWED = /\.(png|jpe?g|gif|webp|svg|heic|pdf|docx|xlsx|pptx|zip)$/i;
  var ACCEPT = 'image/*,.pdf,.docx,.xlsx,.pptx,.zip';
  var EMOJI = '😀 😄 😂 😊 😍 😎 🤔 😅 😴 😢 😮 😡 👍 👎 👏 🙌 🙏 💪 👋 🤝 ❤️ 🔥 🎉 ✅ ❌ ⭐ 📚 📎 📝 💡 ⏰ ☕'.split(' ');

  /** Small JPEG preview, so image messages survive a reload without storing the file */
  function thumbnail(file) {
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(file.type) || !window.createImageBitmap) { return Promise.resolve(null); }
    return window.createImageBitmap(file).then(function (img) {
      var scale = Math.min(1, 240 / Math.max(img.width, img.height)), c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
      g.fillStyle = 'white'; g.fillRect(0, 0, c.width, c.height);     // transparent PNGs would turn black in a JPEG
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.72);
    }).catch(function () { return null; });
  }

  Chat.composer = function (root, o) {
    var $root = $(root), files = [], replyTo = null, editing = null, lastTyping = 0;
    $root.addClass('chat-composer').html('<div class="chat-composer__top"></div><p class="chat-composer__error field__error" role="alert"></p>' + ui.composerRow(o) +
      '<input type="file" class="chat-composer__file" multiple hidden accept="' + ACCEPT + '"><input type="file" class="chat-composer__photo" multiple hidden accept="image/*">');
    var $input = $root.find('.chat-composer__input'), $error = $root.find('.chat-composer__error');

    function top() {
      $root.find('.chat-composer__top').html((editing ? ui.editBar() : replyTo ? ui.replyBar(replyTo) : '') + (files.length && !editing ? ui.tray(files) : ''));
      $root.toggleClass('chat-composer--editing', !!editing);
      $input.attr('placeholder', replyTo ? t('chat.composer.replyPh') : o.placeholder || t('chat.composer.placeholder'));
    }
    function error(msg) { $error.text(msg || '').toggle(!!msg); }
    function grow() { var el = $input[0]; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight + 2, 132) + 'px'; }
    function clear() { files = []; replyTo = null; editing = null; error(''); $input.val(''); top(); grow(); }

    function addFiles(list) {
      var problem = '';
      Array.prototype.forEach.call(list, function (file) {
        var total = files.reduce(function (n, f) { return n + f.size; }, 0);
        if (!ALLOWED.test(file.name)) { problem = t('chat.err.fileType', { name: file.name }); return; }
        if (total + file.size > Chat.MAX_BYTES) { problem = t('chat.err.fileSize', { name: file.name, max: Chat.fileSize(Chat.MAX_BYTES) }); return; }
        var f = { id: UC.util.uid('f'), name: file.name, size: file.size };
        files.push(f); Chat.keepFile(f.id, file);
        thumbnail(file).then(function (src) { if (src) { f.thumb = src; top(); } });
      });
      top(); error(problem);
    }
    function submit() {
      var text = $.trim($input.val());
      if (editing) {
        if (!text) { error(t('chat.err.emptyEdit')); return; }
        var m = editing; clear(); if (text !== m.text) { o.onEdit(m, text); } return;
      }
      if (!text && !files.length) { $input.trigger('focus'); return; }
      var payload = { text: text, files: files, replyTo: replyTo ? replyTo.id : null };
      clear(); $input.trigger('focus'); o.onSend(payload);
    }

    $root.off('.composer').on('submit.composer', 'form', function (e) { e.preventDefault(); submit(); })
      .on('keydown.composer', '.chat-composer__input', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.originalEvent.isComposing) { e.preventDefault(); submit(); }
        if (e.key === 'Escape' && (replyTo || editing)) { e.stopPropagation(); clear(); }
      })
      .on('input.composer', '.chat-composer__input', function () {
        grow(); error('');
        if (o.onTyping && Date.now() - lastTyping > 2000) { lastTyping = Date.now(); o.onTyping(); }
      })
      .on('change.composer', 'input[type=file]', function () { addFiles(this.files); this.value = ''; $input.trigger('focus'); })
      .on('click.composer', '[data-composer]', function () {
        var key = this.getAttribute('data-composer'), id = this.getAttribute('data-file'), items = key === 'attach' && o.menu ? o.menu() : null;
        if (key === 'cancel') { clear(); $input.trigger('focus'); }
        if (key === 'remove') { files = files.filter(function (f) { return f.id !== id; }); error(''); top(); $input.trigger('focus'); }
        if (key === 'image') { $root.find('.chat-composer__photo').trigger('click'); }
        if (key === 'attach') {
          if (!items) { $root.find('.chat-composer__file').trigger('click'); return; }
          Chat.menu(this, [{ key: 'file', icon: 'file', label: t('chat.composer.file') }].concat(items), function (k) {
            if (k === 'file') { $root.find('.chat-composer__file').trigger('click'); } else { o.onMenu(k); }
          });
        }
        if (key === 'emoji') {
          Chat.popover(this, '<div class="chat-emoji" role="group" aria-label="' + UC.util.esc(t('chat.composer.emoji')) + '">' + EMOJI.map(function (x) { return '<button type="button" data-pick="' + x + '">' + x + '</button>'; }).join('') + '</div>', function (x) {
            var el = $input[0], at = el.selectionStart, v = el.value;
            el.value = v.slice(0, at) + x + v.slice(el.selectionEnd); el.selectionStart = el.selectionEnd = at + x.length; $input.trigger('focus'); grow();
          });
        }
      });
    top(); error('');

    return {
      reply: function (m) { if (editing) { clear(); } replyTo = m; top(); $input.trigger('focus'); },
      edit: function (m) { clear(); editing = m; $input.val(m.text); top(); grow(); $input.trigger('focus'); },
      focus: function () { $input.trigger('focus'); },
      /** What is typed right now, so the page can keep one draft per chat */
      draft: function () { return editing ? null : { text: $input.val(), files: files, replyTo: replyTo }; },
      reset: function (d) { clear(); if (d) { $input.val(d.text); files = d.files; replyTo = d.replyTo; top(); grow(); } }
    };
  };
})(jQuery, window.UC);
