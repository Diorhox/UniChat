(function ($, UC) {
  'use strict';
  UC.ready(function () {
    $(document).on('uc:lang', function () { window.location.reload(); });
    var $root = $('#screen-root');
    var esc = UC.util.esc;
    var t = UC.i18n.t;
    var key = 'academics:uploads:' + UC.auth.current().id;
    var seed = [];
    var onlySaved = UC.util.qs.get('saved', '') === '1';

    function draw() {
      var q = String($('#resource-search').val() || '').toLowerCase();
      var list = UC.store.get(key, []).concat(seed).filter(function (r) {
        return (r.title + ' ' + r.courseId).toLowerCase().indexOf(q) > -1 &&
          (!onlySaved || UC.bookmarks.has({ type: 'resource', id: r.id }));
      });
      if ($('#resource-sort').val() === 'title') {
        list.sort(function (a, b) { return a.title.localeCompare(b.title); });
      }
      $('#resource-list').html(list.map(function (r) {
        var type = r.file.split('.').pop().toUpperCase();
        return '<article class="card"><div class="academics-person"><span class="academics-file academics-file--' + esc(type.toLowerCase()) + '" aria-hidden="true">' + esc(type) + '</span>' +
          '<div><h2>' + esc(r.title) + '</h2><small>' + esc(r.file) + '</small></div></div>' +
          '<p class="academics-course__top"><span class="academics-badge">' + esc(r.courseId) + '</span>' +
          '<button type="button" class="btn btn--secondary" data-download="' + esc(r.id) + '">' + label('download') + '</button>' +
          bookmarkButton(r) + '</p></article>';
      }).join('') || '<p>' + esc(t('academics.resources.empty')) + '</p>');
    }

    function bookmarkButton(r) {
      var on = UC.bookmarks.has({ type: 'resource', id: r.id });
      return '<button type="button" class="btn ' + (on ? 'btn--tonal' : 'btn--secondary') + '" data-bookmark="' + esc(r.id) + '" aria-pressed="' + on + '">' +
        esc(t(on ? 'academics.resources.saved' : 'academics.resources.save')) + '</button>';
    }

    function label(name) { return esc(t('academics.resources.' + name)); }

    UC.ui.state($root, 'loading');
    $.when(UC.api.collection('resources').list(), UC.api.collection('courses').list()).then(function (resources, courses) {
      seed = resources;
      var options = courses.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('');

      UC.ui.render($root,
        '<form id="upload-form" class="card academics-form"><strong>' + label('add') + '</strong>' +
        '<input class="input" name="title" required aria-label="' + label('name') + '" placeholder="' + label('name') + '">' +
        '<select class="input" name="course" aria-label="' + label('course') + '">' + options + '</select>' +
        '<input class="input" type="file" name="file" required accept=".pdf,.docx,.pptx,.xlsx,.zip" aria-label="' + label('add') + '">' +
        '<button type="submit" class="btn btn--secondary">' + label('upload') + '</button></form>' +
        '<p class="academics-form"><input type="search" class="input" id="resource-search" aria-label="' + label('search') + '" placeholder="' + label('search') + '" value="' + esc(UC.util.qs.get('q', '')) + '">' +
        '<select class="input" id="resource-sort" aria-label="' + label('sort') + '"><option value="new">' + label('newest') + '</option>' +
        '<option value="title"' + (UC.util.qs.get('sort', '') === 'title' ? ' selected' : '') + '>' + label('az') + '</option></select>' +
        '<button type="button" class="btn btn--secondary" data-view="saved" aria-pressed="' + onlySaved + '">' + label('onlySaved') + '</button></p>' +
        '<div id="resource-list" class="academics-grid"></div>');
      draw();
    }, function () { UC.ui.state($root, 'error'); });

    $root.on('input', '#resource-search', function () {
      UC.util.qs.set({ q: this.value });
      draw();
    });

    $root.on('change', '#resource-sort', function () {
      UC.util.qs.set({ sort: this.value });
      draw();
    });

    // there is no server, so the download is a small placeholder text file
    $root.on('click', '[data-download]', function () {
      var id = $(this).attr('data-download');
      var r = UC.store.get(key, []).concat(seed).filter(function (x) { return x.id === id; })[0];
      var url = URL.createObjectURL(new Blob(['UniChat mock file: ' + r.title], { type: 'text/plain' }));
      var link = document.createElement('a');
      link.href = url;
      link.download = r.file + '.txt';
      link.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });

    $root.on('click', '[data-bookmark]', function () {
      UC.bookmarks.toggle({ type: 'resource', id: $(this).attr('data-bookmark') });
      draw();
    });

    $root.on('click', '[data-view="saved"]', function () {
      onlySaved = !onlySaved;
      $(this).attr('aria-pressed', onlySaved);
      UC.util.qs.set({ saved: onlySaved ? '1' : '' });
      draw();
    });

    $root.on('submit', '#upload-form', function (e) {
      e.preventDefault();
      var file = this.elements.file.files[0];
      var title = this.elements.title.value.trim();
      var courseId = this.elements.course.value;
      if (!title || !file) { return; }
      if (!/\.(pdf|docx|pptx|xlsx|zip)$/i.test(file.name) || file.size > 25 * 1024 * 1024) {
        return UC.ui.toast(t('academics.resources.invalid'));
      }
      UC.store.update(key, function (list) {
        return [{ id: 'up_' + Date.now(), title: title, courseId: courseId, file: file.name }].concat(list);
      }, []);
      this.reset();
      draw();
    });
  });
})(jQuery, window.UC);
