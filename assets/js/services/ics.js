/* UniChat services · ics.js · OWNER: Dev 4 (starter version by Dev 1)
   UC.ics.download([{ title, start: Date|ISO, end: Date|ISO, location, description }], 'timetable.ics')
   Builds an iCalendar file in the browser and triggers a download (Timetable, announcements, exams). */
(function ($, w) {
  'use strict';
  var UC = w.UC;
  function fmt(d) { return new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function esc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  UC.ics = {
    build: function (events) {
      var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UniChat//EN', 'CALSCALE:GREGORIAN'];
      events.forEach(function (e) {
        lines.push('BEGIN:VEVENT', 'UID:' + UC.util.uid('ev') + '@unichat', 'DTSTAMP:' + fmt(new Date()), 'DTSTART:' + fmt(e.start), 'DTEND:' + fmt(e.end || e.start),
          'SUMMARY:' + esc(e.title), 'LOCATION:' + esc(e.location), 'DESCRIPTION:' + esc(e.description), 'END:VEVENT');
      });
      lines.push('END:VCALENDAR'); return lines.join('\r\n');
    },
    download: function (events, filename) {
      var blob = new Blob([UC.ics.build(events)], { type: 'text/calendar' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename || 'unichat.ics'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    }
  };
})(jQuery, window);
