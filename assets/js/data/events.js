/* UniChat seed data: campus events. */
(function () {
  'use strict';
function upcomingCampusEvent(o) {
  function at(day, time) {
    var date = new Date();
    date.setDate(date.getDate() + day);
    var clock = time.split(':');
    date.setHours(Number(clock[0]), Number(clock[1]), 0, 0);
    return date.toISOString();
  }
  var start = at(o.day, o.time);
  var end = at(o.day, o.endTime);
  return {
    id: o.id, title: o.title, category: o.category, description: o.description,
    start: start, end: end, location: o.location, organizer: o.organizer,
    organizerId: o.organizerId, clubId: o.clubId || null, going: o.going,
    interested: o.interested, capacity: o.capacity, visibility: 'public', cover: o.cover,
    position: o.position, agenda: o.agenda || [], comments: []
  };
}

UC.seed.add('events', [
  {
    id: 'ev_winter_showcase', title: 'FIEK Winter Project Showcase', category: 'academic',
    description: 'Meet the student teams building useful things with code, circuits and a little imagination. Drop in for demos, conversations and warm drinks.',
    start: '2026-12-29T10:00:00+01:00', end: '2026-12-29T14:00:00+01:00', location: 'FIEK Atrium, B-100',
    organizer: 'FIEK Student Council', organizerId: 'u_council', clubId: 'cl_robotics', going: 84, interested: 36,
    capacity: 180, visibility: 'public', cover: 'lavender', position: { x: 64, y: 35 },
    agenda: ['Welcome & opening', 'Student project demos', 'Meet the teams'],
    comments: [{ id: 'cm_ev_1', userId: 'u_arta', text: 'Can’t wait to see the robotics demos!', createdAt: '2026-12-26T11:00:00+01:00' }]
  },
  {
    id: 'ev_boardgame', title: 'Board Games & Hot Chocolate', category: 'social',
    description: 'A relaxed afternoon of classics, new favourites and good company. Bring a game or just bring yourself.',
    start: '2026-12-30T16:30:00+01:00', end: '2026-12-30T19:30:00+01:00', location: 'FIEK Student Lounge',
    organizer: 'Campus Culture Club', organizerId: 'u_arta', clubId: 'cl_culture', going: 42, interested: 18,
    capacity: 70, visibility: 'public', cover: 'peach', position: { x: 76, y: 65 },
    agenda: ['Meet & mingle', 'Pick a game', 'Hot chocolate break'], comments: []
  },
  {
    id: 'ev_career', title: 'Careers in Tech: Alumni Panel', category: 'career',
    description: 'FIEK graduates share honest stories about their first roles, interview prep and building a career in technology.',
    start: '2027-01-06T12:00:00+01:00', end: '2027-01-06T14:00:00+01:00', location: 'Lecture Hall 1',
    organizer: 'FIEK Career Circle', organizerId: 'u_secretariat', clubId: 'cl_career', going: 63, interested: 51,
    capacity: 120, visibility: 'public', cover: 'mint', position: { x: 48, y: 52 },
    agenda: ['Alumni introductions', 'Career stories', 'Open Q&A'], comments: []
  },
  {
    id: 'ev_robotics', title: 'Open Robotics Lab', category: 'workshop',
    description: 'Try sensors, motors and microcontrollers with the Robotics Club. No experience needed; all materials are provided.',
    start: '2027-01-09T17:00:00+01:00', end: '2027-01-09T19:00:00+01:00', location: 'FIEK, Lab C-05',
    organizer: 'Robotics Club', organizerId: 'u_liridon', clubId: 'cl_robotics', going: 28, interested: 15,
    capacity: 40, visibility: 'public', cover: 'sky', position: { x: 34, y: 30 },
    agenda: ['Meet the club', 'Build a sensor circuit', 'Show and tell'], comments: []
  },
  {
    id: 'ev_past', title: 'Student Research Lightning Talks', category: 'academic',
    description: 'Five-minute talks from students working on interesting research projects.',
    start: '2026-12-18T13:00:00+01:00', end: '2026-12-18T15:00:00+01:00', location: 'FIEK, Room A-204',
    organizer: 'FIEK Student Council', organizerId: 'u_council', clubId: null, going: 56, interested: 12,
    capacity: 90, visibility: 'public', cover: 'lilac', position: { x: 55, y: 75 }, agenda: [], comments: []
  },
  upcomingCampusEvent({
    id: 'ev_new-semester', title: 'New Semester Welcome Meetup', category: 'social', day: 2, time: '12:00', endTime: '14:00',
    description: 'Meet fellow students, find your way around campus and kick off the new semester together.',
    location: 'FIEK Atrium', organizer: 'FIEK Student Council', organizerId: 'u_council', clubId: null,
    going: 38, interested: 24, capacity: 100, cover: 'mint', position: { x: 47, y: 33 },
    agenda: ['Welcome from the council', 'Meet other students', 'Campus tips']
  }),
  upcomingCampusEvent({
    id: 'ev_python-lab', title: 'Python for Data: Hands-on Lab', category: 'workshop', day: 4, time: '15:00', endTime: '17:00',
    description: 'Work through a small data project and learn practical Python techniques with friendly peer mentors.',
    location: 'FIEK, Lab C-12', organizer: 'Data Science Circle', organizerId: 'u_arta', clubId: 'cl_career',
    going: 21, interested: 19, capacity: 32, cover: 'sky', position: { x: 32, y: 43 },
    agenda: ['Set up your notebook', 'Explore a dataset', 'Share results']
  }),
  upcomingCampusEvent({
    id: 'ev_cv-clinic', title: 'CV Clinic: Bring a Draft', category: 'career', day: 6, time: '11:00', endTime: '13:00',
    description: 'Get kind, practical feedback on your CV from alumni and fellow students. Bring a draft on your laptop.',
    location: 'FIEK, Room A-204', organizer: 'FIEK Career Circle', organizerId: 'u_secretariat', clubId: 'cl_career',
    going: 17, interested: 28, capacity: 35, cover: 'peach', position: { x: 57, y: 24 },
    agenda: ['Quick CV checklist', 'Peer review rounds', 'Questions for alumni']
  }),
  upcomingCampusEvent({
    id: 'ev-film-night', title: 'International Film Night', category: 'culture', day: 8, time: '18:00', endTime: '20:30',
    description: 'A cozy screening and conversation about stories, culture and the things we share.',
    location: 'Student Lounge', organizer: 'Campus Culture Club', organizerId: 'u_arta', clubId: 'cl_culture',
    going: 45, interested: 31, capacity: 80, cover: 'lilac', position: { x: 70, y: 46 },
    agenda: ['Doors open', 'Film screening', 'Tea and conversation']
  }),
  upcomingCampusEvent({
    id: 'ev-circuit', title: 'Circuit Design: First Steps', category: 'workshop', day: 10, time: '16:00', endTime: '18:00',
    description: 'Learn the basics of reading a circuit diagram and building your first working prototype.',
    location: 'FIEK, Lab C-05', organizer: 'Robotics Club', organizerId: 'u_liridon', clubId: 'cl_robotics',
    going: 19, interested: 14, capacity: 28, cover: 'sky', position: { x: 28, y: 58 },
    agenda: ['Components overview', 'Build a simple circuit', 'Troubleshooting together']
  }),
  upcomingCampusEvent({
    id: 'ev-wellbeing', title: 'Study Break: Stretch & Reset', category: 'social', day: 12, time: '13:00', endTime: '14:00',
    description: 'A calm, beginner-friendly movement break during a busy study week. Comfortable clothes welcome.',
    location: 'Campus Green', organizer: 'Green Campus Collective', organizerId: 'u_dritona', clubId: 'cl_environment',
    going: 15, interested: 22, capacity: 40, cover: 'mint', position: { x: 84, y: 36 },
    agenda: ['Gentle stretch', 'Breathing break', 'Tea together']
  }),
  upcomingCampusEvent({
    id: 'ev-algorithms', title: 'Algorithms Study Jam', category: 'academic', day: 14, time: '17:00', endTime: '19:00',
    description: 'Solve a few classic algorithm problems as a group and compare approaches.',
    location: 'FIEK Library, Room 3', organizer: 'FIEK Student Council', organizerId: 'u_council', clubId: null,
    going: 27, interested: 16, capacity: 45, cover: 'lavender', position: { x: 46, y: 70 },
    agenda: ['Warm-up problem', 'Pair-solving', 'Share strategies']
  }),
  upcomingCampusEvent({
    id: 'ev-mural', title: 'Paint the Campus Mural', category: 'culture', day: 16, time: '10:00', endTime: '13:00',
    description: 'Help add a new student-designed panel to the community mural. Paints and supplies provided.',
    location: 'Student Courtyard', organizer: 'Campus Culture Club', organizerId: 'u_arta', clubId: 'cl_culture',
    going: 23, interested: 34, capacity: 50, cover: 'peach', position: { x: 72, y: 70 },
    agenda: ['Pick a panel', 'Paint together', 'Photo and clean-up']
  }),
  upcomingCampusEvent({
    id: 'ev-mentor', title: 'Peer Mentoring Open House', category: 'career', day: 18, time: '14:00', endTime: '16:00',
    description: 'Meet mentors from across FIEK and learn how to join the spring peer mentoring circle.',
    location: 'FIEK, B-100', organizer: 'Women in Tech Prishtina', organizerId: 'u_hana', clubId: 'cl_women-tech',
    going: 32, interested: 40, capacity: 70, cover: 'lilac', position: { x: 59, y: 54 },
    agenda: ['Meet the mentors', 'Mentoring Q&A', 'Sign-up and refreshments']
  }),
  upcomingCampusEvent({
    id: 'ev-ux', title: 'Designing Better Student Apps', category: 'workshop', day: 20, time: '12:30', endTime: '15:00',
    description: 'Explore quick user research and sketch a more helpful student app with a small team.',
    location: 'FIEK, Lab C-12', organizer: 'Campus Culture Club', organizerId: 'u_arta', clubId: 'cl_culture',
    going: 18, interested: 26, capacity: 30, cover: 'sky', position: { x: 37, y: 80 },
    agenda: ['Notice a student need', 'Sketch and prototype', 'Get peer feedback']
  }),
  upcomingCampusEvent({
    id: 'ev-book-swap', title: 'Textbook & Book Swap', category: 'social', day: 22, time: '11:00', endTime: '14:00',
    description: 'Pass a book along, discover a new read and meet other students. No book to swap? Come browse anyway.',
    location: 'FIEK Student Lounge', organizer: 'FIEK Student Council', organizerId: 'u_council', clubId: null,
    going: 29, interested: 37, capacity: 90, cover: 'peach', position: { x: 25, y: 72 },
    agenda: ['Set up your books', 'Browse and swap', 'Reading recommendations']
  }),
  upcomingCampusEvent({
    id: 'ev-sustainability', title: 'Repair Café: Small Fixes', category: 'social', day: 24, time: '15:00', endTime: '18:00',
    description: 'Bring a small item that needs a fix and learn from student volunteers how to give it a second life.',
    location: 'FIEK Makerspace', organizer: 'Green Campus Collective', organizerId: 'u_dritona', clubId: 'cl_environment',
    going: 16, interested: 25, capacity: 35, cover: 'mint', position: { x: 53, y: 39 },
    agenda: ['Check in your item', 'Repair with a volunteer', 'Share reuse ideas']
  }),
  upcomingCampusEvent({
    id: 'ev-robotics-demo', title: 'Robotics Club Demo Day', category: 'academic', day: 26, time: '13:00', endTime: '16:00',
    description: 'See what members have been building and meet the people behind the prototypes.',
    location: 'FIEK Atrium, B-100', organizer: 'Robotics Club', organizerId: 'u_liridon', clubId: 'cl_robotics',
    going: 41, interested: 23, capacity: 100, cover: 'sky', position: { x: 42, y: 20 },
    agenda: ['Robot demos', 'Meet the builders', 'Join the next project']
  }),
  upcomingCampusEvent({
    id: 'ev-open-mic', title: 'Open Mic on Campus', category: 'culture', day: 28, time: '18:30', endTime: '21:00',
    description: 'Music, poetry, stories and short performances from the campus community.',
    location: 'Student Lounge', organizer: 'Campus Culture Club', organizerId: 'u_arta', clubId: 'cl_culture',
    going: 35, interested: 29, capacity: 75, cover: 'lilac', position: { x: 78, y: 24 },
    agenda: ['Sign up for a slot', 'Open mic sets', 'Meet the performers']
  }),
  upcomingCampusEvent({
    id: 'ev-interview', title: 'Mock Interview Practice', category: 'career', day: 30, time: '10:00', endTime: '12:00',
    description: 'Practice common interview questions in pairs and get supportive feedback.',
    location: 'FIEK, Room A-204', organizer: 'FIEK Career Circle', organizerId: 'u_secretariat', clubId: 'cl_career',
    going: 14, interested: 33, capacity: 24, cover: 'peach', position: { x: 30, y: 30 },
    agenda: ['Choose a role prompt', 'Practice in pairs', 'Share helpful feedback']
  }),
  upcomingCampusEvent({
    id: 'ev-climate', title: 'Campus Sustainability Ideas Lab', category: 'social', day: 32, time: '16:00', endTime: '18:00',
    description: 'Turn one small sustainability idea into a practical campus project.',
    location: 'FIEK, B-100', organizer: 'Green Campus Collective', organizerId: 'u_dritona', clubId: 'cl_environment',
    going: 20, interested: 30, capacity: 55, cover: 'mint', position: { x: 66, y: 58 },
    agenda: ['Share an idea', 'Form project teams', 'Plan a first step']
  }),
  upcomingCampusEvent({
    id: 'ev-web-accessibility', title: 'Web Accessibility Checkup', category: 'workshop', day: 35, time: '14:00', endTime: '16:30',
    description: 'Test a small interface with accessibility in mind and learn a few practical fixes.',
    location: 'FIEK, Lab C-12', organizer: 'Women in Tech Prishtina', organizerId: 'u_hana', clubId: 'cl_women-tech',
    going: 22, interested: 20, capacity: 34, cover: 'lilac', position: { x: 49, y: 49 },
    agenda: ['Keyboard navigation', 'Contrast and labels', 'Make one improvement']
  }),
  upcomingCampusEvent({
    id: 'ev-culture-potluck', title: 'Campus Stories & Potluck', category: 'social', day: 38, time: '17:30', endTime: '20:00',
    description: 'Share a favourite dish, a song or a story and get to know the people around you.',
    location: 'FIEK Student Lounge', organizer: 'Campus Culture Club', organizerId: 'u_arta', clubId: 'cl_culture',
    going: 43, interested: 35, capacity: 80, cover: 'peach', position: { x: 87, y: 55 },
    agenda: ['Bring a dish or story', 'Meet and share', 'Community playlist']
  }),
  upcomingCampusEvent({
    id: 'ev-alumni-coffee', title: 'Coffee with FIEK Alumni', category: 'career', day: 42, time: '11:00', endTime: '12:30',
    description: 'An informal morning conversation about work, study and making the most of your first opportunities.',
    location: 'FIEK Atrium', organizer: 'FIEK Career Circle', organizerId: 'u_secretariat', clubId: 'cl_career',
    going: 25, interested: 39, capacity: 50, cover: 'lavender', position: { x: 38, y: 61 },
    agenda: ['Coffee and introductions', 'Ask the alumni', 'Share next steps']
  }),
  upcomingCampusEvent({
    id: 'ev-tech-careers', title: 'Tech Careers Q&A', category: 'career', day: 60, time: '15:00', endTime: '17:00',
    description: 'Ask a panel of local technology professionals about roles, skills and finding your first opportunity.',
    location: 'FIEK, Lecture Hall 1', organizer: 'FIEK Career Circle', organizerId: 'u_secretariat', clubId: 'cl_career',
    going: 49, interested: 44, capacity: 110, cover: 'peach', position: { x: 36, y: 87 },
    agenda: ['Meet the panel', 'Audience questions', 'Informal networking']
  })
]);
})();
