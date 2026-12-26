/* UniChat seed data: "groups" · OWNER: Dev 2
   kind: study | club | council | general. Only study groups that are not "invite" appear in Study group discovery.
   members[] holds the people we know; extra counts members without a profile in the mock data. */
(function () {
  'use strict';
  var at = UC.seedTime.at;
  function m(id, role) { return { id: id, role: role || 'member' }; }
  function group(o) {
    return Object.assign({ kind: 'study', courseCode: null, relatedCourses: [], faculty: 'FIEK', year: 2, description: '', max: 12, privacy: 'approval',
      days: [], time: '', place: '', members: [], extra: 0, invited: [], waitlist: [], createdAt: at(40, '12:00') }, o);
  }

  UC.seed.add('groups', [
    group({ id: 'g_ds', name: 'DS Exam Prep', courseCode: 'CS201', relatedCourses: ['CS305'], max: 12, privacy: 'approval', createdBy: 'u_era',
      description: 'Weekly revision of lectures and past exams. Beginners welcome.', days: ['tue'], time: '16:00', place: 'FIEK library, Room 3',
      members: [m('u_era', 'admin'), m('u_dritona'), m('u_liridon'), m('u_arta', 'admin'), m('u_blerim'), m('p_rina'), m('p_besnik'), m('p_arbnora')] }),
    group({ id: 'g_circuit', name: 'Circuit Crew', courseCode: 'CS204', max: 8, privacy: 'public', createdBy: 'p_teuta',
      description: 'Lab prep, breadboard sessions and exam problems.', days: ['wed'], time: '18:00', place: 'Lab C-12',
      members: [m('p_teuta', 'admin'), m('p_drita')], extra: 3 }),
    group({ id: 'g_calc', name: 'Calculus Lab', courseCode: 'MAT102', year: 1, max: 15, privacy: 'approval', createdBy: 'p_arbnora',
      description: 'Solving past papers together, one chapter a week.', days: ['mon'], time: '17:00', place: 'Room A-204',
      members: [m('p_arbnora', 'admin')], extra: 10 }),
    group({ id: 'g_embedded', name: 'Embedded Beginners', courseCode: 'CS310', year: 3, max: 10, privacy: 'public', createdBy: 'p_luan',
      description: 'Arduino and STM32 hands-on projects for Year 2–3.', days: ['sat'], time: '11:00', place: 'Lab C-05',
      members: [m('p_luan', 'admin')], extra: 5 }),
    group({ id: 'g_linalg', name: 'Linear Algebra Y2', courseCode: 'MAT101', max: 9, privacy: 'approval', createdBy: 'u_dritona',
      description: 'Proofs, eigenvalues and exam practice.', days: ['thu'], time: '15:00', place: 'Room A-110',
      members: [m('u_dritona', 'admin'), m('u_arta'), m('u_era'), m('u_liridon'), m('p_rina'), m('p_besnik'), m('p_luan'), m('p_teuta'), m('p_fjolla')] }),
    group({ id: 'g_thesis', name: 'Thesis Writers', topic: 'Final-year project', year: 3, max: 8, privacy: 'approval', createdBy: 'p_gentjan',
      description: 'Accountability group for bachelor thesis writing.', days: ['fri'], time: '14:00', place: 'National Library',
      members: [m('p_gentjan', 'admin')], extra: 3 }),

    group({ id: 'g_robotics', kind: 'club', name: 'Robotics Club', max: 60, createdBy: 'p_robotics', description: 'Robots, competitions and open lab nights.',
      days: ['fri'], time: '17:00', place: 'Lab C-05', members: [m('p_robotics', 'admin'), m('u_arta'), m('u_liridon'), m('p_luan'), m('p_teuta')], extra: 26 }),
    group({ id: 'g_council', kind: 'council', name: 'Student Council FIEK', max: 200, createdBy: 'u_council', description: 'News from your student representatives.',
      members: [m('u_council', 'admin'), m('u_arta'), m('u_era'), m('u_blerim'), m('u_dritona')], extra: 84 }),
    group({ id: 'g_hackathon', kind: 'general', name: 'Hackathon Team 2025', max: 6, privacy: 'invite', createdBy: 'u_liridon', createdAt: UC.seedTime.monthsAgo(6),
      members: [m('u_liridon', 'admin'), m('u_arta'), m('p_luan')] }),
    group({ id: 'g_erasmus', kind: 'general', name: 'Erasmus info', max: 100, privacy: 'invite', createdBy: 'u_secretariat', createdAt: UC.seedTime.monthsAgo(9),
      members: [m('u_secretariat', 'admin'), m('u_arta'), m('u_hana')], extra: 41 })
  ]);
})();
