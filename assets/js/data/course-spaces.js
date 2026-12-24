/* UniChat seed data: "courseSpaces" · OWNER: Dev 2
   The courses that own chat channels (every course gets the same 5 channels, see UC.chat.CHANNELS).
   Dev 4 owns data/courses.js, which is still empty. Rows here are matched by course CODE, so once Dev 4 ships
   the real list only UC.chat.load() has to change. Enrolment lives in chatProfiles[].courses. */
UC.seed.add('courseSpaces', [
  { id: 'CS201', code: 'CS201', name: 'Data Structures', professorId: 'u_valdrin', memberCount: 142 },
  { id: 'CS204', code: 'CS204', name: 'Digital Electronics', professorId: 'u_arben', memberCount: 118 },
  { id: 'MAT101', code: 'MAT101', name: 'Linear Algebra', professorId: 'u_mimoza', memberCount: 164 },
  { id: 'MAT102', code: 'MAT102', name: 'Calculus II', professorId: 'p_besa', memberCount: 151 },
  { id: 'CS310', code: 'CS310', name: 'Microcontrollers', professorId: 'p_ilir', memberCount: 74 },
  { id: 'CS305', code: 'CS305', name: 'Algorithms', professorId: 'u_valdrin', memberCount: 96 }
]);
