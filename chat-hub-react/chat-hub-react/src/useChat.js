import { useEffect, useState } from 'react';
import seed from './data/seed.json';

export const ME = 'u_arta';
const KEY = 'chat-hub-react:2';
export const REACTIONS = { like: '👍', love: '❤️', laugh: '😂', wow: '😮' };

export const userOf = (db, id) => db.users.find((u) => u.id === id) || { name: 'Unknown' };
export const otherOf = (db, c) => userOf(db, c.memberIds.find((id) => id !== ME));
export const groupOf = (db, c) => db.groups.find((g) => g.id === c.groupId);
export const membersOf = (db, c) => (c.type === 'direct' ? c.memberIds : (groupOf(db, c)?.members || []).map((m) => m.id)); // group members are { id, role }
export const titleOf = (db, c) => (c.type === 'direct' ? otherOf(db, c).name : groupOf(db, c)?.name || 'Group');
export const messagesOf = (db, cid) =>
  db.messages.filter((m) => m.conversationId === cid).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
export const stateOf = (db, cid) => db.chatStates.find((s) => s.scope === cid && s.userId === ME) || {};
export const unreadOf = (db, c) =>
  messagesOf(db, c.id).filter((m) => m.senderId !== ME && m.type !== 'system' && m.createdAt > (stateOf(db, c.id).readAt || '')).length;

// a newer message brings an archived chat back
function isArchived(db, c) {
  const at = stateOf(db, c.id).archivedAt;
  return !!at && !((messagesOf(db, c.id).at(-1)?.createdAt || '') > at);
}

export function inboxOf(db) {
  const last = (c) => messagesOf(db, c.id).at(-1)?.createdAt || '';
  return db.conversations
    .filter((c) => membersOf(db, c).includes(ME))
    .filter((c) => (stateOf(db, c.id).request || 'accepted') === 'accepted' && !isArchived(db, c))
    .sort((a, b) => last(b).localeCompare(last(a)));
}

/** The mock database: seeded from seed.json, kept in localStorage. */
export function useChat() {
  const [db, setDb] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || seed; } catch { return seed; }
  });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked */ } }, [db]);

  const send = (conversationId, text, replyTo) => setDb((d) => ({
    ...d,
    messages: [...d.messages, { id: 'm' + Date.now(), conversationId, senderId: ME, type: 'text', text, replyTo, files: [], reactions: {}, createdAt: new Date().toISOString() }],
  }));
  const react = (id, key) => setDb((d) => ({
    ...d,
    messages: d.messages.map((m) => {
      if (m.id !== id) return m;
      const ids = m.reactions?.[key] || [];
      return { ...m, reactions: { ...m.reactions, [key]: ids.includes(ME) ? ids.filter((x) => x !== ME) : [...ids, ME] } };
    }),
  }));
  const markRead = (scope) => setDb((d) => {
    const old = d.chatStates.find((s) => s.scope === scope && s.userId === ME);
    const next = { ...(old || { id: 'cs' + Date.now(), scope, userId: ME }), readAt: new Date().toISOString() };
    return { ...d, chatStates: [...d.chatStates.filter((s) => s !== old), next] };
  });
  return { db, send, react, markRead };
}
