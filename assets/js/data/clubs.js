/* UniChat seed data: campus clubs and organizations. */
UC.seed.add('clubs', [
  {
    id: 'cl_robotics', name: 'Robotics Club', category: 'technology', description: 'Build, test and learn together. From first circuits to competition-ready robots, everyone is welcome in the lab.',
    faculty: 'FIEK', organizerId: 'u_liridon', groupId: 'g_robotics', joinPolicy: 'approval', members: ['u_arta', 'u_liridon', 'p_luan', 'p_teuta'],
    memberCount: 31, followers: 96, color: 'sky', tags: ['Robotics', 'Engineering', 'Projects'],
    posts: [{ title: 'New semester, new builds 🤖', body: 'We’re opening the lab for our first build night next Friday. Bring your ideas!', date: '2026-12-21' }]
  },
  {
    id: 'cl_culture', name: 'Campus Culture Club', category: 'culture', description: 'A friendly space for creative people, curious minds and anyone who wants to make campus feel a little more like home.',
    faculty: 'University-wide', organizerId: 'u_arta', groupId: null, joinPolicy: 'open', members: ['u_arta', 'u_hana', 'u_dritona'],
    memberCount: 58, followers: 142, color: 'peach', tags: ['Arts', 'Community', 'Events'],
    posts: [{ title: 'Winter socials are here', body: 'We have a cozy lineup of games, music and creative meetups for the end of term.', date: '2026-12-23' }]
  },
  {
    id: 'cl_career', name: 'FIEK Career Circle', category: 'career', description: 'Peer support for internships, CVs and the first steps into a technology career.',
    faculty: 'FIEK', organizerId: 'u_secretariat', groupId: null, joinPolicy: 'approval', members: ['u_hana', 'u_blerim', 'u_visar'],
    memberCount: 74, followers: 180, color: 'mint', tags: ['Careers', 'Mentoring', 'Technology'],
    posts: [{ title: 'Ask an alum: January panel', body: 'Have a question about your first role? Share it with us and we’ll add it to the panel.', date: '2026-12-19' }]
  },
  {
    id: 'cl_women-tech', name: 'Women in Tech Prishtina', category: 'technology', description: 'Students and professionals sharing skills, mentorship and opportunities in technology.',
    faculty: 'University-wide', organizerId: 'u_hana', groupId: null, joinPolicy: 'open', members: ['u_hana', 'u_arta'],
    memberCount: 46, followers: 128, color: 'lilac', tags: ['Technology', 'Mentoring', 'Community'],
    posts: [{ title: 'Mentorship matchups', body: 'Applications for our spring peer mentorship circle open soon.', date: '2026-12-16' }]
  },
  {
    id: 'cl_environment', name: 'Green Campus Collective', category: 'community', description: 'Small, practical projects for a greener campus—from reuse events to student-led sustainability ideas.',
    faculty: 'University-wide', organizerId: 'u_dritona', groupId: null, joinPolicy: 'open', members: ['u_dritona', 'u_liridon'],
    memberCount: 39, followers: 87, color: 'mint', tags: ['Sustainability', 'Community', 'Volunteering'],
    posts: [{ title: 'Ideas for spring', body: 'What would make our campus greener? Drop your idea at our next meetup.', date: '2026-12-12' }]
  }
]);
