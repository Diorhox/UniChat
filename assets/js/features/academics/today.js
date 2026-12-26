(function ($, UC) {
  'use strict';
  UC.ready(function () {
    UC.ui.state($('#screen-root'), 'empty', { title: UC.i18n.t('academics.today.empty') });
  });
})(jQuery, window.UC);
