import { Fragment, useEffect, useRef, useState } from 'react';
import Avatar from './Avatar.jsx';
import Message from './Message.jsx';
import { groupOf, membersOf, messagesOf, otherOf, titleOf, userOf } from '../useChat.js';

const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export default function Thread({ db, chat, onSend, onReact, onBack, onInfo }) {
  const [text, setText] = useState('');
  const [reply, setReply] = useState(null);
  const box = useRef(null);
  const messages = messagesOf(db, chat.id);

  useEffect(() => { box.current.scrollTop = box.current.scrollHeight; }, [chat.id, messages.length]);

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(chat.id, text.trim(), reply?.id || null);
    setText('');
    setReply(null);
  };

  return (
    <section className="chat-thread" aria-label="Conversation">
      <header className="chat-head">
        <button type="button" className="icon-btn chat-back" onClick={onBack} aria-label="Back">←</button>
        <Avatar name={titleOf(db, chat)} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong>{titleOf(db, chat)}</strong>
          <div className="text-2">{chat.type === 'group' ? `${membersOf(db, chat).length + (groupOf(db, chat)?.extra || 0)} members` : otherOf(db, chat).role}</div>
        </div>
        <button type="button" className="btn btn--secondary btn--sm" onClick={onInfo}>Info</button>
      </header>
      <div className="chat-messages" ref={box}>
        {messages.map((m, i) => (
          <Fragment key={m.id}>
            {(i === 0 || day(messages[i - 1].createdAt) !== day(m.createdAt)) && <div className="divider divider--label chat-day">{day(m.createdAt)}</div>}
            <Message db={db} m={m} group={chat.type === 'group'} quoted={messages.find((x) => x.id === m.replyTo)} onReply={setReply} onReact={onReact} />
          </Fragment>
        ))}
      </div>
      <footer>
        {reply && (
          <div className="chat-context">
            <div className="chat-context__body"><strong>Replying to {userOf(db, reply.senderId).name}</strong><span className="truncate">{reply.text}</span></div>
            <button type="button" className="icon-btn" onClick={() => setReply(null)} aria-label="Cancel reply">×</button>
          </div>
        )}
        <form className="chat-composer__row" onSubmit={submit}>
          <textarea className="input chat-composer__input" rows="1" maxLength="4000" placeholder="Write a message…" aria-label="Message"
            value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }} />
          <button type="submit" className="btn btn--primary chat-composer__send">Send</button>
        </form>
      </footer>
    </section>
  );
}
