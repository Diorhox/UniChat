/* UniChat seed helper · OWNER: Dev 2. Load it BEFORE the other chat seed files (first in data-data).
   Seed rows use dates relative to the first visit, so the demo always shows "Today", "Yesterday", "Mon"…
   Before 10:15 the whole story moves one day back: a seeded message must never be in the future. */
(function () {
  'use strict';
  function clock(date, hm) { var p = hm.split(':'); date.setHours(+p[0], +p[1], 0, 0); return date; }

  UC.seedTime = {
    /** at(1, '09:41') → yesterday 09:41 */
    at: function (daysAgo, hm) {
      var now = new Date(), late = now.getHours() * 60 + now.getMinutes() < 615 ? 1 : 0;
      now.setDate(now.getDate() - daysAgo - late);
      return clock(now, hm).toISOString();
    },
    /** ahead(1, '08:00') → tomorrow 08:00, always counted from the real clock */
    ahead: function (days, hm) { var d = new Date(); d.setDate(d.getDate() + days); return clock(d, hm).toISOString(); },
    /** nextWeekday(3, '10:30') → the next Wednesday (0 = Sunday), never today */
    nextWeekday: function (dow, hm) { var d = new Date(); d.setDate(d.getDate() + (((dow - d.getDay() + 6) % 7) + 1)); return clock(d, hm).toISOString(); },
    minutesAgo: function (n) { return new Date(Date.now() - n * 60000).toISOString(); },
    monthsAgo: function (n) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return clock(d, '12:00').toISOString(); }
  };
})();
