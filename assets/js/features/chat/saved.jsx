/* ==========================================================================
   UniChat · Saved & archived (React + JSX) · OWNER: Dev 2
   Figma: Starred messages & archived chats. URL: ?tab=starred|archived|muted. Starring is personal (starredBy[]).
   "Go to message" opens the chat (or the course channel) and scrolls to it.
   The only React screen. There is no build step: Babel (loaded in saved.html) turns this JSX into JavaScript in the browser.
   The data stays in UC.chat: the page renders again on every "uc:chat" event.
   ========================================================================== */
(function () {
  'use strict';
  const { useState, useEffect, useReducer, useRef } = React;
  const TABS = ['starred', 'archived', 'muted'];
  const t = (key, vars) => UC.i18n.t(key, vars);

  /* ---------- data ---------- */
  function tabFromUrl() {
    const tab = UC.util.qs.get('tab');
    return TABS.includes(tab) ? tab : 'starred';
  }

  /** Starred chat messages and starred course posts in one list, newest first */
  function getStarred() {
    const Chat = UC.chat;
    const myCourses = UC.auth.can('chatCourseChannels') ? Chat.myCourses().map((course) => course.code) : [];

    const messages = Chat.data.messages
      .filter((m) => {
        const chat = Chat.isStarred(m) && Chat.find('conversations', m.conversationId);
        return chat && Chat.isMine(chat);
      })
      .map((m) => ({
        kind: 'messages',
        message: m,
        from: Chat.title(Chat.find('conversations', m.conversationId)),
        href: Chat.link.chat(m.conversationId, { msg: m.id })
      }));

    const posts = Chat.data.posts
      .filter((p) => Chat.isStarred(p) && myCourses.includes(p.courseCode))
      .map((p) => ({
        kind: 'posts',
        message: p,
        from: `${p.courseCode} · #${p.channel}`,
        href: Chat.link.course(p.courseCode, p.channel, { post: p.id })
      }));

    return [...messages, ...posts].sort((a, b) => Chat.newestFirst(a.message, b.message));
  }

  function unarchive(chat) {
    UC.chat.setState(chat.id, { archivedAt: null }).then((ok) => {
      if (ok) { UC.ui.toast(t('chat.archive.undone'), { type: 'success' }); }
    });
  }
  function unmute(chat) { UC.chat.setState(chat.id, { mutedUntil: null }); }

  /* ---------- small components ---------- */
  /** Shows HTML from the shared UC.ui / UC.chat.ui helpers (already escaped). The wrapper has no box of its own. */
  function Html({ html, onClick }) {
    return <div style={{ display: 'contents' }} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  function Tabs({ active, onSelect, buttons }) {
    function onKeyDown(e) {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) { return; }
      e.preventDefault();
      onSelect(TABS[(TABS.indexOf(active) + step + TABS.length) % TABS.length]);
    }
    return (
      <div className="tabs" role="tablist" onKeyDown={onKeyDown}>
        {TABS.map((tab) => (
          <button
            key={tab}
            id={'tab-' + tab}
            className={tab === active ? 'tabs__tab is-active' : 'tabs__tab'}
            role="tab"
            tabIndex={tab === active ? 0 : -1}
            aria-selected={tab === active}
            aria-controls="saved-main"
            ref={(el) => { buttons.current[tab] = el; }}
            onClick={() => onSelect(tab)}
          >
            {t('chat.saved.tab.' + tab)}
          </button>
        ))}
      </div>
    );
  }

  function StarredCard({ item, onUnstar }) {
    const Chat = UC.chat;
    const { message, from, href } = item;
    const sender = Chat.person(message.senderId);
    const isText = message.type === 'text' || !message.type;
    const text = (isText && (message.text || message.title)) || Chat.bodyText(message);
    const unstarLabel = t('chat.menu.unstar');

    return (
      <article className="card chat-saved">
        <header className="chat-saved__head">
          <Html html={Chat.ui.personAvatar(sender, 36)} />
          <div className="chat-saved__who">
            <h3>{Chat.displayName(sender)}</h3>
            <p>{`${from} · ${Chat.day(message.createdAt)}`}</p>
          </div>
          <button
            type="button"
            className="icon-btn chat-saved__star"
            aria-label={unstarLabel}
            title={unstarLabel}
            onClick={() => onUnstar(item)}
            dangerouslySetInnerHTML={{ __html: UC.icon('star') }}
          />
          <a className="btn btn--ghost" href={href}>{t('chat.saved.goTo')}</a>
        </header>
        <p className="chat-saved__text">{text}</p>
        {(message.files || []).map((file) => (
          <Html key={file.id} html={Chat.ui.file(file)} onClick={() => Chat.openFile(file.id)} />
        ))}
      </article>
    );
  }

  /** One chat in a list. Without onAction it has no button. */
  function ChatLine({ chat, sub, label, onAction }) {
    const title = UC.chat.title(chat);
    return (
      <div className="chat-info-row chat-info-row--member">
        <Html html={UC.chat.ui.chatAvatar(chat, 36)} />
        <div className="chat-info-row__body">
          <a className="chat-info-row__title" href={UC.chat.link.chat(chat.id)}>{title}</a>
          <span className="chat-info-row__sub">{sub}</span>
        </div>
        {onAction && (
          <button type="button" className="btn btn--ghost" aria-label={`${label}: ${title}`} onClick={() => onAction(chat)}>
            <span>{label}</span>
          </button>
        )}
      </div>
    );
  }

  function ArchivedLine({ chat }) {
    const last = UC.chat.lastMessage(chat.id);
    const sub = last ? t('chat.saved.last', { time: UC.chat.ago(last.createdAt) }) : t('chat.hub.noMessages');
    return <ChatLine chat={chat} sub={sub} label={t('chat.archive.undo')} onAction={unarchive} />;
  }

  function MutedLine({ chat, readOnly }) {
    return <ChatLine chat={chat} sub={UC.chat.mutedLabel(chat.id)} label={t('chat.mute.undo')} onAction={readOnly ? null : unmute} />;
  }

  function Empty({ icon, name }) {
    const html = UC.ui.empty({ icon: icon, title: t('chat.saved.empty.' + name), text: t('chat.saved.emptyText.' + name) });
    return <div className="card"><Html html={html} /></div>;
  }

  /** Card on the right side. onManage adds the "Manage" link. */
  function SideCard({ name, onManage, children }) {
    function onClick(e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) { return; }     // let the browser open a new tab
      e.preventDefault();
      onManage();
    }
    return (
      <section className="card chat-saved-card">
        <div className="section-title">
          <h2>{t('chat.saved.' + name)}</h2>
          {onManage && <a href={'saved.html?tab=' + name} onClick={onClick}>{t('chat.saved.manage')}</a>}
        </div>
        {children.length > 0 ? children : <p className="chat-panel__none">{t('chat.saved.no.' + name)}</p>}
      </section>
    );
  }

  /* ---------- the three tabs ---------- */
  function StarredTab({ onUnstar }) {
    const items = getStarred();
    if (!items.length) { return <Empty icon="star" name="starred" />; }
    return items.map((item) => <StarredCard key={item.kind + ':' + item.message.id} item={item} onUnstar={onUnstar} />);
  }

  function ArchivedTab({ chats }) {
    if (!chats.length) { return <Empty icon="down" name="archived" />; }
    return <div className="card chat-saved-list">{chats.map((chat) => <ArchivedLine key={chat.id} chat={chat} />)}</div>;
  }

  function MutedTab({ chats }) {
    if (!chats.length) { return <Empty icon="bell" name="muted" />; }
    return <div className="card chat-saved-list">{chats.map((chat) => <MutedLine key={chat.id} chat={chat} />)}</div>;
  }

  /* ---------- the page ---------- */
  function SavedPage() {
    const [status, setStatus] = useState('loading');            // loading | ready | error
    const [tab, setTab] = useState(tabFromUrl);
    const [, refresh] = useReducer((count) => count + 1, 0);    // refresh() renders the page again
    const tabButtons = useRef({});

    function load() {
      setStatus('loading');
      setTab(tabFromUrl());
      UC.chat.load().then(() => { UC.chat.updateBadge(); setStatus('ready'); }, () => setStatus('error'));
    }

    useEffect(() => {
      const onBack = () => setTab(tabFromUrl());
      $(document).on('uc:chat uc:lang', refresh);               // the data or the language changed
      $(window).on('popstate', onBack);
      load();
      return () => {
        $(document).off('uc:chat uc:lang', refresh);
        $(window).off('popstate', onBack);
      };
    }, []);

    function selectTab(next) {
      UC.util.qs.set({ tab: next === 'starred' ? '' : next });
      setTab(next);
      tabButtons.current[next].focus();
    }

    function unstar(item) {
      UC.chat.toggleStar(item.kind, item.message).then((ok) => {
        if (ok) { UC.ui.toast(t('chat.saved.unstarred'), { type: 'success' }); }
      });
      tabButtons.current[tab].focus();                          // the card disappears, so keep the keyboard focus on the page
    }

    function onErrorClick(e) {
      if (e.target.closest('[data-action="retry"]')) { load(); }
    }

    const ready = status === 'ready';
    const archived = ready ? UC.chat.archived() : [];
    const muted = ready ? UC.chat.muted() : [];

    return (
      <>
        <div id="saved-tabs">
          {ready && <Tabs active={tab} onSelect={selectTab} buttons={tabButtons} />}
        </div>
        <div className="chat-saved-grid">
          <div className="chat-saved-main" id="saved-main" role="tabpanel" aria-labelledby={ready ? 'tab-' + tab : undefined}>
            {status === 'loading' && <Html html={UC.ui.skeleton('cards', 3)} />}
            {status === 'error' && <Html html={UC.ui.error()} onClick={onErrorClick} />}
            {ready && tab === 'starred' && <StarredTab onUnstar={unstar} />}
            {ready && tab === 'archived' && <ArchivedTab chats={archived} />}
            {ready && tab === 'muted' && <MutedTab chats={muted} />}
          </div>
          <aside className="chat-saved-side" id="saved-side">
            {ready && tab !== 'archived' && (
              <SideCard name="archived" onManage={() => selectTab('archived')}>
                {archived.slice(0, 4).map((chat) => <ArchivedLine key={chat.id} chat={chat} />)}
              </SideCard>
            )}
            {ready && tab !== 'muted' && (
              <SideCard name="muted">
                {muted.slice(0, 4).map((chat) => <MutedLine key={chat.id} chat={chat} readOnly />)}
              </SideCard>
            )}
          </aside>
        </div>
      </>
    );
  }

  /* ---------- start ---------- */
  /** Babel can finish before loader.js has loaded the chat scripts, so wait for them first */
  function start() {
    if (!window.UC || !UC.chat || !UC.chat.ui) { setTimeout(start, 20); return; }
    UC.ready(() => {
      ReactDOM.createRoot(document.getElementById('saved-root')).render(<SavedPage />);
    });
  }
  start();
})();
