/* UniChat seed data: "messages" · OWNER: Dev 2 (typedef: docs/data-models.md)
   type: text | poll | session | meeting | system. Files only carry metadata (name, size in bytes): nothing is really uploaded. */
(function () {
  'use strict';
  var T = UC.seedTime, at = T.at, MB = 1048576, KB = 1024;
  function file(name, size) { return { id: 'f_' + UC.util.slug(name), name: name, size: Math.round(size) }; }
  function msg(id, conversationId, senderId, createdAt, text, o) {
    return Object.assign({ id: id, conversationId: conversationId, senderId: senderId, type: 'text', text: text, files: [], replyTo: null, reactions: {}, starredBy: [], createdAt: createdAt }, o);
  }
  function end(iso, minutes) { return new Date(new Date(iso).getTime() + minutes * 60000).toISOString(); }
  var meetingStart = T.nextWeekday(3, '10:30'), blerimMeeting = T.nextWeekday(1, '10:15'), sessionStart = T.nextWeekday(2, '16:00');

  UC.seed.add('messages', [
    // ---- Blerim Gashi
    msg('m_bl_1', 'c_blerim', 'u_blerim', at(9, '14:02'), 'This is the breadboard from today’s lab.', { files: [file('Breadboard_photo.jpg', 2.1 * MB)] }),
    msg('m_bl_2', 'c_blerim', 'u_arta', at(9, '14:10'), 'Nice, ours looks the same.'),
    msg('m_bl_3', 'c_blerim', 'u_blerim', at(5, '16:41'), 'Exercise sheet for Thursday:', { files: [file('Exercise_sheet_4.pdf', 860 * KB)] }),
    msg('m_bl_4', 'c_blerim', 'u_blerim', at(3, '18:20'), 'did you study for the midterm?'),
    msg('m_bl_5', 'c_blerim', 'u_arta', at(3, '18:31'), 'Almost done, two chapters left.'),
    msg('m_bl_6', 'c_blerim', 'u_blerim', at(0, '09:30'), 'Hey Arta! Did you get the Digital Electronics lab notes from Prof. Shala?'),
    msg('m_bl_7', 'c_blerim', 'u_arta', at(0, '09:32'), 'Yes — sending them now. I added my solutions for exercise 3 too.', { files: [file('DE_Lab3_notes.pdf', 1.2 * MB)] }),
    msg('m_bl_8', 'c_blerim', 'u_blerim', at(0, '09:35'), 'You’re a lifesaver! Coffee after tomorrow’s lecture?', { reactions: { like: ['u_arta'] } }),
    msg('m_bl_9', 'c_blerim', 'u_arta', at(0, '09:36'), 'Deal. 10:30 at the faculty café.', { replyTo: 'm_bl_8' }),
    msg('m_bl_10', 'c_blerim', 'u_blerim', at(0, '09:40'), 'Oh, and I missed Tuesday’s lab as well.'),
    msg('m_bl_11', 'c_blerim', 'u_blerim', at(0, '09:41'), 'Can you send the lab notes?'),

    // ---- DS Exam Prep
    msg('m_ds_sys', 'c_ds', 'u_era', at(40, '12:00'), '', { type: 'system', event: 'created' }),
    msg('m_ds_pin1', 'c_ds', 'u_era', at(24, '10:00'), 'Meeting every Tuesday 16:00 at the FIEK library (Room 3)'),
    msg('m_ds_pin2', 'c_ds', 'u_era', at(20, '11:15'), 'Past exams are here. Try them without notes first!', { files: [
      file('DS_exam_2020.pdf', 410 * KB), file('DS_exam_2021.pdf', 396 * KB), file('DS_exam_2022.pdf', 455 * KB),
      file('DS_exam_2023.pdf', 512 * KB), file('DS_exam_2024.pdf', 488 * KB), file('DS_exam_2025.pdf', 530 * KB)] }),
    msg('m_ds_1', 'c_ds', 'u_liridon', at(14, '19:20'), 'Slides from the first five lectures.', { files: [
      file('Lecture_1_Intro.pdf', 1.8 * MB), file('Lecture_2_Arrays.pdf', 2.2 * MB), file('Lecture_3_Lists.pdf', 1.9 * MB),
      file('Lecture_4_Stacks_queues.pdf', 2.6 * MB), file('Lecture_5_Trees.pdf', 3.1 * MB)] }),
    msg('m_ds_2', 'c_ds', 'p_rina', at(12, '20:05'), 'This visualiser helped me a lot: https://visualgo.net/en/bst'),
    msg('m_ds_3', 'c_ds', 'u_era', at(10, '13:40'), 'Solutions from last year.', { files: [file('Midterm_2025_solutions.pdf', 1.4 * MB)] }),
    msg('m_ds_4', 'c_ds', 'u_era', at(1, '10:15'), 'Let’s pick a time for this week’s session.'),
    msg('m_ds_poll', 'c_ds', 'u_era', at(1, '10:16'), 'When should we meet this week?', { type: 'poll', multi: false, closesAt: T.ahead(1, '12:00'), options: [
      { id: 'o1', label: 'Tue 16:00', votes: ['u_era', 'u_liridon', 'u_arta', 'u_blerim', 'p_rina'] },
      { id: 'o2', label: 'Thu 18:00', votes: ['u_dritona', 'p_besnik'] },
      { id: 'o3', label: 'Sat 11:00', votes: ['p_arbnora'] }] }),
    msg('m_ds_5', 'c_ds', 'u_arta', at(1, '10:20'), 'Voted Tue 16:00!'),
    msg('m_ds_6', 'c_ds', 'u_era', at(1, '10:41'), 'Great — creating the session now.'),
    msg('m_ds_session', 'c_ds', 'u_arta', at(1, '10:42'), 'Binary trees and graphs', { type: 'session', place: 'FIEK library, Room 3', start: sessionStart, end: end(sessionStart, 90),
      rsvp: { going: ['u_era', 'u_dritona', 'u_liridon', 'u_blerim', 'u_arta'], maybe: ['p_rina', 'p_besnik'], no: ['p_arbnora'] } }),
    msg('m_ds_7', 'c_ds', 'u_era', at(1, '17:05'), 'midterm retake on 14 Jan, who is going?'),
    msg('m_ds_8', 'c_ds', 'u_era', at(1, '17:30'), 'Uploaded BST exercises with full solutions.', { files: [file('BST_exercises_solved.pdf', 2.4 * MB)], starredBy: ['u_arta'] }),
    msg('m_ds_9', 'c_ds', 'u_liridon', at(1, '21:40'), 'Thanks Era, these are great.'),
    msg('m_ds_10', 'c_ds', 'u_dritona', at(0, '09:02'), 'Does anyone have the solutions to the BST exercises from lecture 6?'),
    msg('m_ds_11', 'c_ds', 'u_era', at(0, '09:05'), 'I do — uploading to the files tab now.', { files: [file('BST_exercises_solved.pdf', 2.4 * MB)], reactions: { like: ['u_dritona', 'u_liridon', 'p_rina'] } }),
    msg('m_ds_12', 'c_ds', 'u_arta', at(0, '09:07'), 'Thanks Era! @Liridon are you joining tomorrow?'),
    msg('m_ds_13', 'c_ds', 'u_liridon', at(0, '09:09'), 'Yes, bringing the practice exam too.', { replyTo: 'm_ds_12' }),
    msg('m_ds_14', 'c_ds', 'u_era', at(0, '09:12'), 'See you at 16:00!'),

    // ---- Prof. Valdrin Kastrati
    msg('m_va_1', 'c_valdrin', 'u_arta', at(1, '09:20'), 'Good morning Professor, may I ask about the grading of question 3 on the midterm?'),
    msg('m_va_2', 'c_valdrin', 'u_valdrin', at(1, '09:21'), 'Auto-reply: I’m in office hours until 12:00. For quick questions use #questions in the course channel.', { auto: true }),
    msg('m_va_3', 'c_valdrin', 'u_valdrin', at(1, '09:41'), 'Good morning Arta. Of course — let’s do a short meeting. Does Wednesday 10:30 work?'),
    msg('m_va_4', 'c_valdrin', 'u_arta', at(1, '09:43'), 'Yes, that works. Thank you!'),
    msg('m_va_5', 'c_valdrin', 'u_arta', at(1, '09:44'), 'Midterm grading question', { type: 'meeting', status: 'confirmed', start: meetingStart, end: end(meetingStart, 15), place: 'B-214' }),
    msg('m_va_6', 'c_valdrin', 'u_valdrin', at(1, '09:50'), 'Midterm results are posted in the course channel. Please check before Wednesday.'),

    // ---- other chats in Arta's list
    msg('m_la_1', 'c_linalg', 'u_dritona', at(3, '12:10'), 'Eigenvalue cheat sheet: det(A − λI) = 0, then solve for the eigenvectors.', { starredBy: ['u_arta'] }),
    msg('m_la_2', 'c_linalg', 'p_fjolla', at(3, '12:32'), 'Saved, thank you!'),
    msg('m_la_3', 'c_linalg', 'u_dritona', at(1, '08:55'), 'anyone has Ch. 4?'),
    msg('m_er_1', 'c_era', 'u_era', at(3, '18:20'), 'Are you coming to the library tomorrow?'),
    msg('m_er_2', 'c_era', 'u_arta', at(3, '18:24'), 'Yes, around 10.'),
    msg('m_er_3', 'c_era', 'u_era', at(3, '18:30'), 'See you tomorrow!'),
    msg('m_ro_1', 'c_robotics', 'p_robotics', at(3, '15:00'), 'Meeting moved to Friday'),
    msg('m_co_1', 'c_council', 'u_council', at(4, '17:00'), 'Voting opens tomorrow'),

    // ---- message requests
    msg('m_vi_1', 'c_visar', 'u_visar', at(0, '10:02'), 'Hi Arta, I saw your Linear Algebra notes in the community feed. Could you share the PDF with me?'),
    msg('m_ha_1', 'c_hana', 'u_hana', at(1, '19:20'), 'Are you selling the book?'),

    // ---- archived
    msg('m_hk_1', 'c_hackathon', 'u_liridon', T.monthsAgo(3), 'Third place! Great work everyone.'),
    msg('m_es_1', 'c_erasmus', 'u_secretariat', T.monthsAgo(5), 'The call for the spring semester is closed. Results by email.'),
    msg('m_ge_1', 'c_gentjan', 'p_gentjan', T.monthsAgo(12), 'Thanks for the notes, good luck with the exams!'),

    // ---- seen by the professor, staff and council demo accounts
    msg('m_vb_1', 'c_val_blerim', 'u_blerim', at(1, '16:05'), 'Good afternoon Professor, could we go over my project proposal?'),
    msg('m_vb_2', 'c_val_blerim', 'u_blerim', at(1, '16:06'), 'Project proposal', { type: 'meeting', status: 'pending', start: blerimMeeting, end: end(blerimMeeting, 15), place: 'B-214' }),
    msg('m_vh_1', 'c_val_hana', 'u_hana', at(1, '11:30'), 'Dear Professor, I study at another faculty. May I attend the Data Structures lectures as a guest?'),
    msg('m_sc_1', 'c_sec_council', 'u_council', at(1, '13:20'), 'Can we use room A-102 for the open meeting on Friday?'),
    msg('m_sc_2', 'c_sec_council', 'u_secretariat', at(1, '13:55'), 'Yes, it is reserved for you from 12:00 to 14:00.')
  ]);
})();
