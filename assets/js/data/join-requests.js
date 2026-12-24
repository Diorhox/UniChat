/* UniChat seed data: "joinRequests" · OWNER: Dev 2 · status: pending | approved | declined */
UC.seed.add('joinRequests', [
  { id: 'jr_1', groupId: 'g_ds', userId: 'u_visar', status: 'pending', createdAt: UC.seedTime.minutesAgo(125),
    message: 'Hi! I’m in CS201 section B and I’m struggling with trees. Can I join your Tuesday sessions?' },
  { id: 'jr_2', groupId: 'g_ds', userId: 'p_drita', status: 'pending', createdAt: UC.seedTime.minutesAgo(130),
    message: 'I’d love to join — I can bring past papers from last year.' },
  { id: 'jr_3', groupId: 'g_ds', userId: 'p_fjolla', status: 'pending', createdAt: UC.seedTime.minutesAgo(140),
    message: 'Retaking CS201, happy to help others too.' }
]);
