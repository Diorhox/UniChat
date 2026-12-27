/* UniChat seed data: "courses". Owner: Dev 4 */
UC.seed.add('courses', [
  { id: 'CS201', code: 'CS201', name: 'Data Structures', professorId: 'u_valdrin', ects: 6,
    schedule: [
      { day: 'Monday', from: '10:00', to: '12:00', room: 'A-101' },
      { day: 'Wednesday', from: '10:00', to: '12:00', room: 'A-101' }
    ] },
  { id: 'MAT101', code: 'MAT101', name: 'Linear Algebra', professorId: 'u_mimoza', ects: 6,
    schedule: [
      { day: 'Monday', from: '14:00', to: '16:00', room: 'B-014' },
      { day: 'Thursday', from: '10:00', to: '12:00', room: 'B-014' }
    ] },
  { id: 'CS204', code: 'CS204', name: 'Digital Electronics', professorId: 'u_arben', ects: 6,
    schedule: [
      { day: 'Tuesday', from: '08:00', to: '10:00', room: 'Lab 2' },
      { day: 'Friday', from: '12:00', to: '14:00', room: 'A-102' }
    ] }
]);
