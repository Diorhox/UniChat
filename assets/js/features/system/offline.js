(function ($, UC) {
  'use strict';
  UC.ready(function () { $('#retry').on('click', function () { if (history.length > 1) { history.back(); } else { location.reload(); } }); });
})(jQuery, window.UC);
