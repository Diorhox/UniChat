/* ==========================================================================
   UniChat · chat module core · OWNER: Dev 2
   Everything the chat screens share, under UC.chat: loading, selectors, optimistic writes, time formats,
   popovers and the BroadcastChannel that keeps several tabs in sync. No screen markup lives here.

     UC.chat.load().then(render)            loads every chat collection once; selectors below are sync afterwards
     $(document).on('uc:chat', render)      fires after every local or remote change
     UC.chat.patch('messages', id, {...})   optimistic update: rolls back and shows a toast when the API fails
   ========================================================================== */
(function ($, UC, w) {
  'use strict';
  var esc = UC.util.esc, t = UC.i18n.t;

  UC.auth.define('chatStudyGroups', ['student']);
  UC.auth.define('chatCourseChannels', ['student', 'professor']);
  UC.auth.define('chatRequests', ['student', 'professor']);
  UC.auth.define('chatPostAnnouncement', ['professor']);

  var WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  var COLLECTIONS = { users: 'users', profiles: 'chatProfiles', courses: 'courseSpaces', groups: 'groups', conversations: 'conversations',
    states: 'chatStates', messages: 'messages', posts: 'channelPosts', requests: 'joinRequests' };
  var D = { people: {}, live: {} };

  var Chat = UC.chat = {
    me: null,
    data: D,
    WEEK: WEEK,
    DAYS: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    CHANNELS: [
      { key: 'announcements', icon: 'megaphone' }, { key: 'general-discussion', icon: 'chat' }, { key: 'questions', icon: 'help' },
      { key: 'materials', icon: 'file' }, { key: 'study-partners', icon: 'users' }
    ],
    REACTIONS: ['like', 'love', 'haha', 'wow', 'sad'],
    MORE_REACTIONS: ['thanks', 'agree', 'celebrate'],
    MAX_BYTES: 25 * 1048576
  };
  UC.ready(function () { Chat.me = UC.auth.current(); });

  /** tn('chat.time.hoursAgo', 1) → key ".one" or ".other" */
  var tn = Chat.tn = function (key, n, vars) { return t(key + (n === 1 ? '.one' : '.other'), $.extend({ n: n }, vars)); };

  /* ---------- loading ---------- */
  Chat.load = function () {
    var keys = Object.keys(COLLECTIONS);
    return Promise.all(keys.map(function (k) { return UC.api.collection(COLLECTIONS[k]).list(); })).then(function (rows) {
      var unsent = (D.messages || []).filter(function (m) { return m._status; });
      keys.forEach(function (k, i) { D[k] = rows[i]; });
      unsent.forEach(function (m) { if (!find('messages', m.id)) { D.messages.push(m); } });
      D.people = {};
      D.profiles.forEach(function (p) { D.people[p.id] = $.extend({}, p); });
      D.users.forEach(function (u) { D.people[u.id] = $.extend({}, D.people[u.id], u); });
      return D;
    });
  };
  function find(kind, id) { return (D[kind] || []).filter(function (r) { return r.id === id; })[0] || null; }
  Chat.find = find;
  Chat.changed = function () { Chat.updateBadge(); $(document).trigger('uc:chat'); };

  /* ---------- writing ---------- */
  function fail() { UC.ui.toast(t('chat.err.save'), { type: 'error' }); }

  /** Optimistic update of one row. Resolves true, or false after a rollback. */
  Chat.patch = function (kind, id, patch) {
    var row = find(kind, id), before = {};
    if (!row) { return Promise.resolve(false); }
    Object.keys(patch).forEach(function (k) { before[k] = row[k]; });
    Object.assign(row, patch); Chat.changed();
    return UC.api.collection(COLLECTIONS[kind]).update(id, patch).then(function () { Chat.broadcast({ type: 'data' }); return true; }, function () {
      Object.assign(row, before); Chat.changed(); fail(); return false;
    });
  };
  /** Optimistic create. Resolves true, or false after a rollback. */
  Chat.add = function (kind, row) {
    row = $.extend({ id: UC.util.uid(kind.charAt(0)), createdAt: UC.util.isoNow() }, row);
    D[kind].unshift(row); Chat.changed();
    return UC.api.collection(COLLECTIONS[kind]).create(row).then(function () { Chat.broadcast({ type: 'data' }); return true; }, function () {
      D[kind].splice(D[kind].indexOf(row), 1); Chat.changed(); fail(); return false;
    });
  };
  Chat.drop = function (kind, id) {
    var row = find(kind, id), at = D[kind].indexOf(row);
    if (!row) { return Promise.resolve(false); }
    D[kind].splice(at, 1); Chat.changed();
    return UC.api.collection(COLLECTIONS[kind]).remove(id).then(function () { Chat.broadcast({ type: 'data' }); return true; }, function () {
      D[kind].splice(at, 0, row); Chat.changed(); fail(); return false;
    });
  };

  /* ---------- per-person state of a chat or channel (read, archived, muted, request, blocked) ---------- */
  var stateQueue = Promise.resolve();
  Chat.state = function (scope, userId) { return find('states', scope + ':' + (userId || Chat.me.id)) || {}; };
  /** quiet: true for background writes such as "read", which must not bother the user when they fail. */
  Chat.setState = function (scope, patch, o) {
    o = o || {};
    var userId = o.userId || Chat.me.id, id = scope + ':' + userId, row = find('states', id), before = row && $.extend({}, row);
    if (row) { Object.assign(row, patch); } else { row = $.extend({ id: id, scope: scope, userId: userId }, patch); D.states.push(row); }
    Chat.changed();
    var api = UC.api.collection('chatStates');
    stateQueue = stateQueue.then(function () {
      return api.update(id, patch).catch(function (e) {
        if (e && e.code === 'not_found') { return api.create($.extend({ id: id, scope: scope, userId: userId }, patch)); }
        throw e;
      });
    }).then(function () { Chat.broadcast({ type: 'data' }); return true; }, function () {
      if (o.quiet) { return false; }
      if (before) { Object.keys(patch).forEach(function (k) { row[k] = before[k]; }); } else { D.states.splice(D.states.indexOf(row), 1); }
      Chat.changed(); fail(); return false;
    });
    return stateQueue;
  };

  /* ---------- people and courses ---------- */
  Chat.person = function (id) { return D.people[id] || { id: id, name: t('chat.person.unknown'), role: 'student', courses: [] }; };
  Chat.isProfessor = function (p) { return p.role === 'professor'; };
  /** "Prof. Dr. Valdrin Kastrati" → "Prof. Valdrin Kastrati" (lists and headers) */
  Chat.displayName = function (p) { return p.name.replace(/^(Prof\.)\s+Dr\.\s+/, '$1 '); };
  /** "Era", "Prof. Kastrati", or the full name of an office or club */
  Chat.shortName = function (p) {
    var parts = p.name.split(/\s+/);
    if (Chat.isProfessor(p)) { return 'Prof. ' + parts[parts.length - 1]; }
    return p.role === 'student' ? parts[0] : p.name;
  };
  Chat.programLine = function (p) {
    if (Chat.isProfessor(p)) { return [p.title, p.program].filter(Boolean).join(' · '); }
    if (p.role !== 'student') { return t('role.' + p.role) + (p.faculty ? ' · ' + p.faculty : ''); }
    var program = String(p.program || '').replace(/ and /g, ' & ').replace(/Engineering/g, 'Eng.');
    return [program, p.year ? t('chat.person.year', { n: p.year }) : ''].filter(Boolean).join(' · ');
  };
  Chat.isOnline = function (p) { return p.id === Chat.me.id || !!p.online || !!D.live[p.id]; };

  Chat.course = function (code) { return find('courses', code); };
  Chat.coursesOf = function (p) {
    if (Chat.isProfessor(p)) { return D.courses.filter(function (c) { return c.professorId === p.id; }).map(function (c) { return c.code; }); }
    return p.courses || [];
  };
  Chat.myCourses = function () { return Chat.coursesOf(Chat.person(Chat.me.id)).map(Chat.course).filter(Boolean); };
  Chat.sharedCourses = function (p) {
    var mine = Chat.coursesOf(Chat.person(Chat.me.id));
    return Chat.coursesOf(p).filter(function (c) { return mine.indexOf(c) > -1; });
  };
  /** Privacy setting "Who can message me" (Dev 1). A chat that already exists stays open. */
  Chat.canMessage = function (p) {
    var rule = (p.privacy || {}).whoCanMessage || 'everyone';
    if (rule === 'everyone' || Chat.directWith(p.id)) { return true; }
    return rule === 'courses' && Chat.sharedCourses(p).length > 0;
  };

  /* ---------- groups ---------- */
  Chat.group = function (id) { return find('groups', id); };
  Chat.memberCount = function (g) { return g.members.length + (g.extra || 0); };
  Chat.member = function (g, userId) { return g.members.filter(function (m) { return m.id === (userId || Chat.me.id); })[0] || null; };
  Chat.isGroupAdmin = function (g, userId) { var m = Chat.member(g, userId); return !!m && m.role === 'admin'; };
  Chat.canModerate = function (g) { var m = Chat.member(g); return !!m && (m.role === 'admin' || m.role === 'moderator'); };
  Chat.isFull = function (g) { return Chat.memberCount(g) >= g.max; };
  Chat.pendingFor = function (g) { return D.requests.filter(function (r) { return r.groupId === g.id && r.status === 'pending'; }).sort(newestFirst); };
  Chat.groupChat = function (groupId) { return D.conversations.filter(function (c) { return c.groupId === groupId; })[0] || null; };
  Chat.meetingLine = function (g) { return [g.days.map(Chat.dayShort).join(', '), g.time].filter(Boolean).join(' '); };

  /** Makes sure the group has a chat and returns its id. */
  Chat.openGroupChat = function (g) {
    var c = Chat.groupChat(g.id);
    if (c) { return Promise.resolve(c.id); }
    var id = UC.util.uid('c');
    return Chat.add('conversations', { id: id, type: 'group', groupId: g.id, pins: [] }).then(function (ok) { return ok ? id : null; });
  };
  Chat.addMember = function (g, userId) {
    if (Chat.member(g, userId)) { return Promise.resolve(true); }
    return Chat.patch('groups', g.id, {
      members: g.members.concat({ id: userId, role: 'member' }),
      invited: (g.invited || []).filter(function (x) { return x !== userId; }),
      waitlist: (g.waitlist || []).filter(function (x) { return x !== userId; })
    }).then(function (ok) {
      if (!ok) { return false; }
      return Chat.openGroupChat(g).then(function (cid) { if (cid) { Chat.systemMessage(cid, 'joined', userId); } return true; });
    });
  };
  Chat.systemMessage = function (conversationId, event, userId) {
    return Chat.add('messages', { conversationId: conversationId, senderId: userId || Chat.me.id, type: 'system', event: event, text: '', files: [], reactions: {}, starredBy: [], replyTo: null });
  };

  /* ---------- conversations ---------- */
  function newestFirst(a, b) { return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0; }
  Chat.newestFirst = newestFirst;
  Chat.memberIds = function (c) {
    if (c.type === 'direct') { return c.memberIds; }
    var g = Chat.group(c.groupId); return g ? g.members.map(function (m) { return m.id; }) : [];
  };
  Chat.other = function (c) { return Chat.person(c.memberIds.filter(function (id) { return id !== Chat.me.id; })[0]); };
  Chat.title = function (c) { return c.type === 'direct' ? Chat.displayName(Chat.other(c)) : (Chat.group(c.groupId) || {}).name || ''; };
  Chat.messagesOf = function (cid) { return D.messages.filter(function (m) { return m.conversationId === cid; }).sort(function (a, b) { return newestFirst(b, a); }); };
  Chat.lastMessage = function (cid) { var all = Chat.messagesOf(cid); return all[all.length - 1] || null; };
  Chat.unread = function (c) {
    var since = Chat.state(c.id).readAt || '';
    return D.messages.filter(function (m) { return m.conversationId === c.id && m.senderId !== Chat.me.id && m.type !== 'system' && m.createdAt > since; }).length;
  };
  Chat.isMuted = function (scope) { var m = Chat.state(scope).mutedUntil; return m === 'forever' || (!!m && m > UC.util.isoNow()); };
  /** A newer incoming message brings an archived chat back, unless it is muted. */
  Chat.isArchived = function (c) {
    var at = Chat.state(c.id).archivedAt, last = Chat.lastMessage(c.id);
    return !!at && !(last && last.createdAt > at && !Chat.isMuted(c.id));
  };
  Chat.isMine = function (c) { return Chat.memberIds(c).indexOf(Chat.me.id) > -1; };
  function activity(c) { var m = Chat.lastMessage(c.id); return { createdAt: m ? m.createdAt : c.createdAt }; }
  function byActivity(a, b) { return newestFirst(activity(a), activity(b)); }
  function mine(test) { return D.conversations.filter(function (c) { return Chat.isMine(c) && test(c, Chat.state(c.id).request || 'accepted'); }).sort(byActivity); }

  Chat.inbox = function () { return mine(function (c, request) { return request === 'accepted' && !Chat.isArchived(c); }); };
  Chat.archived = function () { return mine(function (c, request) { return request === 'accepted' && Chat.isArchived(c); }); };
  Chat.muted = function () { return mine(function (c, request) { return request === 'accepted' && Chat.isMuted(c.id); }); };
  Chat.pendingChats = function () { return mine(function (c, request) { return request === 'pending'; }); };
  Chat.searchable = function () { return mine(function (c, request) { return request === 'accepted'; }); };
  Chat.directWith = function (userId) {
    return D.conversations.filter(function (c) { return c.type === 'direct' && Chat.isMine(c) && c.memberIds.indexOf(userId) > -1; })[0] || null;
  };
  /** Opens (or creates) the direct chat with a person. Resolves the conversation id, or null when saving failed. */
  Chat.startDirect = function (userId) {
    var c = Chat.directWith(userId), id;
    if (c) {
      if ((Chat.state(c.id).request || 'accepted') !== 'accepted') { Chat.setState(c.id, { request: 'accepted', blocked: false }); }
      if (Chat.isArchived(c)) { Chat.setState(c.id, { archivedAt: null }); }
      return Promise.resolve(c.id);
    }
    id = UC.util.uid('c');
    return Chat.add('conversations', { id: id, type: 'direct', memberIds: [Chat.me.id, userId], pins: [] }).then(function (ok) { return ok ? id : null; });
  };

  /** Has anybody else read this message? */
  Chat.isRead = function (m) {
    return D.states.some(function (s) {
      return s.scope === m.conversationId && s.userId !== m.senderId && s.readAt && s.readAt >= m.createdAt && (Chat.person(s.userId).privacy || {}).readReceipts !== false;
    });
  };

  Chat.systemText = function (m) { return t('chat.sys.' + m.event, { name: Chat.displayName(Chat.person(m.senderId)) }); };
  Chat.bodyText = function (m) {
    if (m.type === 'system') { return Chat.systemText(m); }
    if (m.type === 'poll') { return t('chat.preview.poll', { text: m.text }); }
    if (m.type === 'session') { return t('chat.preview.session', { text: Chat.dayTime(m.start) }); }
    if (m.type === 'meeting') { return t('chat.preview.meeting', { text: m.text }); }
    return m.text || t('chat.preview.file', { name: (m.files[0] || {}).name || '' });
  };
  /** One-line preview for lists: "Era: See you…", "You: …" */
  Chat.preview = function (m, c) {
    var body = Chat.bodyText(m), sender;
    if (m.type === 'system') { return body; }
    if (m.senderId === Chat.me.id) { return t('chat.preview.you', { text: body }); }
    sender = Chat.person(m.senderId);
    return c.type === 'direct' || sender.name === Chat.title(c) ? body : Chat.shortName(sender) + ': ' + body;
  };

  /** Muted and archived chats never count. The requests inbox counts as one entry. */
  Chat.updateBadge = function () {
    if (!Chat.me || !D.conversations) { return; }
    var n = Chat.inbox().filter(function (c) { return !Chat.isMuted(c.id) && Chat.unread(c) > 0; }).length;
    if (UC.auth.can('chatRequests') && Chat.pendingChats().length) { n += 1; }
    $('[data-badge="chat"]').prop('hidden', n <= 0);     // the shell renders badges with [hidden], which setBadge() does not clear
    if (UC.shell) { UC.shell.setBadge('chat', n); }
  };

  /* ---------- files ---------- */
  var objectUrls = {};
  Chat.isImage = function (f) { return /\.(png|jpe?g|gif|webp|svg|heic)$/i.test(f.name); };
  Chat.fileSize = function (bytes) {
    var mb = bytes >= 1048576, n = mb ? bytes / 1048576 : Math.max(1, Math.round(bytes / 1024));
    return n.toLocaleString(UC.util.locale(), { maximumFractionDigits: 1 }) + (mb ? ' MB' : ' KB');
  };
  Chat.keepFile = function (id, blob) { objectUrls[id] = URL.createObjectURL(blob); };
  /** Files picked in this tab can be opened; seeded ones only have a name and a size. */
  Chat.openFile = function (id) {
    if (objectUrls[id]) { w.open(objectUrls[id], '_blank', 'noopener'); } else { UC.ui.toast(t('chat.file.mock'), { type: 'info' }); }
  };
  /** Newest first: [{ file, message }] */
  Chat.filesOf = function (cid) {
    var out = [];
    Chat.messagesOf(cid).reverse().forEach(function (m) { (m.files || []).forEach(function (f) { out.push({ file: f, message: m }); }); });
    return out;
  };
  Chat.URL_RE = /https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g;
  Chat.linksOf = function (cid) {
    var out = [];
    Chat.messagesOf(cid).reverse().forEach(function (m) { (String(m.text || '').match(Chat.URL_RE) || []).forEach(function (u) { out.push({ url: u, message: m }); }); });
    return out;
  };

  /* ---------- dates ---------- */
  function midnight(d) { d = new Date(d); d.setHours(0, 0, 0, 0); return d; }
  /** Calendar days between today and d: 0 today, 1 yesterday, -1 tomorrow */
  Chat.daysAgo = function (d) { return Math.round((midnight(Date.now()) - midnight(d)) / 86400000); };
  Chat.dayShort = function (key) { return t('chat.day.short.' + key); };
  Chat.dayLong = function (key) { return t('chat.day.long.' + key); };
  function weekKey(d) { return WEEK[new Date(d).getDay()]; }
  function date(d) { return UC.util.formatDate(d, { year: new Date(d).getFullYear() !== new Date().getFullYear() }); }
  /** Today, Yesterday, Mon, 12 Dec */
  Chat.day = function (d) {
    var n = Chat.daysAgo(d);
    return n === 0 ? t('chat.time.today') : n === 1 ? t('chat.time.yesterday') : n === -1 ? t('chat.time.tomorrow') : n > 1 && n < 7 ? Chat.dayShort(weekKey(d)) : date(d);
  };
  Chat.listTime = function (d) { return Chat.daysAgo(d) === 0 ? UC.util.formatTime(d) : Chat.day(d); };
  Chat.dividerDay = function (d) { var n = Chat.daysAgo(d); return n === 0 || n === 1 ? Chat.day(d) : Chat.dayLong(weekKey(d)) + ' ' + date(d); };
  Chat.stamp = function (d) { return Chat.day(d) + ' · ' + UC.util.formatTime(d); };
  Chat.dayTime = function (d) { return Chat.dayShort(weekKey(d)) + ' ' + UC.util.formatTime(d); };
  Chat.longDate = function (d) { return Chat.dayLong(weekKey(d)) + ' ' + date(d); };
  Chat.range = function (a, b) { return UC.util.formatTime(a) + ' – ' + UC.util.formatTime(b); };
  /** "tomorrow 12:00", "Fri 12:00", "18 Dec 12:00" (used inside sentences) */
  Chat.until = function (d) {
    var n = -Chat.daysAgo(d);
    var day = n === 0 ? t('chat.time.todayLower') : n === 1 ? t('chat.time.tomorrowLower') : n > 1 && n < 7 ? Chat.dayShort(weekKey(d)) : date(d);
    return day + ' ' + UC.util.formatTime(d);
  };
  Chat.ago = function (d) {
    var min = Math.max(0, Math.floor((Date.now() - new Date(d)) / 60000)), days = Math.floor(min / 1440);
    if (min < 1) { return t('time.now'); }
    if (min < 60) { return tn('chat.time.minutesAgo', min); }
    if (min < 1440) { return tn('chat.time.hoursAgo', Math.floor(min / 60)); }
    if (days < 30) { return tn('chat.time.daysAgo', days); }
    if (days < 360) { return tn('chat.time.monthsAgo', Math.max(1, Math.round(days / 30.4))); }
    return tn('chat.time.yearsAgo', Math.max(1, Math.round(days / 365)));
  };
  Chat.mutedLabel = function (scope) {
    var m = Chat.state(scope).mutedUntil;
    return m === 'forever' ? t('chat.mute.always') : t('chat.mute.until', { time: Chat.until(m) });
  };

  /* ---------- office hours and presence ---------- */
  function minutes(hm) { var p = String(hm).split(':'); return +p[0] * 60 + +p[1]; }
  function dow(slot) { return WEEK.indexOf(slot.day.slice(0, 3).toLowerCase()); }
  function hour(hm) { return hm.replace(/^0/, '').replace(':00', ''); }
  /** { key: 'office'|'busy'|'quiet'|'next'|'none', until, day, from } for a professor, right now */
  Chat.officeStatus = function (p) {
    var now = new Date(), min = now.getHours() * 60 + now.getMinutes(), slots = p.officeHours || [], q = p.quietHours, i, found;
    found = slots.filter(function (s) { return dow(s) === now.getDay() && min >= minutes(s.from) && min < minutes(s.to); })[0];
    if (found) { return { key: 'office', until: found.to }; }
    if (p.busy) { return { key: 'busy' }; }
    if (q) {
      var a = minutes(q.from), b = minutes(q.to);
      if (a > b ? (min >= a || min < b) : (min >= a && min < b)) { return { key: 'quiet', until: q.to }; }
    }
    for (i = 0; i <= 7; i++) {
      found = slots.filter(function (s) { return dow(s) === (now.getDay() + i) % 7 && (i > 0 || minutes(s.from) > min); }).sort(function (x, y) { return minutes(x.from) - minutes(y.from); })[0];
      if (found) { return { key: 'next', day: WEEK[dow(found)], from: found.from }; }
    }
    return { key: 'none' };
  };
  Chat.officeText = function (p) {
    var s = Chat.officeStatus(p);
    return t('chat.office.' + s.key, { time: s.until || (s.day ? Chat.dayShort(s.day) + ' ' + s.from : '') });
  };
  /** "Mon 10–12 · Wed 14–15 · B-214" */
  Chat.officeSummary = function (p) {
    var rooms = [], slots = p.officeHours || [];
    slots.forEach(function (s) { if (s.room && rooms.indexOf(s.room) < 0) { rooms.push(s.room); } });
    return slots.map(function (s) { return Chat.dayShort(WEEK[dow(s)]) + ' ' + hour(s.from) + '–' + hour(s.to); }).concat(rooms).join(' · ');
  };
  /** Free 15-minute slots in the next two weeks of office hours */
  Chat.officeSlots = function (p, limit) {
    var out = [], taken = {}, now = new Date(), i, day;
    D.messages.forEach(function (m) {
      var c = m.type === 'meeting' && (m.status === 'confirmed' || m.status === 'pending') && find('conversations', m.conversationId);
      if (c && c.memberIds.indexOf(p.id) > -1) { taken[m.start] = true; }
    });
    function collect(s) {
      for (var min = minutes(s.from); min + 15 <= minutes(s.to); min += 15) {
        var start = new Date(day); start.setHours(0, min, 0, 0);
        if (start > now && !taken[start.toISOString()]) { out.push({ start: start.toISOString(), end: new Date(+start + 900000).toISOString(), room: s.room }); }
      }
    }
    for (i = 0; i < 14; i++) {
      day = midnight(now); day.setDate(day.getDate() + i);
      (p.officeHours || []).filter(function (s) { return dow(s) === day.getDay(); }).forEach(collect);
    }
    return out.slice(0, limit || 12);
  };
  /** Second line of the thread header: { text, tone } */
  Chat.presence = function (c) {
    if (c.type === 'group') {
      var g = Chat.group(c.groupId), ids = Chat.memberIds(c), online = ids.filter(function (id) { return Chat.isOnline(Chat.person(id)); }).length;
      return { text: tn('chat.group.members', Chat.memberCount(g)) + ' · ' + t('chat.group.online', { n: online }), tone: 'success' };
    }
    var p = Chat.other(c);
    if (Chat.isProfessor(p)) { return { text: Chat.officeText(p), tone: Chat.officeStatus(p).key === 'office' ? 'success' : '' }; }
    if (Chat.isOnline(p)) { return { text: t('chat.person.online'), tone: 'success' }; }
    return { text: p.lastSeen ? t('chat.person.lastSeen', { time: Chat.stamp(p.lastSeen) }) : t('chat.person.offline'), tone: '' };
  };

  /* ---------- message actions shared by several screens ---------- */
  function toggled(list, id) { return list.indexOf(id) > -1 ? list.filter(function (x) { return x !== id; }) : list.concat(id); }
  Chat.toggled = toggled;
  Chat.toggleStar = function (kind, m) { return Chat.patch(kind, m.id, { starredBy: toggled(m.starredBy || [], Chat.me.id) }); };
  Chat.isStarred = function (m) { return (m.starredBy || []).indexOf(Chat.me.id) > -1; };
  Chat.toggleReaction = function (kind, m, key) {
    var r = $.extend({}, m.reactions); r[key] = toggled(r[key] || [], Chat.me.id);
    if (!r[key].length) { delete r[key]; }
    return Chat.patch(kind, m.id, { reactions: r });
  };
  Chat.pollClosed = function (m) { return !!m.closesAt && m.closesAt <= UC.util.isoNow(); };
  Chat.vote = function (m, optionId) {
    var me = Chat.me.id;
    if (Chat.pollClosed(m)) { return; }
    Chat.patch('messages', m.id, { options: m.options.map(function (o) {
      var votes = o.id === optionId ? toggled(o.votes, me) : m.multi ? o.votes : o.votes.filter(function (x) { return x !== me; });
      return { id: o.id, label: o.label, votes: votes };
    }) });
  };
  Chat.rsvp = function (m, answer) {
    var next = {}, me = Chat.me.id;
    ['going', 'maybe', 'no'].forEach(function (k) { next[k] = k === answer ? toggled(m.rsvp[k], me) : m.rsvp[k].filter(function (x) { return x !== me; }); });
    Chat.patch('messages', m.id, { rsvp: next });
  };
  Chat.sessionToCalendar = function (m) {
    UC.ics.download([{ title: t('chat.session.title') + ': ' + m.text, start: m.start, end: m.end, location: m.place }], 'unichat-session.ics');
  };

  /* ---------- popover (menus, reaction and emoji pickers) ---------- */
  var pop = null;
  Chat.closePopover = function (refocus) {
    if (!pop) { return; }
    var p = pop; pop = null; p.$el.remove(); $(document).off('.ucpop'); $(w).off('.ucpop');
    if (p.anchor) { p.anchor.setAttribute('aria-expanded', 'false'); if (refocus && document.contains(p.anchor)) { p.anchor.focus(); } }
  };
  /** at: an element, or {x, y} for a right click. Elements with data-pick close the popover and call onPick(value). */
  Chat.popover = function (at, html, onPick) {
    var anchor = at.nodeType ? at : null, same = pop && anchor && pop.anchor === anchor;
    Chat.closePopover();
    if (same) { return; }
    var $el = $('<div class="chat-pop">' + html + '</div>').appendTo('body');
    pop = { $el: $el, anchor: anchor };
    var r = anchor ? anchor.getBoundingClientRect() : { left: at.x, right: at.x, top: at.y, bottom: at.y }, ow = $el.outerWidth(), oh = $el.outerHeight();
    var left = r.left + ow > w.innerWidth - 8 ? r.right - ow : r.left, top = r.bottom + 6 + oh > w.innerHeight - 8 ? r.top - oh - 6 : r.bottom + 6;
    $el.css({ left: Math.max(8, Math.min(left, w.innerWidth - ow - 8)), top: Math.max(8, Math.min(top, w.innerHeight - oh - 8)) });
    if (anchor) { anchor.setAttribute('aria-expanded', 'true'); }
    $el.on('click', '[data-pick]', function () { var v = this.getAttribute('data-pick'); Chat.closePopover(true); onPick(v); });
    $(document).on('mousedown.ucpop', function (e) { if (!$el[0].contains(e.target) && !(anchor && anchor.contains(e.target))) { Chat.closePopover(); } });
    $(document).on('keydown.ucpop', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); Chat.closePopover(true); return; }
      if (e.key === 'Tab') { Chat.closePopover(true); return; }
      var step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) { return; }
      e.preventDefault();
      var $items = $el.find('button:not(:disabled),a[href]'), i = $items.index(document.activeElement);
      $items.eq((i + step + $items.length) % $items.length).trigger('focus');
    });
    $(w).on('resize.ucpop blur.ucpop', function () { Chat.closePopover(); });
    $el.find('button:not(:disabled),a[href]').first().trigger('focus');
  };
  /** items: [{ key, icon, label, danger, badge, checked }], falsy items are skipped */
  Chat.menuHtml = function (items) {
    return '<div class="menu chat-menu" role="menu">' + items.filter(Boolean).map(function (i) {
      var radio = i.checked !== undefined;
      return '<button type="button" class="menu__item' + (i.danger ? ' menu__item--danger' : '') + '" role="' + (radio ? 'menuitemradio" aria-checked="' + !!i.checked : 'menuitem') + '" data-pick="' + esc(i.key) + '">' +
        (radio ? UC.icon('check', { cls: i.checked ? '' : 'chat-menu__off' }) : i.icon ? UC.icon(i.icon) : '') + '<span class="grow">' + esc(i.label) + '</span>' + (i.badge ? UC.ui.count(i.badge, { primary: true }) : '') + '</button>';
    }).join('') + '</div>';
  };
  Chat.menu = function (at, items, onPick) { Chat.popover(at, Chat.menuHtml(items), onPick); };

  /* ---------- several tabs: data changes, typing and who is looking ---------- */
  var bus = 'BroadcastChannel' in w ? new w.BroadcastChannel('uc-chat') : null;
  Chat.broadcast = function (msg) { if (bus && Chat.me) { bus.postMessage($.extend({ from: Chat.me.id }, msg)); } };
  var refresh = UC.util.debounce(function () { Chat.load().then(Chat.changed, $.noop); }, 150);
  if (bus) {
    bus.onmessage = function (e) {
      var m = e.data || {};
      if (!Chat.me || !D.conversations) { return; }
      if (m.type === 'data') { refresh(); }
      if (m.from === Chat.me.id) { return; }
      if (m.type === 'typing') { $(document).trigger('uc:chat:typing', [m.conversationId, m.from]); }
      if (m.type === 'hello' || m.type === 'here') { D.live[m.from] = true; Chat.changed(); if (m.type === 'hello') { Chat.broadcast({ type: 'here' }); } }
      if (m.type === 'bye') { delete D.live[m.from]; Chat.changed(); }
    };
    $(w).on('pagehide', function () { Chat.broadcast({ type: 'bye' }); });
    UC.ready(function () { Chat.broadcast({ type: 'hello' }); });
  }

  /* ---------- links between the chat screens ---------- */
  Chat.link = {
    chat: function (cid, more) { return 'chat-hub.html?' + $.param($.extend({ c: cid }, more)); },
    course: function (code, channel, more) { return 'course-channels.html?' + $.param($.extend({ course: code, channel: channel }, more)); },
    settings: function (gid, tab) { return 'group-settings.html?' + $.param({ g: gid, tab: tab || 'overview' }); }
  };
  /** Works on http(s); clipboard needs a secure context, so fall back to a prompt-free selection copy. */
  Chat.copy = function (text, message) {
    function done() { UC.ui.toast(message || t('chat.copied'), { type: 'success' }); }
    function legacy() {
      var $a = $('<textarea class="sr-only" readonly></textarea>').val(text).appendTo('body'); $a[0].select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      $a.remove(); if (ok) { done(); } else { UC.ui.toast(t('chat.err.copy'), { type: 'error' }); }
    }
    if (navigator.clipboard && w.isSecureContext) { navigator.clipboard.writeText(text).then(done, legacy); } else { legacy(); }
  };
  Chat.inviteLink = function (g) { return new URL('study-groups.html?group=' + encodeURIComponent(g.id), location.href).href; };
})(jQuery, window.UC, window);
