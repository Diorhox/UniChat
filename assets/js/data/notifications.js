/* UniChat seed data · notifications · Dev 5 */
(function () {
  'use strict';
  function notificationAt(daysAgo, hour, minute) {
    var date = new Date();
    date.setDate(date.getDate() - daysAgo);
    date.setHours(hour, minute || 0, 0, 0);
    return date.toISOString();
  }

  UC.seed.add('notifications', [
  { id: 'n_event_1', userId: 'u_arta', type: 'event', read: false, createdAt: notificationAt(0, 9, 15),
    titleEn: 'You are going to Design Meetup 2026', titleSq: 'Do të marrësh pjesë në Design Meetup 2026',
    bodyEn: 'Starts tomorrow at 17:00 · Innovation Hub', bodySq: 'Fillon nesër në 17:00 · Innovation Hub', target: 'pages/campus/events.html?tab=going' },
  { id: 'n_official_1', userId: 'u_arta', type: 'official', read: false, createdAt: notificationAt(0, 8, 30),
    titleEn: 'New announcement from FIEK Secretariat', titleSq: 'Njoftim i ri nga Sekretariati i FIEK-ut',
    bodyEn: 'Exam registration is open until Friday.', bodySq: 'Regjistrimi i provimeve është i hapur deri të premten.', target: 'pages/announcements/index.html' },
  { id: 'n_group_1', userId: 'u_arta', type: 'group', read: false, createdAt: notificationAt(0, 7, 55),
    titleEn: 'Robotics Club shared a new update', titleSq: 'Klubi i Robotikës ndau një përditësim të ri',
    bodyEn: 'Open lab night is this Friday at Lab C-05.', bodySq: 'Mbrëmja e laboratorit të hapur mbahet të premten në Lab C-05.', target: 'pages/campus/clubs.html' },
  { id: 'n_deadline_1', userId: 'u_arta', type: 'deadline', read: true, createdAt: notificationAt(1, 15, 0),
    titleEn: 'Scholarship application deadline is close', titleSq: 'Afati i aplikimit për bursë po afrohet',
    bodyEn: 'Submit your application by 20 December.', bodySq: 'Dërgo aplikimin deri më 20 dhjetor.', target: 'pages/campus/opportunities.html' },
  { id: 'n_event_2', userId: 'u_arta', type: 'event', read: true, createdAt: notificationAt(1, 11, 20),
    titleEn: 'A place opened at AI for Everyone', titleSq: 'U lirua një vend në AI për të gjithë',
    bodyEn: 'You are on the interested list for this workshop.', bodySq: 'Je në listën e të interesuarve për këtë punëtori.', target: 'pages/campus/events.html' },
  { id: 'n_message_1', userId: 'u_arta', type: 'message', read: true, createdAt: notificationAt(2, 16, 10),
    titleEn: 'Era Berisha sent you a message', titleSq: 'Era Berisha të dërgoi një mesazh',
    bodyEn: 'Are you joining the study session later?', bodySq: 'A po vjen në sesionin e mësimit më vonë?', target: 'pages/chat/chat-hub.html' },
  { id: 'n_official_2', userId: 'u_arta', type: 'official', read: true, createdAt: notificationAt(3, 10, 5),
    titleEn: 'Student Council posted meeting minutes', titleSq: 'Këshilli Studentor publikoi procesverbalin e mbledhjes',
    bodyEn: 'Read the summary and next steps for students.', bodySq: 'Lexo përmbledhjen dhe hapat e ardhshëm për studentët.', target: 'pages/campus/council.html' },
  { id: 'n_system_1', userId: 'u_arta', type: 'system', read: true, createdAt: notificationAt(8, 12, 0),
    titleEn: 'Welcome to your campus community', titleSq: 'Mirë se erdhe në komunitetin tënd universitar',
    bodyEn: 'Discover events, clubs and opportunities around you.', bodySq: 'Zbulo ngjarjet, klubet dhe mundësitë në kampus.', target: 'pages/campus/events.html' },
  { id: 'n_council_1', userId: 'u_council', type: 'moderation', read: false, createdAt: notificationAt(0, 9, 0),
    titleEn: 'A new proposal is ready for review', titleSq: 'Një propozim i ri është gati për shqyrtim',
    bodyEn: 'Review its support and forward it to the secretariat.', bodySq: 'Shqyrto përkrahjen dhe përcille te sekretariati.', target: 'pages/campus/proposals.html?tab=review' },
  { id: 'n_professor_1', userId: 'u_valdrin', type: 'event', read: false, createdAt: notificationAt(0, 10, 0),
    titleEn: 'Your campus event is awaiting approval', titleSq: 'Ngjarja jote në kampus pret miratim',
    bodyEn: 'The event team will review the details soon.', bodySq: 'Ekipi i ngjarjeve do t’i shqyrtojë detajet së shpejti.', target: 'pages/campus/events.html?tab=upcoming' },
  { id: 'n_staff_1', userId: 'u_secretariat', type: 'moderation', read: false, createdAt: notificationAt(0, 8, 45),
    titleEn: 'A campus event needs your approval', titleSq: 'Një ngjarje në kampus kërkon miratimin tënd',
    bodyEn: 'Review the submitted event details.', bodySq: 'Shqyrto detajet e ngjarjes së dërguar.', target: 'pages/campus/events.html' }
  ]);
})();
