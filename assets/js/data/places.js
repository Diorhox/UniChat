/* UniChat seed data: campus services for the locally illustrated map. */
UC.seed.add('places', [
  { id: 'place-library', name: 'Main library', category: 'Study', description: 'Quiet reading rooms and group study space.', hours: { open: '08:00', close: '20:00' }, x: 31, y: 29, busMinutes: 4 },
  { id: 'place-cafe', name: 'FIEK cafeteria', category: 'Food', description: 'Hot lunch, snacks and coffee. Today: bean stew, grilled chicken, veggie pasta.', hours: { open: '08:00', close: '17:00' }, x: 58, y: 31, busMinutes: 3, menu: ['Bean stew · €2.50', 'Grilled chicken · €3.50', 'Vegetable pasta · €2.80'] },
  { id: 'place-office', name: 'Student services', category: 'Services', description: 'Forms, student cards and general campus help.', hours: { open: '09:00', close: '15:00' }, x: 46, y: 53, busMinutes: 5 },
  { id: 'place-lab', name: 'Computer labs', category: 'Labs', description: 'Open teaching labs on the ground floor.', hours: { open: '08:00', close: '19:00' }, x: 71, y: 58, busMinutes: 6 },
  { id: 'place-health', name: 'Health and wellbeing', category: 'Services', description: 'Private, confidential student wellbeing support.', hours: { open: '09:00', close: '16:00' }, x: 25, y: 69, busMinutes: 7 },
  { id: 'place-bus', name: 'Campus bus stop', category: 'Transport', description: 'Main campus bus stop and route information.', hours: { open: '06:00', close: '22:00' }, x: 78, y: 28, busMinutes: 2 }
]);
