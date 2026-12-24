/* UniChat seed data: "chatProfiles" · OWNER: Dev 2
   Chat-only facts about people, merged over data/users.js by UC.chat.person(id): presence, enrolled courses, quiet hours,
   suggested (order in the New chat dialog).
   Rows that start with "p_" are people without a demo account (they only appear inside chats and groups). */
(function () {
  'use strict';
  var CSE = 'Computer and Software Engineering', at = UC.seedTime.at;
  var OPEN = { whoCanMessage: 'everyone' };
  function student(id, name, year, courses, more) {
    return Object.assign({ id: id, name: name, role: 'student', verified: true, faculty: 'FIEK', program: CSE, year: year, courses: courses, privacy: OPEN, online: false, lastSeen: at(1, '21:10') }, more);
  }
  function professor(id, name, program) {
    return { id: id, name: name, role: 'professor', verified: true, faculty: 'FIEK', title: 'Associate Professor', program: program, privacy: OPEN,
      officeHours: [{ day: 'Thursday', from: '12:00', to: '13:00', room: 'B-108' }], quietHours: { from: '20:00', to: '08:00' }, repliesWithinDays: 2 };
  }

  UC.seed.add('chatProfiles', [
    // people with an account in users.js
    { id: 'u_arta', online: true, courses: ['CS201', 'CS204', 'MAT102', 'MAT101', 'CS310'] },
    { id: 'u_blerim', online: true, courses: ['CS204', 'CS201'], typingIn: 'c_blerim', replies: ['Perfect, thank you!', 'Got it, see you there.', 'Sounds good. I’ll bring the breadboard.'] },
    { id: 'u_era', online: true, suggested: 1, courses: ['CS201', 'MAT101'], replies: ['Great, I’ll tell the others.', 'Okay! See you at the library.', 'Thanks, that helps a lot.'] },
    { id: 'u_dritona', online: false, lastSeen: at(1, '22:15'), suggested: 2, courses: ['MAT101', 'CS201'] },
    { id: 'u_liridon', online: false, lastSeen: at(0, '09:10'), suggested: 4, courses: ['CS204', 'CS201', 'CS310'] },
    { id: 'u_visar', online: false, lastSeen: at(0, '10:03'), courses: ['CS201', 'CS305'] },
    { id: 'u_hana', online: false, lastSeen: at(1, '19:22'), courses: [] },
    { id: 'u_valdrin', quietHours: { from: '20:00', to: '08:00' }, repliesWithinDays: 2 },
    { id: 'u_mimoza', suggested: 3, quietHours: { from: '19:00', to: '08:00' }, repliesWithinDays: 2 },
    { id: 'u_arben', quietHours: { from: '20:00', to: '07:30' }, repliesWithinDays: 1 },
    { id: 'u_secretariat', online: false, lastSeen: at(1, '15:00') },
    { id: 'u_council', online: true },

    // people without an account
    student('p_drita', 'Drita Morina', 2, ['CS201', 'CS204'], { program: 'Electrical Engineering' }),
    student('p_fjolla', 'Fjolla Rama', 3, ['CS201', 'MAT101']),
    student('p_rina', 'Rina Hoxha', 2, ['CS201', 'MAT101']),
    student('p_besnik', 'Besnik Rexhepi', 2, ['CS201', 'MAT101']),
    student('p_arbnora', 'Arbnora Gashi', 2, ['CS201', 'MAT102']),
    student('p_luan', 'Luan Kelmendi', 2, ['MAT101', 'CS310']),
    student('p_teuta', 'Teuta Zeka', 2, ['MAT101', 'CS204']),
    student('p_gentjan', 'Gentjan Bytyqi', 3, []),
    student('p_albana', 'Albana Rexhepi', 1, [], { faculty: 'Law', program: 'Law', privacy: { whoCanMessage: 'courses' } }),
    professor('p_besa', 'Prof. Dr. Besa Limani', 'Mathematics'),
    professor('p_ilir', 'Prof. Dr. Ilir Deda', 'Electronics'),
    { id: 'p_robotics', name: 'Robotics Club', role: 'council', verified: true, faculty: 'FIEK', program: '', online: false, privacy: { whoCanMessage: 'everyone', appearInSearch: false } }
  ]);
})();
