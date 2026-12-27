(function ($, UC) {
  'use strict';
  UC.ready(function () {
    var esc = UC.util.esc, t = function (k) { return UC.i18n.t(k); };
    var k = function (key) { return esc(t('feed.polls.' + key)); };
    var user = UC.auth.current(), polls = [], tab = 'active';

    function closed(p) { return new Date(p.closesAt) < new Date(); }
    function draw() {
      UC.ui.render('#poll-tabs', UC.ui.segmented(['active', 'closed'].map(function (x) { return { key: x, label: t('feed.polls.' + x) }; }), tab));
      var list = polls.filter(function (p) { return closed(p) === (tab === 'closed'); });
      if (!list.length) { return UC.ui.state('#poll-list', 'empty', { title: t('feed.polls.empty') }); }
      UC.ui.render('#poll-list', list.map(function (p) {
        var show = closed(p) || p.voters.indexOf(user.id) > -1;
        var total = p.options.reduce(function (sum, o) { return sum + o.votes; }, 0);
        return '<article class="card feed-card feed-card--community" data-id="' + esc(p.id) + '"><h2 class="feed-card__title">' + esc(p.question) + '</h2>' +
          p.options.map(function (o, i) {
            if (!show) { return UC.ui.button(o.label, { variant: 'secondary', attrs: { 'data-vote': i } }); }
            var pct = total ? Math.round(o.votes / total * 100) : 0;
            return '<div class="poll-option"><span>' + esc(o.label) + ' · ' + pct + '%</span><progress max="100" value="' + pct + '"></progress></div>';
          }).join('') + '<span class="text-2">' + total + ' ' + k('votes') + '</span></article>';
      }).join(''));
    }
    function load() {
      UC.ui.state('#poll-list', 'loading');
      UC.api.collection('polls').list({ sort: '-createdAt' }).then(function (res) { polls = res; draw(); })
        .catch(function () { UC.ui.state('#poll-list', 'error'); });
    }
    function fail() { UC.ui.toast(t('state.error.title'), { type: 'error' }); }

    if (['council', 'staff'].indexOf(user.role) < 0) {
      $('#poll-new').remove();
    } else {
      UC.ui.render('#poll-new', '<h2 class="feed-card__title">' + k('create') + '</h2>' +
        '<div class="field"><label for="poll-q">' + k('question') + '</label><input id="poll-q" class="input" maxlength="200"></div>' +
        '<div class="field"><label for="poll-o">' + k('options') + '</label><textarea id="poll-o" class="textarea" rows="4"></textarea></div>' +
        '<div class="field"><label for="poll-d">' + k('closes') + '</label><input id="poll-d" class="input" type="date"></div>' +
        UC.ui.button(t('feed.polls.publish'), { attrs: { 'data-action': 'publish' } }));
    }
    $('#page-content')
      .on('click', '[data-action="retry"]', load)
      .on('click', '[data-seg]', function () { tab = $(this).data('seg'); draw(); })
      .on('click', '[data-vote]', function () {
        var $card = $(this).closest('[data-id]'), index = Number($(this).data('vote'));
        var p = polls.filter(function (x) { return x.id === $card.data('id'); })[0];
        if (p.voters.indexOf(user.id) > -1 || closed(p)) { return; }
        $card.find('[data-vote]').prop('disabled', true);
        var options = p.options.map(function (o, i) { return { label: o.label, votes: o.votes + (i === index ? 1 : 0) }; });
        UC.api.collection('polls').update(p.id, { options: options, voters: p.voters.concat(user.id) }).then(load).catch(fail);
      })
      .on('click', '[data-action="publish"]', function () {
        var question = $('#poll-q').val().trim(), day = $('#poll-d').val();
        var labels = $('#poll-o').val().split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        var end = new Date(day + 'T23:59:00');
        if (!question || labels.length < 2 || labels.length > 6 || !(end > new Date())) {
          return UC.ui.toast(t('feed.polls.invalid'), { type: 'error' });
        }
        UC.api.collection('polls').create({ authorId: user.id, question: question, voters: [], closesAt: end.toISOString(), createdAt: UC.util.isoNow(),
          options: labels.map(function (l) { return { label: l, votes: 0 }; }) }).then(function () {
          $('#poll-q, #poll-o, #poll-d').val(''); load();
        }).catch(fail);
      });
    load();
  });
})(jQuery, window.UC);
