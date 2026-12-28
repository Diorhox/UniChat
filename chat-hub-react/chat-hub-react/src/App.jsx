import { useEffect, useState } from 'react';
import Avatar from './components/Avatar.jsx';
import ChatList from './components/ChatList.jsx';
import Thread from './components/Thread.jsx';
import { inboxOf, membersOf, unreadOf, useChat, userOf } from './useChat.js';

export default function App() {
  const { db, send, react, markRead } = useChat();
  const [current, setCurrent] = useState(() => new URLSearchParams(location.search).get('c'));
  const [info, setInfo] = useState(false);
  const chats = inboxOf(db);
  const chat = chats.find((c) => c.id === current) || chats[0];
  const unread = chat ? unreadOf(db, chat) : 0;

  // a chat counts as read only once the user has opened it
  useEffect(() => { if (current && chat && unread) markRead(chat.id); }, [current, chat?.id, unread]);

  const open = (id) => { setCurrent(id); history.replaceState(null, '', id ? `?c=${id}` : location.pathname); };

  return (
    <div className={`chat${current ? ' chat--thread' : ''}${info ? ' chat--panel' : ' chat--no-panel'}`}>
      <ChatList db={db} current={chat?.id} onOpen={open} />
      {chat && <Thread key={chat.id} db={db} chat={chat} onSend={send} onReact={react} onBack={() => open(null)} onInfo={() => setInfo(!info)} />}
      {info && chat && (
        <aside className="chat-panel" aria-label="Members" style={{ padding: 16 }}>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setInfo(false)}>Close</button>
          <h2>Members</h2>
          {membersOf(db, chat).map((id) => (
            <p key={id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
              <Avatar name={userOf(db, id).name} size={32} />{userOf(db, id).name}
            </p>
          ))}
        </aside>
      )}
    </div>
  );
}
