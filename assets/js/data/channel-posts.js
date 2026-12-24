
(function () {
  'use strict';
  var at = UC.seedTime.at, MB = 1048576, KB = 1024;
  function file(name, size) { return { id: 'f_' + UC.util.slug(name), name: name, size: Math.round(size) }; }
  function post(id, courseCode, channel, senderId, createdAt, o) {
    return Object.assign({ id: id, courseCode: courseCode, channel: channel, senderId: senderId, createdAt: createdAt, type: 'text', title: '', text: '', files: [], reactions: {}, starredBy: [], ackBy: [], seen: 0, answers: [] }, o);
  }
  function talk(n, senderId, createdAt, text) { return post('cp_gd_' + n, 'CS201', 'general-discussion', senderId, createdAt, { text: text }); }
  function answer(senderId, createdAt, text) { return { senderId: senderId, createdAt: createdAt, text: text }; }

  UC.seed.add('channelPosts', [
    // ---- CS201 announcements
    post('cp_an_1', 'CS201', 'announcements', 'u_valdrin', at(0, '09:10'), { title: 'Midterm results are posted', seen: 118, files: [file('Midterm_results_CS201.pdf', 340 * KB)],
      text: 'Results are in the materials tab. Review sessions are during office hours; the retake is on 14 January in room A-102.' }),
    post('cp_an_2', 'CS201', 'announcements', 'u_valdrin', at(3, '14:30'), { title: 'Lecture 9 moved to Thursday', seen: 139,
      text: 'Because of the faculty council meeting, Monday’s lecture is moved to Thursday 10:00 in A-101.' }),
    post('cp_an_3', 'CS201', 'announcements', 'u_valdrin', at(0, '08:20'), { title: 'Midterm retake', seen: 96, starredBy: ['u_arta'],
      text: 'The retake is on 14 January, room A-102 — register by Friday.' }),

    // ---- CS201 general-discussion (12 unread for Arta)
    talk(1, 'u_era', at(3, '15:02'), 'Lecture is on Thursday this week, don’t come on Monday!'),
    talk(2, 'u_arta', at(3, '15:10'), 'Thanks for the heads-up.'),
    talk(3, 'p_besnik', at(1, '09:15'), 'Is the lab still in C-12?'),
    talk(4, 'p_rina', at(1, '09:18'), 'Yes, same room.'),
    talk(5, 'u_dritona', at(1, '09:40'), 'Which book do you use for graphs?'),
    talk(6, 'u_liridon', at(1, '09:52'), 'Cormen, chapter 22.'),
    talk(7, 'p_fjolla', at(1, '10:05'), 'The slides are enough for the first part.'),
    talk(8, 'u_dritona', at(1, '10:11'), 'Perfect, thanks both.'),
    talk(9, 'u_blerim', at(1, '18:44'), 'Did anyone finish homework 5?'),
    talk(10, 'p_arbnora', at(1, '19:02'), 'Almost. Task 3 is the hard one.'),
    talk(11, 'u_era', at(1, '19:20'), 'Hint: use two stacks.'),
    talk(12, 'u_blerim', at(1, '19:26'), 'Ohh, that makes sense!'),
    talk(13, 'p_besnik', at(0, '09:14'), 'Results are out!'),
    talk(14, 'u_liridon', at(0, '09:16'), 'Good luck everyone.'),

    // ---- CS201 questions (3 without an answer)
    post('cp_q_1', 'CS201', 'questions', 'p_fjolla', at(0, '09:25'), { title: 'Does the retake replace the midterm grade?', text: 'Or do we keep the better result of the two?' }),
    post('cp_q_2', 'CS201', 'questions', 'p_besnik', at(1, '20:15'), { title: 'Is recursion allowed in homework 5?', text: '' }),
    post('cp_q_3', 'CS201', 'questions', 'u_visar', at(2, '17:30'), { title: 'Difference between AVL and red-black trees?', text: 'When would you pick one over the other in practice?' }),
    post('cp_q_4', 'CS201', 'questions', 'u_dritona', at(4, '11:05'), { title: 'What is the worst case of quicksort?', text: '', answers: [
      answer('u_liridon', at(4, '11:20'), 'O(n²), when the pivot is always the smallest or largest element.'),
      answer('u_valdrin', at(4, '12:02'), 'Correct. A random pivot makes this very unlikely.')] }),

   
    post('cp_m_3', 'CS201', 'materials', 'u_valdrin', at(0, '09:30'), { title: 'Lecture 9', files: [file('Lecture_9_Graphs.pdf', 3.4 * MB)] }),
    post('cp_m_2', 'CS201', 'materials', 'u_valdrin', at(0, '09:08'), { title: 'Midterm results', files: [file('Midterm_results_CS201.pdf', 340 * KB)] }),
    post('cp_m_1', 'CS201', 'materials', 'u_valdrin', at(8, '10:00'), { title: 'Lecture 8', files: [file('Lecture_8_Hashing.pdf', 2.8 * MB)] }),

    
    post('cp_a_de', 'CS204', 'announcements', 'u_arben', at(2, '11:00'), { title: 'Lab 3 reports', seen: 87, text: 'Hand in your Lab 3 report by Friday 23:59. One PDF per pair.' }),
    post('cp_m_de', 'CS204', 'materials', 'u_arben', at(6, '09:00'), { title: 'Lab 3', files: [file('DE_Lab3_instructions.pdf', 720 * KB)] }),
    post('cp_a_la', 'MAT101', 'announcements', 'u_mimoza', at(4, '10:30'), { title: 'Exercise class on Friday', seen: 131, text: 'We solve chapter 4 together. Bring your questions about eigenvalues.' })
  ]);
})();
