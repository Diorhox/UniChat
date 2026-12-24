/* UniChat seed data · users · OWNER: Dev 1
   Fictional people. Every account uses the demo password in UC.config.demoPassword ("demo1234").
   Fields: id, name, email, password, role, verified, faculty, program, year, bio, privacy, officeHours, createdAt */
(function () {
  var PRIV = { whoCanMessage: 'everyone', profileVisibility: 'university', appearInSearch: true, readReceipts: true };
  var FIEK = 'FIEK', PROG = 'Computer and Software Engineering';
  function s(id, name, year, bio) {
    return { id: id, name: name, email: name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.') + '@student.uni-pr.edu', password: 'demo1234',
      role: 'student', verified: true, faculty: FIEK, program: PROG, year: year, bio: bio || '', privacy: Object.assign({}, PRIV), createdAt: '2026-10-05T08:00:00.000Z' };
  }
  var OH = [{ day: 'Monday', from: '10:00', to: '12:00', room: 'B-214' }, { day: 'Wednesday', from: '14:00', to: '15:00', room: 'B-214' }];
  function p(id, name, email, title, dept, courses) {
    return { id: id, name: name, email: email, password: 'demo1234', role: 'professor', verified: true, faculty: FIEK, program: dept, title: title, courses: courses,
      bio: '', privacy: Object.assign({}, PRIV), officeHours: OH, createdAt: '2026-09-01T08:00:00.000Z' };
  }
  UC.seed.add('users', [
    s('u_arta', 'Arta Krasniqi', 2, 'Second-year student who loves robotics and embedded systems.'),
    s('u_blerim', 'Blerim Gashi', 2),
    s('u_era', 'Era Berisha', 2, 'Admin of the DS Exam Prep study group.'),
    s('u_dritona', 'Dritona Shala', 2),
    s('u_liridon', 'Liridon Morina', 2),
    s('u_visar', 'Visar Hoti', 2),
    s('u_hana', 'Hana Dervishi', 3),
    p('u_valdrin', 'Prof. Dr. Valdrin Kastrati', 'v.kastrati@uni-pr.edu', 'Associate Professor', 'Computer Engineering', ['Data Structures', 'Algorithms']),
    p('u_mimoza', 'Prof. Dr. Mimoza Gjoka', 'm.gjoka@uni-pr.edu', 'Full Professor', 'Mathematics', ['Linear Algebra', 'Discrete Mathematics']),
    p('u_arben', 'Prof. Dr. Arben Shala', 'a.shala@uni-pr.edu', 'Associate Professor', 'Electronics', ['Digital Electronics', 'Circuits']),
    { id: 'u_secretariat', name: 'Faculty Secretariat', email: 'secretariat.fiek@uni-pr.edu', password: 'demo1234', role: 'staff', verified: true, faculty: FIEK, program: '',
      bio: 'Official announcements and forms for FIEK students. Room A-001, Mon–Fri 09:00–15:00.', privacy: Object.assign({}, PRIV), createdAt: '2026-09-01T08:00:00.000Z' },
    { id: 'u_council', name: 'Student Council FIEK', email: 'council.fiek@student.uni-pr.edu', password: 'demo1234', role: 'council', verified: true, faculty: FIEK, program: '',
      bio: 'Official representation of FIEK students.', privacy: Object.assign({}, PRIV), createdAt: '2026-09-15T08:00:00.000Z' },
    { id: 'u_mod', name: 'Moderator Team', email: 'moderation@uni-pr.edu', password: 'demo1234', role: 'admin', verified: true, faculty: 'UniChat', program: '',
      bio: 'Platform moderators.', privacy: Object.assign({}, PRIV), createdAt: '2026-09-01T08:00:00.000Z' }
  ]);
})();
