/* UniChat seed data: "conversations" · OWNER: Dev 2
   type "direct" lists memberIds; type "group" takes its members from groups[groupId]. pins[] are message ids.
   Last message, unread count and archive status are derived from "messages" and "chatStates", never stored here. */
(function () {
  'use strict';
  var at = UC.seedTime.at, ago = UC.seedTime.monthsAgo;
  function direct(id, a, b, createdAt) { return { id: id, type: 'direct', memberIds: [a, b], pins: [], createdAt: createdAt || at(30, '10:00') }; }
  function group(id, groupId, pins, createdAt) { return { id: id, type: 'group', groupId: groupId, pins: pins || [], createdAt: createdAt || at(40, '12:00') }; }

  UC.seed.add('conversations', [
    direct('c_blerim', 'u_arta', 'u_blerim'),
    group('c_ds', 'g_ds', ['m_ds_pin1', 'm_ds_pin2']),
    direct('c_valdrin', 'u_arta', 'u_valdrin'),
    group('c_linalg', 'g_linalg'),
    direct('c_era', 'u_arta', 'u_era'),
    group('c_robotics', 'g_robotics'),
    group('c_council', 'g_council'),
    // message requests
    direct('c_visar', 'u_visar', 'u_arta', at(0, '10:02')),
    direct('c_hana', 'u_hana', 'u_arta', at(1, '19:20')),
    // archived
    group('c_hackathon', 'g_hackathon', [], ago(6)),
    group('c_erasmus', 'g_erasmus', [], ago(9)),
    direct('c_gentjan', 'u_arta', 'p_gentjan', ago(14)),
    // chats that only other demo accounts see
    direct('c_val_blerim', 'u_blerim', 'u_valdrin'),
    direct('c_val_hana', 'u_hana', 'u_valdrin', at(1, '11:30')),
    direct('c_sec_council', 'u_secretariat', 'u_council')
  ]);
})();
