/* UniChat seed data: lost-and-found reports. Do not include identity-card numbers or private contact details. */
UC.seed.add('lost-found', [
  { id: 'lf_headphones', kind: 'lost', title: 'Black wireless headphones', description: 'Lost near the library study area on Tuesday afternoon. Plain black case.', location: 'Library', status: 'open', contactAllowed: true, reporterId: 'u_era', createdAt: '2026-12-21T13:00:00.000Z' },
  { id: 'lf_keys', kind: 'found', title: 'Keys with a blue keychain', description: 'Found by the main entrance. Held at the student services desk.', location: 'Main entrance', status: 'open', contactAllowed: true, reporterId: 'u_blerim', createdAt: '2026-12-22T09:30:00.000Z' },
  { id: 'lf_bottle', kind: 'found', title: 'Reusable water bottle', description: 'Found in lecture hall B-204 after the morning class.', location: 'B-204', status: 'returned', contactAllowed: false, reporterId: 'u_dritona', createdAt: '2026-12-18T10:00:00.000Z' },
  { id: 'lf_book', kind: 'lost', title: 'Blue notebook', description: 'A blue notebook left around the student centre tables.', location: 'Student centre', status: 'open', contactAllowed: true, reporterId: 'u_hana', createdAt: '2026-12-20T15:00:00.000Z' }
]);
