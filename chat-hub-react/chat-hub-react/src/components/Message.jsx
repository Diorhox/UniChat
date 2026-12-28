import Avatar from './Avatar.jsx';
import { ME, REACTIONS, userOf } from '../useChat.js';

export default function Message({ db, m, group, quoted, onReply, onReact }) {
  const sender = userOf(db, m.senderId);
  if (m.type === 'system') return <p className="chat-system">{sender.name}: {(m.event || '').replaceAll('_', ' ')}</p>;
  const mine = m.senderId === ME;

  return (
    <article className={`chat-msg${mine ? ' chat-msg--out' : ''}`}>
      {!mine && <Avatar name={sender.name} size={32} />}
      <div className="chat-msg__col">
        {!mine && group && <div className="chat-msg__author">{sender.name}</div>}
        <div className="chat-msg__body">
          <div className="chat-bubble">
            {quoted && <span className="chat-quote"><span className="chat-quote__name">{userOf(db, quoted.senderId).name}</span><span className="chat-quote__text">{quoted.text}</span></span>}
            {m.text && <p className="chat-bubble__text">{m.type === 'text' ? m.text : `${m.type}: ${m.text}`}</p>}
            {(m.files || []).map((f) => <span key={f.id} className="chat-file"><span className="chat-file__body"><span className="chat-file__name">{f.name}</span></span></span>)}
          </div>
          <div className="chat-msg__tools">
            <button type="button" className="icon-btn chat-msg__tool" onClick={() => onReply(m)} aria-label="Reply" title="Reply">↩</button>
            {Object.entries(REACTIONS).map(([key, emoji]) => (
              <button key={key} type="button" className="icon-btn chat-msg__tool" onClick={() => onReact(m.id, key)} aria-label={key}>{emoji}</button>
            ))}
          </div>
        </div>
        <div className="chat-msg__meta">
          {Object.entries(m.reactions || {}).filter(([, ids]) => ids.length).map(([key, ids]) => (
            <button key={key} type="button" className="chat-reaction" aria-pressed={ids.includes(ME)} onClick={() => onReact(m.id, key)}>{REACTIONS[key] || key} {ids.length}</button>
          ))}
          <time>{new Date(m.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
        </div>
      </div>
    </article>
  );
}
