import { useState } from 'react';
import Avatar from './Avatar.jsx';
import { inboxOf, messagesOf, otherOf, titleOf, unreadOf } from '../useChat.js';

const FILTERS = { all: 'All', unread: 'Unread', groups: 'Groups', professors: 'Professors' };

export default function ChatList({ db, current, onOpen }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const rows = inboxOf(db).filter((c) => {
    if (q) return [titleOf(db, c), ...messagesOf(db, c.id).map((m) => m.text || '')].some((s) => s.toLowerCase().includes(q));
    if (filter === 'unread') return unreadOf(db, c) > 0;
    if (filter === 'groups') return c.type === 'group';
    return filter !== 'professors' || (c.type === 'direct' && otherOf(db, c).role === 'professor');
  });

  return (
    <section className="chat-list" aria-label="Chats">
      <div className="chat-list__head"><h1 className="chat-list__title">Chat</h1></div>
      <div className="chat-list__search">
        <input className="input" type="search" placeholder="Search chats" aria-label="Search chats" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="chat-filters" role="group" aria-label="Filters">
        {Object.entries(FILTERS).map(([key, label]) => (
          <button key={key} type="button" className="chat-filter" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
        ))}
      </div>
      <div className="chat-list__rows">
        {rows.length === 0 && <p className="text-2" style={{ padding: 16 }}>No chats found.</p>}
        {rows.map((c) => {
          const last = messagesOf(db, c.id).at(-1);
          const unread = unreadOf(db, c);
          return (
            <button key={c.id} type="button" className={`chat-row${c.id === current ? ' is-active' : ''}${unread ? ' is-unread' : ''}`}
              style={{ width: '100%', border: 0, textAlign: 'left' }} onClick={() => onOpen(c.id)}>
              <Avatar name={titleOf(db, c)} />
              <span className="chat-row__body">
                <span className="chat-row__line">
                  <span className="chat-row__name">{titleOf(db, c)}</span>
                  {last && <span className="chat-row__time">{new Date(last.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>}
                </span>
                <span className="chat-row__line">
                  <span className="chat-row__text">{last?.text || 'No messages yet'}</span>
                  {unread > 0 && <span className="chat-count">{unread}</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
