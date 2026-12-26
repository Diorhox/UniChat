/* UniChat seed data: "chatStates" · OWNER: Dev 2
   One row per person per chat (or per course channel, scope "ch:CS201:materials"). id = "<scope>:<userId>".
   readAt      messages after this date are unread
   archivedAt  hidden from the main list until a newer message arrives (unless muted)
   mutedUntil  ISO date or "forever"
   request     pending | accepted | deleted | blocked   (message requests inbox)
   blocked     true when the person blocked the other side of a direct chat */
(function () {
  'use strict';
  var at = UC.seedTime.at, ago = UC.seedTime.monthsAgo;
  function s(scope, userId, o) { return Object.assign({ id: scope + ':' + userId, scope: scope, userId: userId, createdAt: at(0, '00:00') }, o); }

  UC.seed.add('chatStates', [
    // Arta: 2 unread from Blerim, 5 unread in DS Exam Prep, everything else read
    s('c_blerim', 'u_arta', { readAt: at(0, '09:37') }),
    s('c_ds', 'u_arta', { readAt: at(1, '21:00') }),
    s('c_valdrin', 'u_arta', { readAt: at(1, '10:00') }),
    s('c_linalg', 'u_arta', { readAt: at(1, '09:00') }),
    s('c_era', 'u_arta', { readAt: at(3, '20:00') }),
    s('c_robotics', 'u_arta', { readAt: at(3, '20:00'), mutedUntil: UC.seedTime.ahead(1, '08:00') }),
    s('c_council', 'u_arta', { readAt: at(4, '20:00') }),
    s('c_visar', 'u_arta', { request: 'pending' }),
    s('c_hana', 'u_arta', { request: 'pending' }),
    s('c_hackathon', 'u_arta', { readAt: ago(2), archivedAt: ago(2) }),
    s('c_erasmus', 'u_arta', { readAt: ago(4), archivedAt: ago(4) }),
    s('c_gentjan', 'u_arta', { readAt: ago(11), archivedAt: ago(11) }),
    s('ch:CS201:general-discussion', 'u_arta', { readAt: at(2, '12:00') }),
    s('ch:CS201:materials', 'u_arta', { readAt: at(0, '09:20') }),
    s('ch:CS201:questions', 'u_arta', { readAt: at(0, '10:00') }),

    // the other side: this is what turns the ticks blue
    s('c_blerim', 'u_blerim', { readAt: at(0, '09:41') }),
    s('c_ds', 'u_era', { readAt: at(0, '09:12') }),
    s('c_ds', 'u_liridon', { readAt: at(0, '09:09') }),
    s('c_ds', 'u_dritona', { readAt: at(0, '09:05') }),
    s('c_ds', 'u_blerim', { readAt: at(0, '09:12') }),
    s('c_valdrin', 'u_valdrin', { readAt: at(1, '09:50') }),
    s('c_era', 'u_era', { readAt: at(3, '20:00') }),
    s('c_linalg', 'u_dritona', { readAt: at(1, '09:00') }),
    s('c_council', 'u_council', { readAt: at(4, '20:00') }),
    s('c_gentjan', 'p_gentjan', { readAt: ago(11) }),
    s('c_val_hana', 'u_valdrin', { request: 'pending' }),
    s('c_sec_council', 'u_secretariat', { readAt: at(1, '14:00') })
  ]);
})();
